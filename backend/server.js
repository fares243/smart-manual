import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/auth.js'
import manualRoutes from './routes/manuals.js'
import sectionRoutes from './routes/sections.js'
import quizRoutes from './routes/quizzes.js'
import progressRoutes from './routes/progress.js'
import employeeRoutes from './routes/employees.js'
import assignmentRoutes from './routes/assignments.js'
import dashboardRoutes from './routes/dashboard.js'
import aiRoutes from './routes/ai.js'
import { initializeDb } from './config/db.js'

dotenv.config()

// Initialize database
await initializeDb()

const app = express()
app.use(cors())
app.use(express.json())

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/manuals', manualRoutes)
app.use('/api/sections', sectionRoutes)
app.use('/api/quizzes', quizRoutes)
app.use('/api/progress', progressRoutes)
app.use('/api/employees', employeeRoutes)
app.use('/api/assignments', assignmentRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/ai', aiRoutes)

// Basic route to test server
app.get('/', (req, res) => {
  res.send('Smart Manual Backend is running!')
})

const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})