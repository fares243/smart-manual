// Assignments routes — SPEC §4
import express from 'express'
import { authenticateToken, authorizeRole } from '../middleware/auth.js'
import { db, initializeDb, nextId } from '../config/db.js'

const router = express.Router()

// GET /assignments/my — employee's assigned manuals
router.get('/my', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const assignments = db.data.assignments.filter(a => a.employeeId === req.user.id)
    const manuals = []
    for (const a of assignments) {
      const m = db.data.manuals.find(m => m.id === a.manualId)
      if (m && m.isPublished) {
        const sections = db.data.sections.filter(s => s.manualId === m.id)
        const passed = db.data.sectionProgress.filter(p => p.userId === req.user.id && sections.map(s => s.id).includes(p.sectionId) && p.isPassed).length
        manuals.push({
          ...m,
          assignedAt: a.assignedAt,
          totalSections: sections.length,
          passedSections: passed
        })
      }
    }
    res.json(manuals)
  } catch (error) {
    console.error('My assignments error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /assignments — assign manual to employees (manager only)
router.post('/', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const { manualId, employeeIds } = req.body
    if (!manualId || !Array.isArray(employeeIds) || employeeIds.length === 0) {
      return res.status(400).json({ message: 'manualId and employeeIds[] required' })
    }
    const manual = db.data.manuals.find(m => m.id === parseInt(manualId))
    if (!manual) return res.status(404).json({ message: 'Manual not found' })
    if (!manual.isPublished) return res.status(400).json({ message: 'Manual must be published first' })

    const now = new Date().toISOString()
    const created = []
    for (const empId of employeeIds) {
      const emp = db.data.users.find(u => u.id === empId && u.role === 'employee')
      if (!emp) continue
      const exists = db.data.assignments.find(a => a.manualId === manualId && a.employeeId === empId)
      if (!exists) {
        const assignment = {
          id: nextId('assignments'),
          manualId: parseInt(manualId),
          employeeId: empId,
          assignedAt: now
        }
        db.data.assignments.push(assignment)
        created.push(assignment)
        // emailOutbox
        db.data.emailOutbox.push({
          id: nextId('emailOutbox'),
          to: emp.email,
          subject: `New manual assigned: ${manual.title}`,
          preview: `You have been assigned "${manual.title}". Please log in to complete it.`,
          sentAt: now
        })
      }
    }
    await db.write()
    res.status(201).json({ created })
  } catch (error) {
    console.error('Create assignment error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router