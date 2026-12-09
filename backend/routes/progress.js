// Progress and e-Signature routes (extended per SPEC §4)
import express from 'express'
import { authenticateToken, authorizeRole } from '../middleware/auth.js'
import { db, initializeDb, nextId } from '../config/db.js'

const router = express.Router()

// GET /progress — employee: own progress + ack; manager: all users/progress/acks
router.get('/', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    if (req.user.role === 'manager') {
      res.json({
        progress: db.data.sectionProgress,
        acknowledgments: db.data.acknowledgments,
        users: db.data.users.filter(u => u.role === 'employee')
      })
    } else {
      const userProgress = db.data.sectionProgress.filter(p => p.userId === req.user.id)
      const userAcks = db.data.acknowledgments.filter(a => a.userId === req.user.id)
      res.json({ progress: userProgress, acknowledgments: userAcks })
    }
  } catch (error) {
    console.error('Get progress error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /progress/acknowledge — require all sections passed, else 400
router.post('/acknowledge', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const { manualId, signature } = req.body
    if (!signature) return res.status(400).json({ message: 'Signature is required' })

    const manual = db.data.manuals.find(m => m.id === parseInt(manualId))
    if (!manual) return res.status(404).json({ message: 'Manual not found' })
    if (!manual.isPublished) return res.status(400).json({ message: 'Manual not published' })

    const sections = db.data.sections.filter(s => s.manualId === manualId)
    const passedProgress = db.data.sectionProgress.filter(p => 
      p.userId === req.user.id && sections.map(s => s.id).includes(p.sectionId) && p.isPassed
    )

    if (passedProgress.length < sections.length) {
      return res.status(400).json({ 
        message: 'All sections must be passed before signing',
        passed: passedProgress.length,
        total: sections.length
      })
    }

    const existing = db.data.acknowledgments.find(a => a.userId === req.user.id && a.manualId === manualId)
    if (existing) {
      existing.signature = signature
      existing.signedAt = new Date().toISOString()
    } else {
      db.data.acknowledgments.push({
        id: nextId('acknowledgments'),
        userId: req.user.id,
        manualId: manualId,
        signature,
        signedAt: new Date().toISOString()
      })
    }
    await db.write()
    res.json({ message: 'Successfully signed manual acknowledgment' })
  } catch (error) {
    console.error('Acknowledge error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /progress/certificate/:manualId — 404 until all sections passed + e-signed
router.get('/certificate/:manualId', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const manualId = parseInt(req.params.manualId)
    const manual = db.data.manuals.find(m => m.id === manualId)
    if (!manual) return res.status(404).json({ message: 'Manual not found' })

    const sections = db.data.sections.filter(s => s.manualId === manualId)
    const passedProgress = db.data.sectionProgress.filter(p => 
      p.userId === req.user.id && sections.map(s => s.id).includes(p.sectionId) && p.isPassed
    )
    const ack = db.data.acknowledgments.find(a => a.userId === req.user.id && a.manualId === manualId)

    if (passedProgress.length < sections.length || !ack) {
      return res.status(404).json({ message: 'Certificate not available yet' })
    }

    const user = db.data.users.find(u => u.id === req.user.id)
    const quizIds = db.data.quizzes.filter(q => sections.map(s => s.id).includes(q.sectionId)).map(q => q.id)
    const attempts = db.data.quizAttempts.filter(a => a.userId === req.user.id && quizIds.includes(a.quizId))
    const scores = attempts.filter(a => a.isPassed).map(a => a.score)
    const avgScore = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : 0

    res.json({
      name: user?.name || 'Employee',
      manualTitle: manual.title,
      sections: sections.map(s => ({ title: s.title, sectionNumber: s.sectionNumber })),
      scoreAvg: avgScore,
      signedAt: ack.signedAt
    })
  } catch (error) {
    console.error('Certificate error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router