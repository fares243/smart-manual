// PDF Extraction Service (SPEC §5)
// pdftotext -layout extraction via child_process, OCR fallback (pdftoppm + tesseract) when text < 200 chars.
// Cleans headers/footers/page numbers, returns {text, pages, words}.
import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'

export function cleanPdfText(rawText) {
  if (!rawText) return ''
  // Strip control characters PDF text layers embed (backspace, etc.)
  rawText = String(rawText).replace(/[\u0000-\u0008\u000b\u000e-\u001f]/g, '')
  const pages = rawText.split(/\f/)

  // Drop short lines that repeat across most pages (running headers, nav sidebars, footers)
  const counts = new Map()
  for (const page of pages) {
    const seen = new Set()
    for (const line of page.split(/\r?\n/)) {
      const t = line.trim()
      if (!t || t.length > 90) continue
      if (!seen.has(t)) {
        seen.add(t)
        counts.set(t, (counts.get(t) || 0) + 1)
      }
    }
  }
  const threshold = Math.max(3, Math.floor(pages.length * 0.45))
  const repeated = new Set(
    [...counts.entries()].filter(([, c]) => c >= threshold).map(([t]) => t)
  )

  const cleaned = []
  for (const page of pages) {
    for (const line of page.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (/^(page\s+\d+(\s+of\s+\d+)?|\d+)$/i.test(trimmed)) continue
      if (repeated.has(trimmed)) continue
      cleaned.push(line)
    }
    cleaned.push('')
  }

  let text = cleaned.join('\n')
  
  // Fix hyphenation across line breaks (e.g. "employ-\nees" -> "employees")
  text = text.replace(/([a-zA-Z])-[\r\n]+\s*([a-zA-Z])/g, '$1$2')
  
  // Normalize multiple spaces/newlines
  text = text.replace(/[ \t]+/g, ' ')
  text = text.replace(/\n\s*\n\s*\n+/g, '\n\n')
  
  return text.trim()
}

export async function extractPdf(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`PDF file not found: ${filePath}`)
  }

  let rawText = ''
  let pageCount = 1
  
  // Get page count using pdfinfo if available
  try {
    const infoOut = execSync(`pdfinfo "${filePath}"`, { encoding: 'utf8' })
    const match = infoOut.match(/Pages:\s+(\d+)/)
    if (match) pageCount = parseInt(match[1], 10)
  } catch {
    // ignore
  }

  // 1. Default reading order first (correct for 2-column PDFs); fall back to -layout
  try {
    rawText = execSync(`pdftotext "${filePath}" -`, { encoding: 'utf8', maxBuffer: 40 * 1024 * 1024 })
  } catch (err) {
    console.warn('pdftotext failed:', err.message)
  }

  let text = cleanPdfText(rawText)

  if (text.length < 200) {
    try {
      rawText = execSync(`pdftotext -layout "${filePath}" -`, { encoding: 'utf8', maxBuffer: 40 * 1024 * 1024 })
      text = cleanPdfText(rawText)
    } catch (err) {
      console.warn('pdftotext -layout failed:', err.message)
    }
  }

  // 2. If text < 200 chars, try OCR fallback (pdftoppm + tesseract)
  if (text.length < 200) {
    console.log('Text too short (<200 chars), running OCR fallback...')
    const tmpDir = path.join(path.dirname(filePath), `ocr_tmp_${Date.now()}`)
    fs.mkdirSync(tmpDir, { recursive: true })
    try {
      execSync(`pdftoppm -r 150 -png "${filePath}" "${path.join(tmpDir, 'page')}"`)
      const pngFiles = fs.readdirSync(tmpDir).filter(f => f.endsWith('.png')).sort()
      pageCount = pngFiles.length || pageCount
      let ocrTextChunks = []
      for (const png of pngFiles) {
        const imgPath = path.join(tmpDir, png)
        const outBase = path.join(tmpDir, 'out')
        execSync(`tesseract "${imgPath}" "${outBase}" --oem 1 --psm 3`)
        const txtPath = `${outBase}.txt`
        if (fs.existsSync(txtPath)) {
          ocrTextChunks.push(fs.readFileSync(txtPath, 'utf8'))
        }
      }
      const ocrRaw = ocrTextChunks.join('\n\n')
      const ocrClean = cleanPdfText(ocrRaw)
      if (ocrClean.length > text.length) {
        text = ocrClean
      }
    } catch (ocrErr) {
      console.warn('OCR fallback failed:', ocrErr.message)
    } finally {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true })
      } catch {}
    }
  }

  const words = text ? text.split(/\s+/).filter(Boolean).length : 0

  return {
    text,
    pages: pageCount,
    words
  }
}

export default { extractPdf, cleanPdfText }