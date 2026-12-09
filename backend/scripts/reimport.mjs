// Re-import a manual's sections + quizzes from its PDF, using the current pipeline.
// Usage: node scripts/reimport.mjs <manualId> <pdfPath> [--no-ai]
import { db, initializeDb, nextId } from '../config/db.js'
import { extractPdf } from '../services/pdf.js'
import { heuristicStructure, validateAndFixQuiz } from '../services/generator.js'
import { chatJson } from '../services/aiClient.js'

const manualId = parseInt(process.argv[2] || '2', 10)
const pdfPath = process.argv[3]
const useAI = !process.argv.includes('--no-ai')
if (!pdfPath) { console.error('usage: node scripts/reimport.mjs <manualId> <pdfPath> [--no-ai]'); process.exit(1) }

function fallbackQuiz(sec) {
  return {
    questions: [
      {
        questionText: `What is a primary focus of "${sec.title}"?`,
        explanation: `The section "${sec.title}" sets out the required guidance for this topic.`,
        options: [
          { optionText: (sec.keyPoints && sec.keyPoints[0]) || 'Following the documented guidance', isCorrect: true },
          { optionText: 'Ignoring the documented guidance', isCorrect: false },
          { optionText: 'Deferring the requirement to a later date', isCorrect: false },
          { optionText: 'None of the above', isCorrect: false }
        ]
      },
      {
        questionText: `Which statement best reflects the "${sec.title}" guidance?`,
        explanation: 'Follow the documented guidance; ask when unsure.',
        options: [
          { optionText: 'Follow the documented guidance and ask when unsure', isCorrect: true },
          { optionText: 'Use personal judgement instead of the guidance', isCorrect: false },
          { optionText: 'Apply it only to new employees', isCorrect: false },
          { optionText: 'Skip it during busy periods', isCorrect: false }
        ]
      },
      {
        questionText: 'What should you do if part of this manual is unclear?',
        explanation: 'Ask your manager or the responsible team before acting.',
        options: [
          { optionText: 'Ask your manager or the responsible team', isCorrect: true },
          { optionText: 'Decide for yourself and continue', isCorrect: false },
          { optionText: 'Wait until the annual review', isCorrect: false },
          { optionText: 'Ignore the requirement', isCorrect: false }
        ]
      }
    ]
  }
}

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`timeout ${label}`)), ms))
  ])
}

await initializeDb()
const manual = db.data.manuals.find(m => m.id === manualId)
if (!manual) { console.error('manual not found', manualId); process.exit(1) }

console.log(`Extracting ${pdfPath} ...`)
const pdf = await extractPdf(pdfPath)
const parsed = heuristicStructure(pdf.text, manual.title)
console.log(`Parsed ${parsed.length} sections from ${pdf.pages} pages / ${pdf.words} words`)

// Delete old content for this manual
const oldSectionIds = new Set(db.data.sections.filter(s => s.manualId === manualId).map(s => s.id))
const oldQuizIds = new Set(db.data.quizzes.filter(q => oldSectionIds.has(q.sectionId)).map(q => q.id))
const oldQuestionIds = new Set(db.data.questions.filter(q => oldQuizIds.has(q.quizId)).map(q => q.id))
db.data.sections = db.data.sections.filter(s => !oldSectionIds.has(s.id))
db.data.quizzes = db.data.quizzes.filter(q => !oldQuizIds.has(q.id))
db.data.questions = db.data.questions.filter(q => !oldQuestionIds.has(q.id))
db.data.answerOptions = db.data.answerOptions.filter(o => !oldQuestionIds.has(o.questionId))
db.data.sectionProgress = db.data.sectionProgress.filter(p => !oldSectionIds.has(p.sectionId))
db.data.quizAttempts = db.data.quizAttempts.filter(a => !oldQuizIds.has(a.quizId))

const created = []
for (let idx = 0; idx < parsed.length; idx++) {
  const sec = parsed[idx]
  const sectionId = nextId('sections')
  db.data.sections.push({
    id: sectionId,
    manualId,
    title: sec.title,
    content: sec.content,
    sectionNumber: idx + 1,
    keyPoints: sec.keyPoints,
    estimatedMinutes: sec.estimatedMinutes,
    imageUrl: null
  })
  created.push({ sectionId, title: sec.title, content: sec.content, keyPoints: sec.keyPoints })
}

async function quizFor(sec) {
  if (useAI) {
    const prompt = `You write multiple-choice quizzes for employee training.
Section title: ${sec.title}
Section text:
${sec.content.slice(0, 1500)}

Reply with ONLY a JSON object, no prose:
{"questions":[{"questionText":"...","explanation":"...","options":[{"optionText":"...","isCorrect":true},{"optionText":"...","isCorrect":false},{"optionText":"...","isCorrect":false},{"optionText":"...","isCorrect":false}]}]}
Rules: exactly 3 questions, exactly 4 options each, exactly one correct per question, strictly based on the text.`
    try {
      const raw = await withTimeout(chatJson({ messages: [{ role: 'user', content: prompt }], temperature: 0.2, maxTokens: 900, attempts: 1 }), 25000, sec.title)
      const fixed = validateAndFixQuiz(raw)
      if (fixed) return { questions: fixed.questions, byAI: true }
    } catch (e) {
      console.warn('  AI quiz failed:', sec.title, '-', e.message)
    }
  }
  return { questions: fallbackQuiz(sec).questions, byAI: false }
}

let aiCount = 0
const CONCURRENCY = 6
for (let i = 0; i < created.length; i += CONCURRENCY) {
  const batch = created.slice(i, i + CONCURRENCY)
  const results = await Promise.all(batch.map(quizFor))
  for (let k = 0; k < batch.length; k++) {
    const sec = batch[k]
    const q = results[k]
    if (q.byAI) aiCount++
    const quizId = nextId('quizzes')
    db.data.quizzes.push({ id: quizId, sectionId: sec.sectionId, passingScore: 70, generatedBy: q.byAI ? 'ai' : 'manual', updatedAt: new Date().toISOString() })
    for (const question of q.questions) {
      const questionId = nextId('questions')
      db.data.questions.push({ id: questionId, quizId, questionText: question.questionText, explanation: question.explanation })
      for (const opt of question.options) {
        db.data.answerOptions.push({ id: nextId('answerOptions'), questionId, optionText: opt.optionText, isCorrect: !!opt.isCorrect })
      }
    }
  }
  console.log(`  quizzes ${Math.min(i + CONCURRENCY, created.length)}/${created.length}`)
}

manual.aiGenerated = aiCount > 0
manual.description = `Imported from ${manual.sourcePdf?.fileName || pdfPath.split('/').pop()} — ${created.length} sections with quizzes.`
manual.updatedAt = new Date().toISOString()
await db.write()

console.log('\n=== REPORT ===')
console.log(`manual ${manualId}: ${created.length} sections, ${aiCount} AI quizzes, ${created.length - aiCount} template quizzes`)
created.forEach((s, i) => {
  const quiz = db.data.quizzes.find(q => q.sectionId === s.sectionId)
  const qs = db.data.questions.filter(q => q.quizId === quiz.id)
  console.log(`${i + 1}. ${s.title} | ${s.content.length} chars | ${qs.length} questions`)
})
