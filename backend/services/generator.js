// Full Async Generation-Job Pipeline (SPEC §5)
import fs from 'fs'
import path from 'path'
import { db, initializeDb, nextId } from '../config/db.js'
import { extractPdf } from './pdf.js'
import { chatJson, logUsage } from './aiClient.js'

// Helper to update job status & progress in DB
async function updateJob(jobId, updates) {
  await initializeDb()
  const job = db.data.generationJobs.find(j => j.id === jobId)
  if (!job) return
  Object.assign(job, updates, { updatedAt: new Date().toISOString() })
  if (updates.message) {
    if (!job.log) job.log = []
    job.log.push({ at: new Date().toISOString(), message: updates.message })
  }
  await db.write()
}

// Chunk text ~10k chars with 600 overlap on paragraph boundaries
export function chunkText(text, maxChars = 10000, overlap = 600) {
  if (!text || text.length <= maxChars) return [text || '']
  const chunks = []
  let index = 0
  while (index < text.length) {
    let end = Math.min(index + maxChars, text.length)
    if (end < text.length) {
      const searchWindow = text.slice(Math.max(index, end - overlap), end)
      const lastParagraph = searchWindow.lastIndexOf('\n\n')
      if (lastParagraph !== -1) {
        end = Math.max(index, end - overlap) + lastParagraph + 2
      } else {
        const lastSpace = searchWindow.lastIndexOf(' ')
        if (lastSpace !== -1) {
          end = Math.max(index, end - overlap) + lastSpace + 1
        }
      }
    }
    chunks.push(text.slice(index, end).trim())
    if (end >= text.length) break
    index = Math.max(index + 1, end - overlap)
  }
  return chunks.filter(c => c.length > 0)
}

