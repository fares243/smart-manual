// Turn a manual section into a short, fast-paced card deck for Focus Mode.
// Deterministic and instant — no model calls, works offline.
import { matchVideo } from '@/data/videos'

function stripMarkdown(input) {
  return String(input || '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*•]\s+/gm, '')
    .replace(/\|/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim()
}

function toWords(text) { return text.split(/\s+/).filter(Boolean) }

function clip(text, maxWords) {
  const w = toWords(text)
  return w.length <= maxWords ? text.trim() : w.slice(0, maxWords).join(' ') + '…'
}

function sentencesOf(text) {
  return text
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length >= 55 && s.length <= 320)
}

export function buildFocusCards(section, { maxIdeas = 5, quiz = null } = {}) {
  const text = stripMarkdown(section.content)
  const blocks = text.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean)
  const bulletBlocks = blocks.filter(b => /^[-•]/.test(b) || b.includes('\n- '))
  const plainBlocks = blocks.filter(b => !bulletBlocks.includes(b))

  const bullets = bulletBlocks
    .flatMap(b => b.split(/\n/))
    .map(b => b.replace(/^[-•]\s*/, '').trim())
    .filter(b => b.length > 12)

  const allSentences = plainBlocks.flatMap(sentencesOf)
  const cards = []
  const hookBody = clip(allSentences[0] || plainBlocks[0] || 'A fast pass over the key points in this section.', 34)

  // 1. Hook
  cards.push({
    type: 'hook',
    eyebrow: 'Why this matters',
    title: section.title,
    body: hookBody,
    minutes: section.estimatedMinutes || 2
  })

  // 2. Short version (bullets)
  if (bullets.length >= 2) {
    cards.push({
      type: 'list',
      eyebrow: 'The short version',
      title: 'What you actually need to know',
      items: bullets.slice(0, 4).map(b => clip(b, 18))
    })
  }

  // 3. Ideas — one sentence per card
  const ideas = []
  for (const s of allSentences) {
    const candidate = clip(s, 42)
    if (candidate.slice(0, 40) === hookBody.slice(0, 40)) continue
    if (!ideas.some(i => i.slice(0, 40) === candidate.slice(0, 40))) ideas.push(candidate)
    if (ideas.length >= maxIdeas) break
  }
  if (ideas.length === 0 && plainBlocks[0]) ideas.push(clip(plainBlocks[0], 42))
  ideas.forEach((body, i) => cards.push({ type: 'idea', eyebrow: `Idea ${i + 1}`, body }))

  // 4. Takeaway
  if (section.keyPoints?.length) {
    cards.push({
      type: 'takeaways',
      eyebrow: 'Take this with you',
      title: 'Remember',
      items: section.keyPoints.slice(0, 3).map(k => clip(k, 14))
    })
  }

  // 5. Mid-deck quick check — first question of the section quiz (non-scoring)
  const hasQuiz = !!(quiz && Array.isArray(quiz.questions) && quiz.questions.length > 0)
  if (hasQuiz) {
    const q = quiz.questions[0]
    const at = Math.min(cards.length, Math.max(1, Math.round(cards.length * 0.45)))
    cards.splice(at, 0, {
      type: 'quickcheck',
      quiz: {
        id: quiz.id,
        questionId: q.id,
        questionText: q.questionText,
        options: (q.options || []).map(o => ({ id: o.id, optionText: o.optionText })),
        explanation: q.explanation || ''
      }
    })
  }

  // 6. Video suggestion — placed in the middle of the deck
  let video = null
  if (section.videoUrl) {
    // Use manager-attached video (pass url and title from section)
    video = {
      url: section.videoUrl,
      title: section.title,
      channel: 'Focus Mode Video'
    }
  } else {
    // Fall back to topic-matched suggestion
    video = matchVideo(section)
  }
  if (video) {
    const at = Math.min(cards.length, Math.max(2, Math.ceil(cards.length / 2)))
    cards.splice(at, 0, { type: 'video', video })
  }

  // 7. 3-2-1 recap — derived deterministically from the section
  const kp = Array.isArray(section.keyPoints) ? section.keyPoints : []
  const GENERIC_THREE = [
    'Skimmed the section in under a minute.',
    'One idea per card — no deep dive needed.',
    'A short video anchors the key concept.'
  ]
  const GENERIC_TWO = [
    'Follow the short-version rules.',
    'When in doubt, check the full section.'
  ]

  const three = []
  for (const s of ideas) {
    three.push(clip(s, 10))
    if (three.length === 3) break
  }
  while (three.length < 3) three.push(GENERIC_THREE[three.length])

  let two = []
  if (bullets.length >= 2) {
    two = bullets.slice(0, 2).map(b => clip(b, 8))
  } else if (kp.length >= 2) {
    two = kp.slice(0, 2).map(k => clip(k, 8))
  } else {
    for (const item of [...bullets, ...kp]) {
      two.push(clip(item, 8))
      if (two.length === 2) break
    }
    while (two.length < 2) two.push(GENERIC_TWO[two.length])
  }

  const one = hasQuiz
    ? 'Take the quiz and pass to unlock the next section'
    : kp.length
    ? clip(kp[kp.length - 1], 12)
    : 'Re-read the key points and run the sprint again.'

  cards.push({ type: 'recap321', three, two, one })

  return cards
}
