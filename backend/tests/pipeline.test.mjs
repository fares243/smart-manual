// backend/tests/pipeline.test.mjs
// Pure pipeline helper tests — no network
import { describe, it, before } from 'node:test'
import assert from 'node:assert/strict'
import path from 'path'
import { fileURLToPath } from 'url'
import { extractPdf, cleanPdfText } from '../services/pdf.js'
import { chunkText, heuristicStructure, validateAndFixQuiz } from '../services/generator.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

describe('PDF text cleaning', () => {
  it('strips page number patterns', () => {
    const raw = 'Some content\n\nPage 1 of 5\nMore content\n\n2\nFinal page'
    const cleaned = cleanPdfText(raw)
    assert.ok(!cleaned.includes('Page 1 of 5'))
    assert.ok(!cleaned.includes('\n2\n'))
    assert.ok(cleaned.includes('Some content'))
    assert.ok(cleaned.includes('More content'))
  })

  it('fixes hyphenation across line breaks', () => {
    const raw = 'employ-\nees must com-\nply with rules.'
    const cleaned = cleanPdfText(raw)
    assert.ok(cleaned.includes('employees'))
    assert.ok(cleaned.includes('comply'))
  })

  it('normalizes multiple spaces and newlines', () => {
    const raw = 'Word1    Word2\n\n\n\nWord3'
    const cleaned = cleanPdfText(raw)
    assert.equal(cleaned, 'Word1 Word2\n\nWord3')
  })
})

describe('PDF extraction', () => {
  let pdfText
  before(async () => {
    const pdfPath = path.join(__dirname, 'fixtures/sample-manual.pdf')
    const res = await extractPdf(pdfPath)
    pdfText = res.text
  })

  it('extracts text from sample PDF', () => {
    assert.ok(pdfText.length > 100)
    assert.ok(pdfText.includes('Employee Onboarding Manual'))
    assert.ok(pdfText.includes('Workplace Health'))
  })

  it('returns pages and word count', async () => {
    const pdfPath = path.join(__dirname, 'fixtures/sample-manual.pdf')
    const res = await extractPdf(pdfPath)
    assert.equal(res.pages, 3)
    assert.ok(res.words > 30)
  })
})

describe('Text chunking', () => {
  it('returns single chunk for short text', () => {
    const chunks = chunkText('Short text.')
    assert.deepEqual(chunks, ['Short text.'])
  })

  it('chunks long text ~10k with 600 overlap', () => {
    const long = 'A'.repeat(25000)
    const chunks = chunkText(long, 10000, 600)
    assert.equal(chunks.length, 3) // 25000 / (10000-600) ≈ 2.6 -> 3 chunks
    assert.ok(chunks[0].length <= 10000)
    assert.ok(chunks[1].length <= 10000)
    // Overlap check
    const overlap = chunks[0].slice(-600)
    assert.ok(chunks[1].startsWith(overlap.slice(-600)))
  })

  it('respects paragraph boundaries when possible', () => {
    const text = 'Para 1.\n\nPara 2.\n\nPara 3.\n\nPara 4.\n\nPara 5.'
    const chunks = chunkText(text, 20, 5)
    // Should try to break at \n\n
    assert.ok(chunks.length > 1)
  })
})

describe('Heuristic fallback structuring', () => {
  it('produces sections from plain text without LLM', () => {
    const long = 'This paragraph explains the policy in enough detail that it reads like real handbook content, covering expectations, reporting lines and the consequences of non-compliance for every employee.'
    const text = `INTRODUCTION\n\n${long}\n\nSAFETY\n\n${long}\n\nCOMPLIANCE\n\n${long}`
    const sections = heuristicStructure(text, 'Manual')
    assert.ok(sections.length >= 2)
    assert.ok(sections.length <= 12)
    assert.ok(sections[0].title)
    assert.ok(sections[0].content)
    assert.ok(Array.isArray(sections[0].keyPoints))
    assert.ok(typeof sections[0].estimatedMinutes === 'number')
  })

  it('caps very large documents at a sane number of sections', () => {
    const block = 'This section body is long enough to count as real handbook content and not be mistaken for a heading by the detector.'
    const manyHeadings = Array(60).fill(`SECTION TITLE\n\n${block}`).join('\n\n')
    const sections = heuristicStructure(manyHeadings, 'Manual')
    assert.ok(sections.length <= 40, `expected <= 40 sections, got ${sections.length}`)
  })
})

describe('Quiz validation & fix', () => {
  it('validates correct quiz format', () => {
    const quiz = {
      questions: [
        { questionText: 'Q1?', explanation: 'Expl', options: [{optionText:'A',isCorrect:true},{optionText:'B',isCorrect:false},{optionText:'C',isCorrect:false},{optionText:'D',isCorrect:false}] },
        { questionText: 'Q2?', explanation: 'Expl', options: [{optionText:'A',isCorrect:true},{optionText:'B',isCorrect:false},{optionText:'C',isCorrect:false},{optionText:'D',isCorrect:false}] },
        { questionText: 'Q3?', explanation: 'Expl', options: [{optionText:'A',isCorrect:true},{optionText:'B',isCorrect:false},{optionText:'C',isCorrect:false},{optionText:'D',isCorrect:false}] }
      ]
    }
    const fixed = validateAndFixQuiz(quiz)
    assert.ok(fixed)
    assert.equal(fixed.questions.length, 3)
    assert.ok(fixed.questions.every(q => q.options.length === 4))
    assert.ok(fixed.questions.every(q => q.options.filter(o => o.isCorrect).length === 1))
  })

  it('fixes multiple correct options by keeping first', () => {
    const quiz = {
      questions: [
        { questionText: 'Q1?', explanation: 'Expl', options: [{optionText:'A',isCorrect:true},{optionText:'B',isCorrect:true},{optionText:'C',isCorrect:false},{optionText:'D',isCorrect:false}] },
        { questionText: 'Q2?', explanation: 'Expl', options: [{optionText:'A',isCorrect:false},{optionText:'B',isCorrect:false},{optionText:'C',isCorrect:false},{optionText:'D',isCorrect:false}] },
        { questionText: 'Q3?', explanation: 'Expl', options: [{optionText:'A',isCorrect:true},{optionText:'B',isCorrect:false},{optionText:'C',isCorrect:false},{optionText:'D',isCorrect:false}] }
      ]
    }
    const fixed = validateAndFixQuiz(quiz)
    assert.ok(fixed)
    // First question: only first should be correct
    assert.equal(fixed.questions[0].options[0].isCorrect, true)
    assert.equal(fixed.questions[0].options[1].isCorrect, false)
    // Second question: fixed to first correct
    assert.equal(fixed.questions[1].options[0].isCorrect, true)
  })

  it('rejects quiz with <3 valid questions', () => {
    const quiz = { questions: [
      { questionText: 'Q1?', options: [{optionText:'A',isCorrect:true},{optionText:'B',isCorrect:false}] }
    ]}
    const fixed = validateAndFixQuiz(quiz)
    assert.equal(fixed, null)
  })

  it('limits to 5 questions max', () => {
    const quiz = { questions: Array(7).fill({ questionText: 'Q?', explanation: 'e', options: [{optionText:'A',isCorrect:true},{optionText:'B',isCorrect:false},{optionText:'C',isCorrect:false},{optionText:'D',isCorrect:false}] }) }
    const fixed = validateAndFixQuiz(quiz)
    assert.equal(fixed.questions.length, 5)
  })
})