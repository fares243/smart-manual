// Database initialization using lowdb
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import bcrypt from 'bcryptjs'

// Demo user password hash for "password123" (precomputed, same as before)
const DEMO_PASSWORD_HASH = '$2a$10$n5EwgPMjPzpjzIoPb7mCG.rP/mG1eZ/iuMSvVGae4eoTsducd85rq'

// Define our data structure based on SPEC §3
const defaultData = {
  users: [
    { id: 1, email: 'manager@company.com', password: DEMO_PASSWORD_HASH, name: 'Manager User', role: 'manager', createdAt: '2026-10-01T00:00:00.000Z' },
    { id: 2, email: 'employee@company.com', password: DEMO_PASSWORD_HASH, name: 'Employee User', role: 'employee', createdAt: '2026-10-01T00:00:00.000Z' }
  ],
  manuals: [],
  sections: [],
  quizzes: [],
  questions: [],
  answerOptions: [],
  assignments: [],
  sectionProgress: [],
  quizAttempts: [],
  acknowledgments: [],
  generationJobs: [],
  notifications: [],
  emailOutbox: []
}

const adapter = new JSONFile('db.json')
const db = new Low(adapter, defaultData)

// Collections that exist in the SPEC §3 data model
export const COLLECTIONS = [
  'users', 'manuals', 'sections', 'quizzes', 'questions', 'answerOptions',
  'assignments', 'sectionProgress', 'quizAttempts', 'acknowledgments',
  'generationJobs', 'notifications', 'emailOutbox'
]

// nextId(collection) — Math.max(0, ...ids) + 1, never length+1
export function nextId(collection) {
  const arr = db.data?.[collection]
  if (!arr || arr.length === 0) return 1
  const max = arr.reduce((m, r) => (r && typeof r.id === 'number' && r.id > m ? r.id : m), 0)
  return max + 1
}

// Non-destructive migration: ensure every collection exists, preserve existing data
export async function initializeDb() {
  await db.read()
  if (!db.data) {
    db.data = { ...defaultData }
  } else {
    // Ensure all collections exist (non-destructive)
    for (const col of COLLECTIONS) {
      if (!Array.isArray(db.data[col])) {
        db.data[col] = []
      }
    }
    // Ensure demo users exist (preserve existing users)
    const emails = new Set((db.data.users || []).map(u => u.email))
    for (const u of defaultData.users) {
      if (!emails.has(u.email)) {
        db.data.users.push(u)
      }
    }
  }
  await db.write()
  return db
}

export { db }
export default db