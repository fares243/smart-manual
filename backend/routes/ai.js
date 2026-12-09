// AI routes — SPEC §4 (improve-section, generate-quiz)
import express from 'express'
import { authenticateToken, authorizeRole } from '../middleware/auth.js'
import { db, initializeDb, nextId } from '../config/db.js'
import { chatJson, extractJson } from '../services/aiClient.js'

const router = express.Router()

// POST /ai/improve-section {sectionId} → {content} (markdown, richer)
router.post('/improve-section', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const { sectionId } = req.body
    const section = db.data.sections.find(s => s.id === parseInt(sectionId))
    if (!section) return res.status(404).json({ message: 'Section not found' })

    const prompt = `Improve this training section content into clean, well-structured Markdown.
Preserve all substance and policy. Add better formatting: headings (###), bullet lists, bold key terms, tables if appropriate.
Return JSON: { "content": "improved markdown here" }

Title: ${section.title}
Current Content:
${section.content}`

    const result = await chatJson({
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      maxTokens: 3000
    })
    const improved = result?.content || section.content
    res.json({ content: improved })
  } catch (error) {
    console.error('Improve section error:', error)
    res.status(500).json({ message: 'AI service error' })
  }
})

// POST /ai/generate-quiz {sectionId} → created quiz
router.post('/generate-quiz', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const { sectionId } = req.body
    const section = db.data.sections.find(s => s.id === parseInt(sectionId))
    if (!section) return res.status(404).json({ message: 'Section not found' })

    const prompt = `Create a multiple choice quiz for employee training based on this section.
Section Title: ${section.title}
Content: ${section.content.slice(0, 2500)}

Return JSON with schema:
{
  "questions": [
    {
      "questionText": "Question text here?",
      "explanation": "Why this answer is correct based on the text.",
      "options": [
        { "optionText": "Choice A", "isCorrect": true },
        { "optionText": "Choice B", "isCorrect": false },
        { "optionText": "Choice C", "isCorrect": false },
        { "optionText": "Choice D", "isCorrect": false }
      ]
    }
  ]
}
Provide 3 to 5 questions, exactly 4 options per question, exactly one correct option.`

    let quizData = null
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const raw = await chatJson({
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          maxTokens: 2500
        })
        if (raw && Array.isArray(raw.questions)) {
          quizData = raw
          break
        }
      } catch {}
    }

    // Fallback
    if (!quizData) {
      quizData = {
        questions: [
          { questionText: `What is a primary focus of "${section.title}"?`, explanation: 'Refer to the section.', options: [
            { optionText: (section.keyPoints?.[0] || 'Following procedures'), isCorrect: true },
            { optionText: 'Ignoring guidelines', isCorrect: false },
            { optionText: 'Skipping steps', isCorrect: false },
            { optionText: 'None of the above', isCorrect: false }
          ]},
          { questionText: `Which guideline applies to "${section.title}"?`, explanation: 'Compliance is mandatory.', options: [
            { optionText: 'Following company protocols', isCorrect: true },
            { optionText: 'Operating without authorization', isCorrect: false },
            { optionText: 'Avoiding training', isCorrect: false },
            { optionText: 'Delaying reports', isCorrect: false }
          ]},
          { questionText: 'What is required after completing this section?', explanation: 'Passing the quiz unlocks next section.', options: [
            { optionText: 'Passing the knowledge check', isCorrect: true },
            { optionText: 'Exiting the portal', isCorrect: false },
            { optionText: 'Waiting for review', isCorrect: false },
            { optionText: 'Submitting paper form', isCorrect: false }
          ]}
        ]
      }
    }

    // Validate/fix
    const validQuestions = quizData.questions.slice(0, 5).map(q => {
      const opts = (q.options || []).slice(0, 4)
      let correctCount = opts.filter(o => o.isCorrect).length
      if (correctCount !== 1) {
        opts.forEach((o, i) => o.isCorrect = i === 0)
      }
      return {
        questionText: q.questionText,
        explanation: q.explanation || '',
        options: opts.map(o => ({ optionText: String(o.optionText || 'Option'), isCorrect: !!o.isCorrect }))
      }
    }).filter(q => q.options.length >= 2)

    if (validQuestions.length < 3) {
      return res.status(500).json({ message: 'Failed to generate valid quiz' })
    }

    // Create quiz
    const quizId = nextId('quizzes')
    db.data.quizzes.push({
      id: quizId,
      sectionId: section.id,
      passingScore: 70,
      generatedBy: 'ai',
      updatedAt: new Date().toISOString()
    })
    for (const q of validQuestions) {
      const questionId = nextId('questions')
      db.data.questions.push({ id: questionId, quizId, questionText: q.questionText, explanation: q.explanation })
      for (const opt of q.options) {
        db.data.answerOptions.push({ id: nextId('answerOptions'), questionId, optionText: opt.optionText, isCorrect: opt.isCorrect })
      }
    }
    await db.write()

    const newQuiz = db.data.quizzes.find(q => q.id === quizId)
    const questions = db.data.questions.filter(q => q.quizId === quizId).map(q => ({
      ...q,
      options: db.data.answerOptions.filter(o => o.questionId === q.id)
    }))
    res.status(201).json({ ...newQuiz, questions })
  } catch (error) {
    console.error('Generate quiz error:', error)
    res.status(500).json({ message: 'AI service error' })
  }
})

export default router