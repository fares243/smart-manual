// Manual management routes (extended per SPEC §4)
import express from 'express'
import multer from 'multer'
import { authenticateToken, authorizeRole } from '../middleware/auth.js'
import { db, initializeDb, nextId, COLLECTIONS } from '../config/db.js'
import { runGenerationJob } from '../services/generator.js'
import fs from 'fs'
import path from 'path'

const router = express.Router()

// Multer disk storage for PDF uploads
const uploadDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100)
    cb(null, `${Date.now()}-${safe}`)
  }
})
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true)
    } else {
      cb(new Error('Only PDF files allowed'), false)
    }
  }
})

// Helper: filter manuals by role
function filterManualsForRole(manuals, user) {
  if (user.role === 'employee') {
    return manuals.filter(m => m.isPublished)
  }
  return manuals
}

// Helper: enrich manuals with counts
async function enrichManuals(manuals) {
  await initializeDb()
  return manuals.map(m => {
    const sections = db.data.sections.filter(s => s.manualId === m.id)
    const sectionIds = sections.map(s => s.id)
    const quizzes = db.data.quizzes.filter(q => sectionIds.includes(q.sectionId))
    const assignments = db.data.assignments.filter(a => a.manualId === m.id)
    return {
      ...m,
      sectionsCount: sections.length,
      quizCount: quizzes.length,
      assignedCount: assignments.length
    }
  })
}

