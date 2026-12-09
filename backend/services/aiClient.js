import 'dotenv/config'
import { appendFileSync } from 'fs'

const URL = process.env.FREELLMAPI_URL || 'http://localhost:3001/v1'
const MODEL = process.env.FREELLMAPI_MODEL || 'auto'
const KEY = process.env.FREELLMAPI_KEY || ''
const TIMEOUT_MS = parseInt(process.env.FREELLMAPI_TIMEOUT_MS || '120000', 10)
const MAX_RETRIES = parseInt(process.env.FREELLMAPI_RETRIES || '3', 10)

let _callCount = 0
let _lastUsage = null

export function lastUsage() { return _lastUsage }
export function callCount() { return _callCount }

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

// Robust JSON extraction: strip ```json fences, find first { … last }
export function extractJson(text) {
  if (!text || typeof text !== 'string') return null
  // strip code fences
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fence ? fence[1] : text
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  const slice = candidate.slice(start, end + 1)
  try {
    return JSON.parse(slice)
  } catch {
    // try to repair common issues: trailing commas, unquoted keys
    let repaired = slice
      .replace(/,\s*([}\]])/g, '$1')           // trailing commas
      .replace(/(['"])?([a-zA-Z_][a-zA-Z0-9_]*)\2?\s*:/g, '"$2":') // quote keys
    try { return JSON.parse(repaired) } catch { return null }
  }
}

export async function chatCompletion({ messages, temperature = 0.2, maxTokens, jsonMode = true, signal } = {}) {
  if (!KEY) {
    throw new Error('FREELLMAPI_KEY is not set')
  }
  const body = {
    model: MODEL,
    messages,
    temperature,
    ...(maxTokens ? { max_tokens: maxTokens } : {}),
    ...(jsonMode ? { response_format: { type: 'json_object' } } : {})
  }

  let lastErr = null
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    const effectiveSignal = signal || controller.signal
    try {
      const res = await fetch(`${URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${KEY}`
        },
        body: JSON.stringify(body),
        signal: effectiveSignal
      })
      clearTimeout(timer)
      _callCount++

      if (res.status === 429 || (res.status >= 500 && res.status < 600)) {
        const backoff = [2000, 5000, 10000][attempt] || 10000
        const errText = await res.text().catch(() => '')
        lastErr = new Error(`FreeLLMAPI ${res.status}: ${errText.slice(0, 200)}`)
        if (attempt < MAX_RETRIES - 1) {
          await sleep(backoff)
          continue
        }
        throw lastErr
      }

      const data = await res.json().catch(() => null)
      if (!res.ok) {
        // If json_mode was rejected (4xx), retry without it
        if (jsonMode && res.status >= 400 && res.status < 500) {
          return chatCompletion({ messages, temperature, maxTokens, jsonMode: false, signal })
        }
        throw new Error(`FreeLLMAPI ${res.status}: ${JSON.stringify(data || {}).slice(0, 200)}`)
      }

      const usage = data?.usage
      if (usage) _lastUsage = usage
      const content = data?.choices?.[0]?.message?.content || ''
      return { content, raw: data, usage }
    } catch (err) {
      clearTimeout(timer)
      if (err?.name === 'AbortError') {
        lastErr = new Error('FreeLLMAPI timeout')
      } else {
        lastErr = err
      }
      if (attempt < MAX_RETRIES - 1) {
        await sleep([2000, 5000, 10000][attempt])
        continue
      }
      throw lastErr
    }
  }
  throw lastErr || new Error('FreeLLMAPI unknown error')
}

// Convenience: chat with JSON output parsing
export async function chatJson({ messages, temperature = 0.2, maxTokens, signal, attempts = 2 } = {}) {
  let lastParsed = null
  for (let i = 0; i < attempts; i++) {
    try {
      const { content, usage } = await chatCompletion({ messages, temperature, maxTokens, jsonMode: true, signal })
      const parsed = extractJson(content)
      if (parsed) return parsed
      lastParsed = parsed
    } catch (err) {
      if (i === attempts - 1) throw err
    }
  }
  return lastParsed
}

// Log usage to a simple file (append-only)
export function logUsage(label, usage, extra = '') {
  if (!usage) return
  try {
    const line = JSON.stringify({ at: new Date().toISOString(), label, prompt: usage.prompt_tokens, completion: usage.completion_tokens, total: usage.total_tokens, extra }) + '\n'
    appendFileSync('ai_usage.log', line)
  } catch { /* ignore */ }
}

export default { chatCompletion, chatJson, extractJson, logUsage, lastUsage, callCount }