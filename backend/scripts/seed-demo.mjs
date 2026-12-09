import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const BASE_URL = 'http://localhost:5000/api'
const PDF_PATH = '/tmp/handbook/handbook.pdf'
const BACKUP_PATH = path.join(__dirname, '..', 'db.backup.json')
const DB_PATH = path.join(__dirname, '..', 'db.json')

const DEMO_PASSWORD_HASH = '$2a$10$n5EwgPMjPzpjzIoPb7mCG.rP/mG1eZ/iuMSvVGae4eoTsducd85rq'

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

async function httpRequest(url, options = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 120000)
  try {
    const res = await fetch(url, { ...options, signal: controller.signal })
    clearTimeout(timeout)
    return { res, body: await res.text() }
  } catch (e) {
    clearTimeout(timeout)
    throw e
  }
}

function buildMultipartFormData(filePath, fieldName, fileName) {
  const fileBuffer = fs.readFileSync(filePath)
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2)
  
  const parts = []
  
  // file field
  parts.push(Buffer.from(`--${boundary}\r\n`))
  parts.push(Buffer.from(`Content-Disposition: form-data; name="${fieldName}"; filename="${fileName}"\r\n`))
  parts.push(Buffer.from(`Content-Type: application/pdf\r\n\r\n`))
  parts.push(fileBuffer)
  parts.push(Buffer.from(`\r\n`))
  parts.push(Buffer.from(`--${boundary}--\r\n`))
  
  const body = Buffer.concat(parts)
  return { body, contentType: `multipart/form-data; boundary=${boundary}` }
}