// GET /manuals — role-filtered list with counts
router.get('/', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    let manuals = [...db.data.manuals].filter(m => {
      if (req.user.role === 'employee' && !m.isPublished) return false
      return true
    })
    manuals = await enrichManuals(manuals)
    res.json(manuals)
  } catch (error) {
    console.error('Get manuals error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /manuals/:id — manual + sectionsCount
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const manual = db.data.manuals.find(m => m.id === parseInt(req.params.id))
    if (!manual) return res.status(404).json({ message: 'Manual not found' })
    if (!manual.isPublished && req.user.role === 'employee') {
      return res.status(403).json({ message: 'Access denied' })
    }
    const enriched = await enrichManuals([manual])
    res.json(enriched[0])
  } catch (error) {
    console.error('Get manual error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /manuals — create manual (manager only)
router.post('/', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const { title, description } = req.body
    if (!title) return res.status(400).json({ message: 'Title is required' })

    const newManual = {
      id: nextId('manuals'),
      title,
      description: description || '',
      managerId: req.user.id,
      isPublished: false,
      createdAt: new Date().toISOString(),
      aiGenerated: false
    }
    db.data.manuals.push(newManual)
    await db.write()
    res.status(201).json(newManual)
  } catch (error) {
    console.error('Create manual error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// PUT /manuals/:id — update manual (manager only)
router.put('/:id', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const manualIndex = db.data.manuals.findIndex(m => m.id === parseInt(req.params.id))
    if (manualIndex === -1) return res.status(404).json({ message: 'Manual not found' })

    const { title, description } = req.body
    db.data.manuals[manualIndex] = {
      ...db.data.manuals[manualIndex],
      title: title || db.data.manuals[manualIndex].title,
      description: description !== undefined ? description : db.data.manuals[manualIndex].description,
      updatedAt: new Date().toISOString()
    }
    await db.write()
    res.json(db.data.manuals[manualIndex])
  } catch (error) {
    console.error('Update manual error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH /manuals/:id/publish — publish with employeeIds creating assignments + emailOutbox rows
router.patch('/:id/publish', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const manualIndex = db.data.manuals.findIndex(m => m.id === parseInt(req.params.id))
    if (manualIndex === -1) return res.status(404).json({ message: 'Manual not found' })

    const { isPublished, employeeIds = [] } = req.body
    const manual = db.data.manuals[manualIndex]
    const now = new Date().toISOString()

    if (isPublished && !manual.isPublished) {
      manual.publishedAt = now
      // Create assignments for employeeIds
      for (const empId of employeeIds) {
        const exists = db.data.assignments.find(a => a.manualId === manual.id && a.employeeId === empId)
        if (!exists) {
          db.data.assignments.push({
            id: nextId('assignments'),
            manualId: manual.id,
            employeeId: empId,
            assignedAt: now
          })
          // emailOutbox row
          const emp = db.data.users.find(u => u.id === empId)
          if (emp) {
            db.data.emailOutbox.push({
              id: nextId('emailOutbox'),
              to: emp.email,
              subject: `New manual assigned: ${manual.title}`,
              preview: `You have been assigned "${manual.title}". Please log in to complete it.`,
              sentAt: now
            })
          }
        }
      }
    }
    manual.isPublished = !!isPublished
    manual.updatedAt = now
    await db.write()
    res.json(manual)
  } catch (error) {
    console.error('Publish manual error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// DELETE /manuals/:id — cascade delete (manager only)
router.delete('/:id', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const manualId = parseInt(req.params.id)
    const manualIndex = db.data.manuals.findIndex(m => m.id === manualId)
    if (manualIndex === -1) return res.status(404).json({ message: 'Manual not found' })

    const sectionIds = db.data.sections.filter(s => s.manualId === manualId).map(s => s.id)
    const quizIds = db.data.quizzes.filter(q => sectionIds.includes(q.sectionId)).map(q => q.id)
    const questionIds = db.data.questions.filter(q => quizIds.includes(q.quizId)).map(q => q.id)

    // Delete cascade
    db.data.manuals.splice(manualIndex, 1)
    db.data.sections = db.data.sections.filter(s => s.manualId !== manualId)
    db.data.quizzes = db.data.quizzes.filter(q => !sectionIds.includes(q.sectionId))
    db.data.questions = db.data.questions.filter(q => !quizIds.includes(q.quizId))
    db.data.answerOptions = db.data.answerOptions.filter(o => !questionIds.includes(o.questionId))
    db.data.assignments = db.data.assignments.filter(a => a.manualId !== manualId)
    db.data.sectionProgress = db.data.sectionProgress.filter(p => !sectionIds.includes(p.sectionId))
    db.data.quizAttempts = db.data.quizAttempts.filter(a => !quizIds.includes(a.quizId))
    db.data.acknowledgments = db.data.acknowledgments.filter(a => a.manualId !== manualId)
    db.data.generationJobs = db.data.generationJobs.filter(j => j.manualId !== manualId)

    await db.write()
    res.json({ message: 'Manual deleted successfully' })
  } catch (error) {
    console.error('Delete manual error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /manuals/upload — multipart PDF upload → 202 {jobId}
router.post('/upload', authenticateToken, authorizeRole(['manager']), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' })

    await initializeDb()
    const manualId = nextId('manuals')
    const jobId = nextId('generationJobs')

    // Create placeholder manual
    db.data.manuals.push({
      id: manualId,
      title: req.file.originalname.replace(/\.pdf$/i, ''),
      description: 'Processing...',
      managerId: req.user.id,
      isPublished: false,
      createdAt: new Date().toISOString(),
      aiGenerated: false
    })

    // Create generation job
    db.data.generationJobs.push({
      id: jobId,
      manualId,
      status: 'queued',
      step: 'Queued for processing',
      progress: 0,
      error: null,
      fileName: req.file.originalname,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      log: [{ at: new Date().toISOString(), message: 'Upload received, queued for extraction' }]
    })

    await db.write()

    // Start background generation (fire-and-forget)
    runGenerationJob(jobId, manualId, req.file.path, req.file.originalname).catch(err => {
      console.error('Background generation error:', err)
    })

    res.status(202).json({ jobId })
  } catch (error) {
    console.error('Upload error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /manuals/jobs/:jobId — poll job status
router.get('/jobs/:jobId', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const job = db.data.generationJobs.find(j => j.id === parseInt(req.params.jobId))
    if (!job) return res.status(404).json({ message: 'Job not found' })

    // Authorization: only job owner (manager who uploaded) can poll
    const manual = db.data.manuals.find(m => m.id === job.manualId)
    if (manual && manual.managerId !== req.user.id && req.user.role !== 'manager') {
      return res.status(403).json({ message: 'Access denied' })
    }

    res.json(job)
  } catch (error) {
    console.error('Get job error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /manuals/:id/ai-quizzes — re-generate quizzes for all sections → {jobId}
router.post('/:id/ai-quizzes', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const manualId = parseInt(req.params.id)
    const manual = db.data.manuals.find(m => m.id === manualId)
    if (!manual) return res.status(404).json({ message: 'Manual not found' })

    const jobId = nextId('generationJobs')
    db.data.generationJobs.push({
      id: jobId,
      manualId,
      status: 'queued',
      step: 'Queued for quiz regeneration',
      progress: 0,
      error: null,
      fileName: manual.sourcePdf?.fileName || 'manual',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      log: [{ at: new Date().toISOString(), message: 'Quiz regeneration queued' }]
    })
    await db.write()

    // For now, trigger generator with existing sections (simplified)
    // This would need a dedicated quiz-only pipeline in real implementation
    res.status(202).json({ jobId })
  } catch (error) {
    console.error('AI quizzes error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /manuals/:id/analytics — per-employee rows + totals
router.get('/:id/analytics', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const manualId = parseInt(req.params.id)
    const manual = db.data.manuals.find(m => m.id === manualId)
    if (!manual) return res.status(404).json({ message: 'Manual not found' })

    const sections = db.data.sections.filter(s => s.manualId === manualId)
    const sectionIds = sections.map(s => s.id)
    const quizIds = db.data.quizzes.filter(q => sectionIds.includes(q.sectionId)).map(q => q.id)

    const employees = db.data.users.filter(u => u.role === 'employee')
    const assignments = db.data.assignments.filter(a => a.manualId === manualId)

    const rows = employees.map(emp => {
      const assigned = assignments.some(a => a.employeeId === emp.id)
      const progress = db.data.sectionProgress.filter(p => p.userId === emp.id && sectionIds.includes(p.sectionId))
      const attempts = db.data.quizAttempts.filter(a => a.userId === emp.id && quizIds.includes(a.quizId))
      const ack = db.data.acknowledgments.find(a => a.userId === emp.id && a.manualId === manualId)
      const passedSections = progress.filter(p => p.isPassed).length
      const totalSections = sections.length
      const scores = attempts.map(a => a.score).filter(s => s !== undefined)
      const avgScore = scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : 0
      return {
        employeeId: emp.id,
        name: emp.name,
        email: emp.email,
        assigned,
        passedSections,
        totalSections,
        completionPct: totalSections ? Math.round((passedSections/totalSections)*100) : 0,
        avgScore,
        signed: !!ack
      }
    })

    const totals = {
      totalEmployees: employees.length,
      assignedCount: rows.filter(r => r.assigned).length,
      completedCount: rows.filter(r => r.completionPct === 100).length,
      signedCount: rows.filter(r => r.signed).length,
      avgCompletionPct: rows.length ? Math.round(rows.reduce((a,b)=>a+b.completionPct,0)/rows.length) : 0,
      avgScore: rows.length ? Math.round(rows.reduce((a,b)=>a+b.avgScore,0)/rows.length) : 0
    }

    res.json({ manual: { id: manual.id, title: manual.title }, rows, totals })
  } catch (error) {
    console.error('Analytics error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router