// Remove PDF artefacts: form feeds, running headers, bare page numbers
export function cleanPdfText(raw) {
  return String(raw || '').replace(/[\u0000-\u0008\u000b\u000e-\u001f]/g, '')
    .replace(/\r/g, '')
    .replace(/\f/g, '\n\n')
    .replace(/^\s*Page\s+\d+(\s+of\s+\d+)?\s*$/gim, '')
    .replace(/^\s*\d{1,3}\s*$/gm, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function isHeadingBlock(block, next) {
  if (!block || block.bullet) return false
  const t = block.text.trim()
  if (!t || t.length > 90) return false
  if (/[.;:,]$/.test(t)) return false
  if (/\t\s*\d{1,3}\s*$/.test(t)) return false
  if (!next || next.text.length < 150) return false
  if (/^\d+(\.\d+)*[.)]?\s+\S/.test(t)) return true
  if (t === t.toUpperCase() && /[A-Z]/.test(t) && t.split(/\s+/).length <= 10) return true
  const words = t.split(/\s+/)
  if (words.length >= 2 && words.length <= 10) {
    const cap = words.filter(w => /^[A-Z0-9"'(]/.test(w)).length
    if (cap >= Math.ceil(words.length * 0.6)) return true
  }
  return false
}

// Deterministic structuring by detected headings — always succeeds, never blocks a demo
export function heuristicStructure(text, manualTitle) {
  const clean = cleanPdfText(text)

  // Group lines into blocks separated by blank lines; keep bullet lists as one block.
  const blocks = []
  for (const raw of clean.split(/\n\s*\n/)) {
    const lines = raw.split('\n').map(l => l.trim()).filter(Boolean)
    if (!lines.length) continue
    const bulletCount = lines.filter(l => /^[•·\-*]\s+/.test(l)).length
    if (bulletCount >= Math.max(1, Math.floor(lines.length * 0.6))) {
      blocks.push({
        bullet: true,
        text: lines.map(l => '- ' + l.replace(/^[•·\-*]\s+/, '')).join('\n')
      })
    } else {
      blocks.push({ bullet: false, text: lines.join(' ') })
    }
  }

  const sections = []
  let title = manualTitle || 'Overview'
  let acc = []
  const flush = () => {
    const content = acc.join('\n\n').trim()
    if (content) sections.push({ title: title || 'Overview', content })
    acc = []
  }

  let i = 0
  while (i < blocks.length) {
    // Skip repeated navigation / table-of-contents clusters: 3+ consecutive short blocks
    let j = i
    while (j < blocks.length && !blocks[j].bullet && blocks[j].text.length <= 90) j++
    if (j - i >= 3 && j < blocks.length) {
      i = j
      continue
    }

    if (isHeadingBlock(blocks[i], blocks[i + 1])) {
      flush()
      title = blocks[i].text.replace(/^\d+(\.\d+)*[.)]?\s*/, '').trim() || blocks[i].text
    } else {
      acc.push(blocks[i].text)
    }
    i++
  }
  flush()

  // Merge tiny fragments into the following section (or the previous one when last)
  const merged = []
  for (let k = 0; k < sections.length; k++) {
    let s = sections[k]
    while (s.content.length < 200 && k + 1 < sections.length) {
      const next = sections[++k]
      s = { title: next.title, content: (s.content ? s.content + '\n\n' : '') + next.content }
    }
    if (s.content.length < 120 && merged.length) {
      merged[merged.length - 1].content += '\n\n' + s.content
    } else if (s.content) {
      if (merged.length && merged[merged.length - 1].title === s.title) {
        merged[merged.length - 1].content += '\n\n' + s.content
      } else {
        merged.push(s)
      }
    }
  }

  // Split overly long sections at paragraph boundaries (and oversized paragraphs at word boundaries)
  const MAX = 6000
  const out = []
  for (const s of merged) {
    if (s.content.length <= MAX) { out.push(s); continue }
    const paras = s.content.split(/\n\s*\n/)
    const chunks = []
    let buf = ''
    const pushBig = (text) => {
      let t = text
      while (t.length > MAX) {
        let cut = t.lastIndexOf(' ', MAX)
        if (cut < MAX * 0.5) cut = MAX
        chunks.push(t.slice(0, cut).trim())
        t = t.slice(cut).trim()
      }
      if (t) chunks.push(t)
    }
    for (const p of paras) {
      if (p.length > MAX) {
        if (buf) { chunks.push(buf); buf = '' }
        pushBig(p)
        continue
      }
      if (buf && buf.length + p.length > MAX) { chunks.push(buf); buf = p }
      else buf += (buf ? '\n\n' : '') + p
    }
    if (buf) chunks.push(buf)
    chunks.forEach((c, idx) => out.push({
      title: idx === 0 ? s.title : `${s.title} (part ${idx + 1})`,
      content: c
    }))
  }

  const MAX_SECTIONS = 60
  let final = out
  if (out.length > MAX_SECTIONS) {
    const groupSize = Math.ceil(out.length / MAX_SECTIONS)
    final = []
    for (let k = 0; k < out.length; k += groupSize) {
      const slice = out.slice(k, k + groupSize)
      final.push({
        title: slice[0].title.replace(/ \(part \d+\)$/, ''),
        content: slice.map(x => x.content).join('\n\n')
      })
    }
  }
  if (!final.length) {
    final = [{ title: manualTitle || 'Overview', content: clean || String(text || '') }]
  }

  const seenTitles = new Map()
  return final.map((s, idx) => {
    let title = (s.title || `Section ${idx + 1}`).replace(/ \(part \d+\)$/, '')
    const n = (seenTitles.get(title) || 0) + 1
    seenTitles.set(title, n)
    if (n > 1) title = `${title} (part ${n})`
    return {
      title,
      content: s.content,
      keyPoints: ['Key policy requirement'],
      estimatedMinutes: Math.max(2, Math.min(12, Math.round(s.content.length / 900)))
    }
  })
}

// Validate & fix quiz format
export function validateAndFixQuiz(quizObj) {
  if (!quizObj || !Array.isArray(quizObj.questions)) return null
  const validQuestions = []

  for (const q of quizObj.questions) {
    if (!q || !q.questionText || !Array.isArray(q.options) || q.options.length < 2) continue
    const options = q.options.slice(0, 4)
    const correctCount = options.filter(o => o && o.isCorrect).length
    if (correctCount !== 1) {
      options.forEach((o, idx) => { o.isCorrect = (idx === 0) })
    }
    validQuestions.push({
      questionText: q.questionText,
      explanation: q.explanation || 'Refer to the section manual for details.',
      options: options.map(o => ({ optionText: String(o.optionText || 'Option'), isCorrect: !!o.isCorrect }))
    })
  }

  if (validQuestions.length < 3) return null
  return { questions: validQuestions.slice(0, 5) }
}

function fallbackQuiz(section) {
  const topic = section.title
  const keyPoint = (section.keyPoints && section.keyPoints[0]) || 'Following the documented procedure'
  return {
    questions: [
      {
        questionText: `What is a primary focus of "${topic}"?`,
        explanation: `The section "${topic}" sets out the required behaviour for this policy area.`,
        options: [
          { optionText: keyPoint, isCorrect: true },
          { optionText: 'Ignoring the documented procedure', isCorrect: false },
          { optionText: 'Deferring the requirement to a later date', isCorrect: false },
          { optionText: 'None of the above', isCorrect: false }
        ]
      },
      {
        questionText: `Which statement best reflects the "${topic}" policy?`,
        explanation: 'Company policy must be followed as written; exceptions need manager approval.',
        options: [
          { optionText: 'Follow the documented policy and ask when unsure', isCorrect: true },
          { optionText: 'Use personal judgement instead of the policy', isCorrect: false },
          { optionText: 'Apply the policy only to new employees', isCorrect: false },
          { optionText: 'Skip the policy during busy periods', isCorrect: false }
        ]
      },
      {
        questionText: 'What should you do if a requirement in this manual is unclear?',
        explanation: 'Ask your manager or the People team before acting — never guess on compliance matters.',
        options: [
          { optionText: 'Ask your manager or the People team', isCorrect: true },
          { optionText: 'Decide for yourself and continue', isCorrect: false },
          { optionText: 'Wait until the annual review', isCorrect: false },
          { optionText: 'Ignore the requirement', isCorrect: false }
        ]
      }
    ]
  }
}

// Main async generation pipeline runner
export async function runGenerationJob(jobId, manualId, filePath, originalFileName) {
  try {
    await updateJob(jobId, { status: 'extracting', step: 'Extracting text from PDF', progress: 5, message: 'Starting PDF extraction' })

    const pdfData = await extractPdf(filePath)
    if (!pdfData.text || pdfData.text.length < 50) {
      throw new Error('Extracted text is empty or unreadable')
    }

    await updateJob(jobId, { status: 'analyzing', step: 'Analyzing document structure', progress: 20, message: `Extracted ${pdfData.pages} pages, ${pdfData.words} words.` })

    await initializeDb()
    const manual = db.data.manuals.find(m => m.id === manualId)
    if (manual) {
      manual.sourcePdf = { fileName: originalFileName, pages: pdfData.pages, words: pdfData.words }
      await db.write()
    }

    await updateJob(jobId, { status: 'structuring', step: 'Structuring sections', progress: 35, message: 'Detecting headings and building readable sections...' })

    // Deterministic, fast structuring. Never depends on a flaky free model.
    let allSections = heuristicStructure(pdfData.text, manual?.title || 'Manual')
    if (!allSections.length) throw new Error('Could not find any content to structure')

    await updateJob(jobId, {
      status: 'quizzes',
      step: 'Generating quizzes with AI',
      progress: 60,
      message: `Detected ${allSections.length} sections. Generating a quiz for each...`
    })

    // AI quizzes per section, with a safe fallback per section
    const generatedQuizzesData = []
    let aiQuizzes = 0

    for (let idx = 0; idx < allSections.length; idx++) {
      const sec = allSections[idx]
      let quizData = null
      let byAI = false

      const quizPrompt = `You write multiple-choice quizzes for employee training.
Section title: ${sec.title}
Section text:
${sec.content.slice(0, 1800)}

Reply with ONLY a JSON object, no prose, no markdown fences:
{"questions":[{"questionText":"...","explanation":"...","options":[{"optionText":"...","isCorrect":true},{"optionText":"...","isCorrect":false},{"optionText":"...","isCorrect":false},{"optionText":"...","isCorrect":false}]}]}
Rules: exactly 3 questions, exactly 4 options each, exactly one correct option per question, all based strictly on the section text.`

      try {
        const rawQ = await chatJson({
          messages: [{ role: 'user', content: quizPrompt }],
          temperature: 0.2,
          maxTokens: 1600,
          attempts: 1
        })
        quizData = validateAndFixQuiz(rawQ)
        if (quizData) { aiQuizzes++; byAI = true }
      } catch (err) {
        console.warn(`Quiz AI failed for "${sec.title}":`, err.message)
      }

      if (!quizData) quizData = fallbackQuiz(sec)

      generatedQuizzesData.push({
        sectionIndex: idx,
        generatedBy: byAI ? 'ai' : 'manual',
        passingScore: 70,
        questions: quizData.questions
      })

      const pct = 60 + Math.round(((idx + 1) / allSections.length) * 25)
      await updateJob(jobId, {
        progress: Math.min(85, pct),
        message: `Quiz ${idx + 1}/${allSections.length} ready (${quizData.questions.length} questions)`
      })
    }

    const aiUsed = aiQuizzes > 0

    await updateJob(jobId, { status: 'saving', step: 'Saving manual and quizzes', progress: 92, message: 'Saving to database...' })

    await initializeDb()
    const targetManual = db.data.manuals.find(m => m.id === manualId)
    if (!targetManual) throw new Error('Manual not found during save')

    targetManual.aiGenerated = aiUsed
    targetManual.updatedAt = new Date().toISOString()
    if (!targetManual.description || /^processing/i.test(targetManual.description)) {
      targetManual.description = `Imported from ${originalFileName} — ${allSections.length} sections with AI-generated quizzes.`
    }

    for (let idx = 0; idx < allSections.length; idx++) {
      const sec = allSections[idx]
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

      const qz = generatedQuizzesData[idx]
      const quizId = nextId('quizzes')
      db.data.quizzes.push({
        id: quizId,
        sectionId,
        passingScore: qz.passingScore,
        generatedBy: qz.generatedBy,
        updatedAt: new Date().toISOString()
      })

      for (const q of qz.questions) {
        const questionId = nextId('questions')
        db.data.questions.push({
          id: questionId,
          quizId,
          questionText: q.questionText,
          explanation: q.explanation
        })

        for (const opt of q.options) {
          db.data.answerOptions.push({
            id: nextId('answerOptions'),
            questionId,
            optionText: opt.optionText,
            isCorrect: opt.isCorrect
          })
        }
      }
    }

    await db.write()

    await updateJob(jobId, {
      status: 'ready',
      step: 'Completed successfully',
      progress: 100,
      message: `Created ${allSections.length} sections and ${aiQuizzes} AI-generated quizzes.`
    })

  } catch (err) {
    console.error('Generation job failed:', err)
    await updateJob(jobId, {
      status: 'failed',
      step: 'Generation failed',
      progress: 100,
      error: err.message,
      message: `Error: ${err.message}`
    })
  }
}

export default { runGenerationJob, chunkText, heuristicStructure, validateAndFixQuiz, cleanPdfText }
