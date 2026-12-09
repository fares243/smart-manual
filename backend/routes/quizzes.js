// Quiz management routes (extended per SPEC §4)
import express from 'express'
import { authenticateToken, authorizeRole } from '../middleware/auth.js'
import { db, initializeDb, nextId } from '../config/db.js'

const router = express.Router()

// GET /quizzes/section/:sectionId — quiz + questions/options (hide isCorrect for employees)
router.get('/section/:sectionId', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const sectionId = parseInt(req.params.sectionId)
    const section = db.data.sections.find(s => s.id === sectionId)
    if (!section) return res.status(404).json({ message: 'Section not found' })
    
    const manual = db.data.manuals.find(m => m.id === section.manualId)
    if (!manual.isPublished && req.user.role === 'employee') {
      return res.status(403).json({ message: 'Access denied' })
    }

    const quiz = db.data.quizzes.find(q => q.sectionId === sectionId)
    if (!quiz) return res.status(404).json({ message: 'Quiz not found for this section' })

    const questions = db.data.questions.filter(q => q.quizId === quiz.id)
    const questionsWithOptions = questions.map(q => {
      const options = db.data.answerOptions.filter(o => o.questionId === q.id)
      const sanitizedOptions = options.map(o => ({
        id: o.id,
        optionText: o.optionText,
        ...(req.user.role === 'manager' ? { isCorrect: o.isCorrect } : {})
      }))
      return {
        id: q.id,
        questionText: q.questionText,
        explanation: q.explanation,
        options: sanitizedOptions
      }
    })

    res.json({ ...quiz, questions: questionsWithOptions })
  } catch (error) {
    console.error('Get quiz error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /quizzes — create quiz for a section (manager only)
router.post('/', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const { sectionId, passingScore, questions } = req.body
    
    const section = db.data.sections.find(s => s.id === parseInt(sectionId))
    if (!section) return res.status(404).json({ message: 'Section not found' })

    const newQuiz = {
      id: nextId('quizzes'),
      sectionId: parseInt(sectionId),
      passingScore: parseInt(passingScore) || 70,
      generatedBy: 'manual',
      updatedAt: new Date().toISOString()
    }
    db.data.quizzes.push(newQuiz)

    if (questions && Array.isArray(questions)) {
      for (const q of questions) {
        const newQuestion = {
          id: nextId('questions'),
          quizId: newQuiz.id,
          questionText: q.questionText,
          explanation: q.explanation || ''
        }
        db.data.questions.push(newQuestion)

        if (q.options && Array.isArray(q.options)) {
          for (const opt of q.options) {
            db.data.answerOptions.push({
              id: nextId('answerOptions'),
              questionId: newQuestion.id,
              optionText: opt.optionText,
              isCorrect: !!opt.isCorrect
            })
          }
        }
      }
    }
    await db.write()
    res.status(201).json(newQuiz)
  } catch (error) {
    console.error('Create quiz error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// PUT /quizzes/:id — replace quiz questions/options (manager only)
router.put('/:id', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const quizId = parseInt(req.params.id)
    const quizIndex = db.data.quizzes.findIndex(q => q.id === quizId)
    if (quizIndex === -1) return res.status(404).json({ message: 'Quiz not found' })

    const { passingScore, questions } = req.body

    // Delete existing questions/options
    const oldQuestionIds = db.data.questions.filter(q => q.quizId === quizId).map(q => q.id)
    db.data.questions = db.data.questions.filter(q => q.quizId !== quizId)
    db.data.answerOptions = db.data.answerOptions.filter(o => !oldQuestionIds.includes(o.questionId))

    // Update quiz
    db.data.quizzes[quizIndex] = {
      ...db.data.quizzes[quizIndex],
      passingScore: parseInt(passingScore) || db.data.quizzes[quizIndex].passingScore,
      generatedBy: 'manual',
      updatedAt: new Date().toISOString()
    }

    // Add new questions
    if (questions && Array.isArray(questions)) {
      for (const q of questions) {
        const newQuestion = {
          id: nextId('questions'),
          quizId,
          questionText: q.questionText,
          explanation: q.explanation || ''
        }
        db.data.questions.push(newQuestion)
        if (q.options && Array.isArray(q.options)) {
          for (const opt of q.options) {
            db.data.answerOptions.push({
              id: nextId('answerOptions'),
              questionId: newQuestion.id,
              optionText: opt.optionText,
              isCorrect: !!opt.isCorrect
            })
          }
        }
      }
    }
    await db.write()
    res.json(db.data.quizzes[quizIndex])
  } catch (error) {
    console.error('Update quiz error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// DELETE /quizzes/:id — delete quiz (manager only)
router.delete('/:id', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const quizId = parseInt(req.params.id)
    const quizIndex = db.data.quizzes.findIndex(q => q.id === quizId)
    if (quizIndex === -1) return res.status(404).json({ message: 'Quiz not found' })

    const questionIds = db.data.questions.filter(q => q.quizId === quizId).map(q => q.id)
    db.data.questions = db.data.questions.filter(q => q.quizId !== quizId)
    db.data.answerOptions = db.data.answerOptions.filter(o => !questionIds.includes(o.questionId))
    db.data.quizzes.splice(quizIndex, 1)
    await db.write()
    res.json({ message: 'Quiz deleted successfully' })
  } catch (error) {
    console.error('Delete quiz error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /quizzes/:quizId/check — quick-check one option (non-scoring, mid-deck).
// Validates quiz/question/option belong together. Does NOT save a quizAttempt,
// does NOT update sectionProgress, and only returns the outcome for the asked
// question so no other answers are leaked.
router.post('/:quizId/check', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const quizId = parseInt(req.params.quizId)
    const { questionId, optionId } = req.body || {}

    const quiz = db.data.quizzes.find(q => q.id === quizId)
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' })

    const section = db.data.sections.find(s => s.id === quiz.sectionId)
    if (!section) return res.status(404).json({ message: 'Section not found' })

    const manual = db.data.manuals.find(m => m.id === section.manualId)
    if (!manual.isPublished && req.user.role === 'employee') {
      return res.status(403).json({ message: 'Access denied' })
    }

    const question = db.data.questions.find(q => q.id === parseInt(questionId))
    if (!question || question.quizId !== quizId) {
      return res.status(404).json({ message: 'Question not found for this quiz' })
    }

    const option = db.data.answerOptions.find(o => o.id === parseInt(optionId))
    if (!option || option.questionId !== question.id) {
      return res.status(404).json({ message: 'Option not found for this question' })
    }

    const correctOption = db.data.answerOptions.find(o => o.questionId === question.id && o.isCorrect)

    res.json({
      isCorrect: !!correctOption && correctOption.id === option.id,
      correctOptionId: correctOption ? correctOption.id : null,
      explanation: question.explanation || ''
    })
  } catch (error) {
    console.error('Quiz check error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /quizzes/:quizId/submit — submit quiz attempt with detailed results
router.post('/:quizId/submit', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const quizId = parseInt(req.params.quizId)
    const { answers } = req.body // { questionId: optionId }

    const quiz = db.data.quizzes.find(q => q.id === quizId)
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' })

    const section = db.data.sections.find(s => s.id === quiz.sectionId)
    if (!section) return res.status(404).json({ message: 'Section not found' })

    const manual = db.data.manuals.find(m => m.id === section.manualId)
    if (!manual.isPublished && req.user.role === 'employee') {
      return res.status(403).json({ message: 'Access denied' })
    }

    const questions = db.data.questions.filter(q => q.quizId === quizId)
    let correctCount = 0
    const results = []

    for (const q of questions) {
      const selectedOptionId = answers?.[q.id]
      const correctOption = db.data.answerOptions.find(o => o.questionId === q.id && o.isCorrect)
      
      const isCorrect = correctOption && selectedOptionId === correctOption.id
      if (isCorrect) correctCount++

      results.push({
        questionId: q.id,
        selectedOptionId: selectedOptionId || null,
        correctOptionId: correctOption?.id || null,
        isCorrect,
        explanation: q.explanation || ''
      })
    }

    const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0
    const isPassed = score >= quiz.passingScore

    // Save attempt with answers
    const attempt = {
      id: nextId('quizAttempts'),
      quizId,
      userId: req.user.id,
      score,
      isPassed,
      submittedAt: new Date().toISOString(),
      answers: Object.fromEntries(
        Object.entries(answers || {}).map(([k,v]) => [parseInt(k), parseInt(v)])
      )
    }
    db.data.quizAttempts.push(attempt)

    // Update progress if passed
    if (isPassed) {
      let progress = db.data.sectionProgress.find(p => p.userId === req.user.id && p.sectionId === section.id)
      if (!progress) {
        db.data.sectionProgress.push({
          id: nextId('sectionProgress'),
          userId: req.user.id,
          sectionId: section.id,
          isPassed: true,
          completedAt: new Date().toISOString()
        })
      } else {
        progress.isPassed = true
        progress.completedAt = new Date().toISOString()
      }
    }

    await db.write()

    res.json({
      score,
      isPassed,
      passingScore: quiz.passingScore,
      correctCount,
      totalQuestions: questions.length,
      results
    })
  } catch (error) {
    console.error('Submit quiz error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router