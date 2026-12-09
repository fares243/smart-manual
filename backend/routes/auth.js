// Authentication routes
import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { authenticateToken, authorizeRole } from '../middleware/auth.js'
import { db, initializeDb } from '../config/db.js'

const router = express.Router()
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

// Initialize db on router load (in practice, this should be done at app startup)
let databaseInitialized = false
async function ensureDbInitialized() {
  if (!databaseInitialized) {
    await initializeDb()
    databaseInitialized = true
  }
}

// Login route
router.post('/login', async (req, res) => {
  try {
    await ensureDbInitialized()
    const { email, password } = req.body
    
    const user = db.data.users.find(u => u.email === email)
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' })
    }
    
    const validPassword = await bcrypt.compare(password, user.password)
    if (!validPassword) {
      return res.status(400).json({ message: 'Invalid credentials' })
    }
    
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
      expiresIn: '1h'
    })
    
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Current user (used by the frontend to restore a session)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    await ensureDbInitialized()
    const user = db.data.users.find(u => u.id === req.user.id)
    if (!user) {
      return res.status(401).json({ message: 'User no longer exists' })
    }
    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    })
  } catch (error) {
    console.error('Me error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Register route (for demo purposes)
router.post('/register', async (req, res) => {
  try {
    await ensureDbInitialized()
    const { email, password, name } = req.body

    if (!email || !password || !name) {
      return res.status(400).json({ message: 'Name, email and password are required' })
    }

    // Check if user already exists
    if (db.data.users.find(u => u.email === email)) {
      return res.status(400).json({ message: 'User already exists' })
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)
    
    // Create new user — self-registration is always an employee (RBAC)
    const newUser = {
      id: Math.max(0, ...db.data.users.map(u => u.id)) + 1,
      email,
      password: hashedPassword,
      name,
      role: 'employee',
      createdAt: new Date().toISOString()
    }
    
    db.data.users.push(newUser)
    await db.write()
    
    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role
      }
    })
  } catch (error) {
    console.error('Register error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router