async function main() {
  console.log('=== Starting Smart Manual DB Reset & AI Pipeline Import ===')

  if (!fs.existsSync(PDF_PATH)) {
    console.error(`Error: PDF not found at ${PDF_PATH}`)
    process.exit(1)
  }

  // 1. Backup existing db.json
  if (fs.existsSync(DB_PATH)) {
    fs.copyFileSync(DB_PATH, BACKUP_PATH)
    console.log(`Backed up existing db.json to ${BACKUP_PATH}`)
  }

  // 2. Write clean db.json with users
  const cleanData = {
    users: [
      { id: 1, email: 'manager@company.com', password: DEMO_PASSWORD_HASH, name: 'Manager User', role: 'manager', createdAt: '2026-10-01T00:00:00.000Z' },
      { id: 2, email: 'employee@company.com', password: DEMO_PASSWORD_HASH, name: 'Employee User', role: 'employee', createdAt: '2026-10-01T00:00:00.000Z' },
      { id: 3, email: 'malak@company.com', password: DEMO_PASSWORD_HASH, name: 'Malak', role: 'employee', createdAt: '2026-10-01T00:00:00.000Z' },
      { id: 4, email: 'sara@company.com', password: DEMO_PASSWORD_HASH, name: 'Sara', role: 'employee', createdAt: '2026-10-01T00:00:00.000Z' }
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

  fs.writeFileSync(DB_PATH, JSON.stringify(cleanData, null, 2))
  console.log('Cleaned backend/db.json with demo users (manager, employee, malak, sara).')

  // 3. Login as manager
  console.log('Logging in as manager@company.com...')
  const { res: loginRes, body: loginBody } = await httpRequest(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'manager@company.com', password: 'password123' })
  })
  if (!loginRes.ok) {
    throw new Error(`Login failed: ${loginRes.status} ${loginBody}`)
  }
  const loginData = JSON.parse(loginBody)
  const token = loginData.token
  console.log('Manager login successful. Token acquired.')

  // 4. Upload PDF
  console.log(`Uploading PDF from ${PDF_PATH}...`)
  const { body: uploadBody, contentType } = buildMultipartFormData(PDF_PATH, 'file', 'handbook.pdf')
  
  const { res: uploadRes, body: uploadRespBody } = await httpRequest(`${BASE_URL}/manuals/upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': contentType,
      'Content-Length': String(uploadBody.length)
    },
    body: uploadBody
  })

  if (!uploadRes.ok) {
    throw new Error(`Upload failed: ${uploadRes.status} ${uploadRespBody}`)
  }
  const uploadData = JSON.parse(uploadRespBody)
  const jobId = uploadData.jobId
  console.log(`Upload accepted. Generation Job ID: ${jobId}. Polling for completion...`)

  // 5. Poll job status
  let job = null
  const startTime = Date.now()
  const maxWaitMs = 10 * 60 * 1000 // 10 mins

  while (Date.now() - startTime < maxWaitMs) {
    await sleep(2000)
    const { res: jobRes, body: jobBody } = await httpRequest(`${BASE_URL}/manuals/jobs/${jobId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    if (!jobRes.ok) continue
    job = JSON.parse(jobBody)
    console.log(`[Job ${jobId}] Status: ${job.status} | Progress: ${job.progress}% | Step: ${job.step} — ${job.message || ''}`)

    if (job.status === 'ready' || job.status === 'failed') break
  }

  if (!job || job.status !== 'ready') {
    throw new Error(`Job did not complete successfully. Final status: ${job?.status}, Error: ${job?.error}`)
  }

  const manualId = job.manualId
  console.log(`Pipeline completed successfully! Manual ID: ${manualId}`)

  // 6. Publish and assign to employees (Employee User ID 2, Malak ID 3, Sara ID 4)
  console.log('Publishing manual and assigning to demo employees (2, 3, 4)...')
  const { res: publishRes, body: publishBody } = await httpRequest(`${BASE_URL}/manuals/${manualId}/publish`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ isPublished: true, employeeIds: [2, 3, 4] })
  })

  if (!publishRes.ok) {
    throw new Error(`Publish failed: ${publishRes.status} ${publishBody}`)
  }
  const publishedManual = JSON.parse(publishBody)
  console.log('Manual published and assigned successfully:', publishedManual.title)

  // 7. Verify via API
  console.log('\n=== VERIFICATION REPORT ===')

  const { res: manRes, body: manBody } = await httpRequest(`${BASE_URL}/manuals/${manualId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const manualDetails = JSON.parse(manBody)
  console.log('Manual Details:', JSON.stringify(manualDetails, null, 2))

  const { res: secRes, body: secBody } = await httpRequest(`${BASE_URL}/sections/manual/${manualId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const sections = JSON.parse(secBody)
  console.log(`Sections count: ${sections.length} (Required >= 6)`)

  let aiQuizCount = 0
  let fallbackQuizCount = 0
  let allQuizzesValid = true

  for (const sec of sections) {
    const { res: qRes, body: qBody } = await httpRequest(`${BASE_URL}/quizzes/section/${sec.id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    const quizData = JSON.parse(qBody)
    const questions = quizData.questions || []
    const quiz = quizData.quiz || {}
    const generatedBy = quiz.generatedBy || 'unknown'
    
    if (generatedBy === 'ai') aiQuizCount++
    else fallbackQuizCount++
    
    console.log(`- Section ${sec.sectionNumber}: "${sec.title}" | Quiz: ${questions.length} questions (generatedBy: ${generatedBy})`)
    
    for (const q of questions) {
      const opts = q.options || []
      const correctOpts = opts.filter(o => o.isCorrect)
      if (opts.length < 3 || opts.length > 5 || correctOpts.length !== 1) {
        console.error(`  FAIL: Question "${q.questionText}" has ${opts.length} options and ${correctOpts.length} correct options!`)
        allQuizzesValid = false
      }
    }
  }

  const { res: analyticsRes, body: analyticsBody } = await httpRequest(`${BASE_URL}/manuals/${manualId}/analytics`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  const analytics = JSON.parse(analyticsBody)
  console.log('Analytics Assignments / Totals:', JSON.stringify(analytics.totals, null, 2))

  console.log(`\nAI-generated quizzes: ${aiQuizCount}`)
  console.log(`Fallback (template) quizzes: ${fallbackQuizCount}`)
  console.log(`All quizzes valid (3-5 questions, exactly 1 correct option): ${allQuizzesValid}`)

  // Verify employee can see assignments
  const { res: empLoginRes, body: empLoginBody } = await httpRequest(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'employee@company.com', password: 'password123' })
  })
  if (empLoginRes.ok) {
    const empLogin = JSON.parse(empLoginBody)
    const { res: myAssignRes, body: myAssignBody } = await httpRequest(`${BASE_URL}/assignments/my`, {
      headers: { 'Authorization': `Bearer ${empLogin.token}` }
    })
    if (myAssignRes.ok) {
      const myAssigns = JSON.parse(myAssignBody)
      console.log(`Employee@company.com assigned manuals: ${myAssigns.length}`)
      for (const m of myAssigns) console.log(`  - ${m.title} (${m.totalSections} sections, ${m.passedSections} passed)`)
    }
  }
}

main().catch(err => {
  console.error('Seed demo script failed:', err)
  process.exit(1)
})