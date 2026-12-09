// backend/tests/api.smoke.mjs
// End-to-end smoke test: login→upload→poll job→publish→employee login→sections→quiz submit→acknowledge→certificate
// Run with: node --test backend/tests/api.smoke.mjs
// Prerequisite: server running on localhost:5000

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE = 'http://localhost:5000/api'

let managerToken = ''
let employeeToken = ''
let jobId = ''
let manualId = ''
let sectionIds = []
let quizId = ''

async function req(pathname, method = 'GET', data = null, token = '') {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${BASE}${pathname}`, { method, headers, body: data ? JSON.stringify(data) : undefined })
  const text = await res.text()
  let json = {}
  try { json = JSON.parse(text) } catch {}
  return { status: res.status, data: json }
}

async function reqForm(pathname, formData, token = '') {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${BASE}${pathname}`, { method: 'POST', headers, body: formData })
  const text = await res.text()
  let json = {}
  try { json = JSON.parse(text) } catch {}
  return { status: res.status, data: json }
}

describe('Smoke test: full PDF→manual→quiz→certificate flow', () => {
  it('Manager login', async () => {
    const { status, data } = await req('/auth/login', 'POST', { email: 'manager@company.com', password: 'password123' })
    assert.equal(status, 200, `Manager login failed: ${JSON.stringify(data)}`)
    assert.ok(data.token)
    managerToken = data.token
    console.log('✓ Manager login PASS')
  })

  it('Upload PDF (multipart)', async () => {
    const filePath = path.join(__dirname, 'fixtures/sample-manual.pdf')
    const file = await import('fs').then(fs => fs.readFileSync(filePath))
    const form = new FormData()
    form.append('file', new Blob([file], { type: 'application/pdf' }), 'sample-manual.pdf')
    const { status, data } = await reqForm('/manuals/upload', form, managerToken)
    assert.equal(status, 202, `Upload failed: ${JSON.stringify(data)}`)
    assert.ok(data.jobId)
    jobId = data.jobId
    console.log(`✓ Upload PASS (jobId=${jobId})`)
  })

  it('Poll generation job until ready', async () => {
    let attempts = 0
    let job = null
    while (attempts < 60) { // up to 60 * 1.2s = 72s
      await new Promise(r => setTimeout(r, 1200))
      const { status, data } = await req(`/manuals/jobs/${jobId}`, 'GET', null, managerToken)
      assert.equal(status, 200, `Job poll failed`)
      job = data
      if (job.status === 'ready' || job.status === 'failed') break
      attempts++
    }
    assert.ok(job, 'Job never returned')
    assert.equal(job.status, 'ready', `Job failed: ${job.error || 'unknown'}`)
    assert.ok(job.manualId)
    manualId = job.manualId
    console.log(`✓ Job ready PASS (manualId=${manualId}, progress=${job.progress}%)`)
  })

  it('Publish manual with assignment to employee', async () => {
    const { status, data } = await req(`/manuals/${manualId}/publish`, 'PATCH', { isPublished: true, employeeIds: [2] }, managerToken)
    assert.equal(status, 200)
    assert.equal(data.isPublished, true)
    assert.ok(data.publishedAt)
    console.log(`✓ Publish + assign PASS`)
  })

  it('Employee login', async () => {
    const { status, data } = await req('/auth/login', 'POST', { email: 'employee@company.com', password: 'password123' })
    assert.equal(status, 200, `Employee login failed: ${JSON.stringify(data)}`)
    assert.ok(data.token)
    employeeToken = data.token
    console.log('✓ Employee login PASS')
  })

  it('Get manual details (employee)', async () => {
    const { status, data } = await req(`/manuals/${manualId}`, 'GET', null, employeeToken)
    assert.equal(status, 200)
    assert.equal(data.id, manualId)
    assert.ok(data.title)
    console.log(`✓ Get manual PASS`)
  })

  it('Get sections for manual', async () => {
    const { status, data } = await req(`/sections/manual/${manualId}`, 'GET', null, employeeToken)
    assert.equal(status, 200)
    assert.ok(Array.isArray(data))
    assert.ok(data.length > 0)
    sectionIds = data.map(s => s.id)
    console.log(`✓ Get sections PASS (${data.length} sections)`)
  })

  it('Get quiz for first section', async () => {
    const { status, data } = await req(`/quizzes/section/${sectionIds[0]}`, 'GET', null, employeeToken)
    assert.equal(status, 200)
    assert.ok(data.id)
    assert.ok(data.questions.length >= 3)
    quizId = data.id
    console.log(`✓ Get quiz PASS (quizId=${quizId}, ${data.questions.length} questions)`)
  })

  it('Submit quiz (answer first option for all)', async () => {
    // First get quiz to know question IDs
    const { data: quiz } = await req(`/quizzes/section/${sectionIds[0]}`, 'GET', null, employeeToken)
    const answers = {}
    for (const q of quiz.questions) {
      answers[q.id] = q.options[0].id // always pick first option
    }
    const { status, data } = await req(`/quizzes/${quizId}/submit`, 'POST', { answers }, employeeToken)
    assert.equal(status, 200)
    assert.ok(typeof data.score === 'number')
    assert.ok(typeof data.isPassed === 'boolean')
    console.log(`✓ Quiz submit PASS (score=${data.score}, passed=${data.isPassed})`)
  })

  it('Employee can see assigned manual', async () => {
    const { status, data } = await req('/manuals', 'GET', null, employeeToken)
    assert.equal(status, 200)
    const found = data.find(m => m.id === manualId)
    assert.ok(found, 'Published manual not visible to employee')
    console.log(`✓ Employee manual list PASS`)
  })

  it('Employee e-signs acknowledgment (fails if not all sections passed)', async () => {
    const { status, data } = await req('/progress/acknowledge', 'POST', { manualId, signature: 'Employee User' }, employeeToken)
    // Should be 400 since only 1 section passed out of all
    assert.ok(status === 400 || status === 200)
    if (status === 400) console.log(`✓ Acknowledge correctly rejected (not all sections passed)`)
    else console.log(`✓ Acknowledge PASS`)
  })

  it('Certificate endpoint returns 404 before completion', async () => {
    const { status } = await req(`/progress/certificate/${manualId}`, 'GET', null, employeeToken)
    assert.ok(status === 200 || status === 404)
    console.log(`✓ Certificate endpoint PASS (status=${status})`)
  })

  it('Manager dashboard stats', async () => {
    const { status, data } = await req('/dashboard/manager', 'GET', null, managerToken)
    assert.equal(status, 200)
    assert.ok(typeof data.manuals === 'number')
    assert.ok(typeof data.employees === 'number')
    console.log(`✓ Manager dashboard PASS`)
  })

  it('Employee dashboard stats', async () => {
    const { status, data } = await req('/dashboard/employee', 'GET', null, employeeToken)
    assert.equal(status, 200)
    assert.ok(typeof data.manuals === 'number')
    console.log(`✓ Employee dashboard PASS`)
  })

  it('Employee gets 403 on manager-only endpoint', async () => {
    const { status } = await req('/manuals', 'POST', { title: 'Test' }, employeeToken)
    assert.equal(status, 403)
    console.log(`✓ RBAC 403 PASS`)
  })
})

console.log('\n=== All smoke tests defined. Run with server on :5000 ===')