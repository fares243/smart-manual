// Employee management routes (manager only) — SPEC §4
import express from 'express'
import bcrypt from 'bcryptjs'
import { authenticateToken, authorizeRole } from '../middleware/auth.js'
import { db, initializeDb, nextId } from '../config/db.js'

const router = express.Router()

// GET /employees — list employees with assigned counts + completion %
router.get('/', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const employees = db.data.users.filter(u => u.role === 'employee')
    const manuals = db.data.manuals.filter(m => m.isPublished)
    const manualIds = manuals.map(m => m.id)
    const sectionIds = db.data.sections.filter(s => manualIds.includes(s.manualId)).map(s => s.id)

    const result = employees.map(emp => {
      const assignedManuals = db.data.assignments.filter(a => a.employeeId === emp.id)
      const assignedIds = assignedManuals.map(a => a.manualId)
      const progress = db.data.sectionProgress.filter(p => p.userId === emp.id && sectionIds.includes(p.sectionId))
      const passed = progress.filter(p => p.isPassed).length
      const total = sectionIds.length
      return {
        id: emp.id,
        name: emp.name,
        email: emp.email,
        assignedCount: assignedIds.length,
        completedSections: passed,
        totalSections: total,
        completionPct: total ? Math.round((passed / total) * 100) : 0
      }
    })
    res.json(result)
  } catch (error) {
    console.error('List employees error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /employees — create employee (manager only)
router.post('/', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const { name, email, password } = req.body
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password required' })
    }
    if (db.data.users.find(u => u.email === email)) {
      return res.status(400).json({ message: 'User already exists' })
    }
    const hashed = await bcrypt.hash(password, 10)
    const newEmp = {
      id: nextId('users'),
      email,
      password: hashed,
      name,
      role: 'employee',
      createdAt: new Date().toISOString()
    }
    db.data.users.push(newEmp)
    await db.write()
    res.status(201).json({ id: newEmp.id, email: newEmp.email, name: newEmp.name, role: newEmp.role })
  } catch (error) {
    console.error('Create employee error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router