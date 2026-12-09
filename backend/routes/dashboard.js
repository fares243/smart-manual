// Dashboard routes — SPEC §4
import express from 'express'
import { authenticateToken, authorizeRole } from '../middleware/auth.js'
import { db, initializeDb } from '../config/db.js'

const router = express.Router()

// GET /dashboard/manager
router.get('/manager', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const manuals = db.data.manuals
    const employees = db.data.users.filter(u => u.role === 'employee')
    const publishedManuals = manuals.filter(m => m.isPublished)
    const publishedIds = publishedManuals.map(m => m.id)
    const sectionIds = db.data.sections.filter(s => publishedIds.includes(s.manualId)).map(s => s.id)
    const quizIds = db.data.quizzes.filter(q => sectionIds.includes(q.sectionId)).map(q => q.id)
    const attempts = db.data.quizAttempts.filter(a => quizIds.includes(a.quizId))
    const passedAttempts = attempts.filter(a => a.isPassed)
    const avgScore = passedAttempts.length ? Math.round(passedAttempts.reduce((a,b)=>a+b.score,0)/passedAttempts.length) : 0

    const progress = db.data.sectionProgress.filter(p => sectionIds.includes(p.sectionId) && p.isPassed)
    const totalPossible = employees.length * sectionIds.length
    const completionRate = totalPossible ? Math.round((progress.length / totalPossible) * 100) : 0

    const acks = db.data.acknowledgments.filter(a => publishedIds.includes(a.manualId))
    const pendingSignatures = employees.length - acks.length

    const recentActivity = []
    // Recent quiz attempts
    for (const a of attempts.slice(-5).reverse()) {
      const u = db.data.users.find(u => u.id === a.userId)
      const q = db.data.quizzes.find(q => q.id === a.quizId)
      const s = q ? db.data.sections.find(s => s.id === q.sectionId) : null
      const m = s ? db.data.manuals.find(m => m.id === s.manualId) : null
      recentActivity.push({
        type: 'quiz',
        message: `${u?.name} ${a.isPassed ? 'passed' : 'failed'} quiz for ${s?.title || 'section'}${m ? ` (${m.title})` : ''}`,
        at: a.submittedAt
      })
    }
    // Recent signings
    for (const ack of acks.slice(-3).reverse()) {
      const u = db.data.users.find(u => u.id === ack.userId)
      const m = db.data.manuals.find(m => m.id === ack.manualId)
      recentActivity.push({
        type: 'signature',
        message: `${u?.name} signed ${m?.title || 'manual'}`,
        at: ack.signedAt
      })
    }

    res.json({
      manuals: manuals.length,
      employees: employees.length,
      completionRate,
      avgScore,
      pendingSignatures,
      recentActivity: recentActivity.sort((a,b)=> new Date(b.at)-new Date(a.at)).slice(0, 10)
    })
  } catch (error) {
    console.error('Manager dashboard error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /dashboard/employee
router.get('/employee', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const assignments = db.data.assignments.filter(a => a.employeeId === req.user.id)
    const manualIds = assignments.map(a => a.manualId)
    const manuals = db.data.manuals.filter(m => manualIds.includes(m.id) && m.isPublished)
    const sectionIds = db.data.sections.filter(s => manualIds.includes(s.manualId)).map(s => s.id)
    const quizIds = db.data.quizzes.filter(q => sectionIds.includes(q.sectionId)).map(q => q.id)

    const progress = db.data.sectionProgress.filter(p => p.userId === req.user.id && sectionIds.includes(p.sectionId))
    const passed = progress.filter(p => p.isPassed)

    const attempts = db.data.quizAttempts.filter(a => a.userId === req.user.id && quizIds.includes(a.quizId))
    const passedAttempts = attempts.filter(a => a.isPassed)
    const avgScore = passedAttempts.length ? Math.round(passedAttempts.reduce((a,b)=>a+b.score,0)/passedAttempts.length) : 0

    const acks = db.data.acknowledgments.filter(a => a.userId === req.user.id && manualIds.includes(a.manualId))

    res.json({
      manuals: manuals.length,
      completedSections: passed.length,
      totalSections: sectionIds.length,
      avgScore,
      signatures: acks.length
    })
  } catch (error) {
    console.error('Employee dashboard error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router