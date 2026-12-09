// Section management routes (extended per SPEC §4)
import express from 'express'
import { authenticateToken, authorizeRole } from '../middleware/auth.js'
import { db, initializeDb, nextId } from '../config/db.js'

const router = express.Router()

// GET /sections/manual/:manualId — sorted by sectionNumber
router.get('/manual/:manualId', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const manualId = parseInt(req.params.manualId)
    const manual = db.data.manuals.find(m => m.id === manualId)
    if (!manual) return res.status(404).json({ message: 'Manual not found' })
    if (!manual.isPublished && req.user.role === 'employee') {
      return res.status(403).json({ message: 'Access denied' })
    }
    const sections = db.data.sections.filter(s => s.manualId === manualId)
    res.json(sections.sort((a, b) => a.sectionNumber - b.sectionNumber))
  } catch (error) {
    console.error('Get sections error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /sections/search?manualId=&q= — search sections
router.get('/search', authenticateToken, async (req, res) => {
  try {
    await initializeDb()
    const { manualId, q } = req.query
    if (!manualId || !q) return res.status(400).json({ message: 'manualId and q required' })
    
    const manual = db.data.manuals.find(m => m.id === parseInt(manualId))
    if (!manual) return res.status(404).json({ message: 'Manual not found' })
    if (!manual.isPublished && req.user.role === 'employee') {
      return res.status(403).json({ message: 'Access denied' })
    }

    const sections = db.data.sections.filter(s => s.manualId === parseInt(manualId))
    const query = q.toLowerCase()
    const results = sections
      .filter(s => 
        s.title.toLowerCase().includes(query) ||
        s.content.toLowerCase().includes(query) ||
        (s.keyPoints || []).some(kp => kp.toLowerCase().includes(query))
      )
      .map(s => ({
        sectionId: s.id,
        title: s.title,
        snippet: s.content.slice(0, 200),
        sectionNumber: s.sectionNumber
      }))
    res.json(results)
  } catch (error) {
    console.error('Search sections error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /sections — create section (manager only)
router.post('/', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const { manualId, title, content, sectionNumber, imageUrl, keyPoints, videoUrl } = req.body
    const manual = db.data.manuals.find(m => m.id === parseInt(manualId))
    if (!manual) return res.status(404).json({ message: 'Manual not found' })

    // Validate videoUrl: must be http/https, max 500 chars; otherwise null
    let validatedVideoUrl = null
    if (videoUrl && typeof videoUrl === 'string' && videoUrl.length <= 500) {
      const trimmed = videoUrl.trim()
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        validatedVideoUrl = trimmed
      }
    }

    const newSection = {
      id: nextId('sections'),
      manualId: parseInt(manualId),
      title,
      content: content || '',
      sectionNumber: parseInt(sectionNumber) || (db.data.sections.filter(s => s.manualId === parseInt(manualId)).length + 1),
      imageUrl: imageUrl || null,
      videoUrl: validatedVideoUrl,
      keyPoints: Array.isArray(keyPoints) ? keyPoints : [],
      estimatedMinutes: 3
    }
    db.data.sections.push(newSection)
    await db.write()
    res.status(201).json(newSection)
  } catch (error) {
    console.error('Create section error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// PUT /sections/:id — update section (manager only)
router.put('/:id', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const sectionIndex = db.data.sections.findIndex(s => s.id === parseInt(req.params.id))
    if (sectionIndex === -1) return res.status(404).json({ message: 'Section not found' })

    const { title, content, sectionNumber, imageUrl, keyPoints, estimatedMinutes, videoUrl } = req.body

    // Validate videoUrl: must be http/https, max 500 chars; otherwise null
    let validatedVideoUrl = null
    if (videoUrl && typeof videoUrl === 'string' && videoUrl.length <= 500) {
      const trimmed = videoUrl.trim()
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        validatedVideoUrl = trimmed
      }
    }

    db.data.sections[sectionIndex] = {
      ...db.data.sections[sectionIndex],
      title: title || db.data.sections[sectionIndex].title,
      content: content !== undefined ? content : db.data.sections[sectionIndex].content,
      sectionNumber: sectionNumber !== undefined ? parseInt(sectionNumber) : db.data.sections[sectionIndex].sectionNumber,
      imageUrl: imageUrl !== undefined ? imageUrl : db.data.sections[sectionIndex].imageUrl,
      videoUrl: validatedVideoUrl,
      keyPoints: Array.isArray(keyPoints) ? keyPoints : db.data.sections[sectionIndex].keyPoints,
      estimatedMinutes: estimatedMinutes !== undefined ? parseInt(estimatedMinutes) : db.data.sections[sectionIndex].estimatedMinutes,
      updatedAt: new Date().toISOString()
    }
    await db.write()
    res.json(db.data.sections[sectionIndex])
  } catch (error) {
    console.error('Update section error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// DELETE /sections/:id — delete section and its quiz (manager only)
router.delete('/:id', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const sectionId = parseInt(req.params.id)
    const sectionIndex = db.data.sections.findIndex(s => s.id === sectionId)
    if (sectionIndex === -1) return res.status(404).json({ message: 'Section not found' })

    const quiz = db.data.quizzes.find(q => q.sectionId === sectionId)
    if (quiz) {
      const questionIds = db.data.questions.filter(q => q.quizId === quiz.id).map(q => q.id)
      db.data.questions = db.data.questions.filter(q => q.quizId !== quiz.id)
      db.data.answerOptions = db.data.answerOptions.filter(o => !questionIds.includes(o.questionId))
      db.data.quizzes = db.data.quizzes.filter(q => q.id !== quiz.id)
    }

    db.data.sections.splice(sectionIndex, 1)
    await db.write()
    res.json({ message: 'Section deleted successfully' })
  } catch (error) {
    console.error('Delete section error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH /sections/reorder — reorder sections (manager only)
router.patch('/reorder', authenticateToken, authorizeRole(['manager']), async (req, res) => {
  try {
    await initializeDb()
    const { manualId, order } = req.body // order: array of sectionIds in new order
    if (!manualId || !Array.isArray(order)) {
      return res.status(400).json({ message: 'manualId and order[] required' })
    }

    // Update sectionNumber for each section in order
    for (let i = 0; i < order.length; i++) {
      const section = db.data.sections.find(s => s.id === order[i] && s.manualId === parseInt(manualId))
      if (section) {
        section.sectionNumber = i + 1
        section.updatedAt = new Date().toISOString()
      }
    }
    await db.write()
    res.json({ message: 'Sections reordered' })
  } catch (error) {
    console.error('Reorder sections error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router