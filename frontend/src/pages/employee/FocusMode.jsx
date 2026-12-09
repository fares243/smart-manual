import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, X, Zap, Play, ExternalLink, CheckCircle2,
  BookOpen, Brain, ListChecks, Sparkles, Clock, XCircle
} from 'lucide-react'
import { manualsApi, sectionsApi, progressApi, quizzesApi } from '@/services/api'
import { buildFocusCards } from '@/lib/focusCards'
import { searchUrl } from '@/data/videos'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils'

// 60-second sprint clock: a section deck should clear in under a minute.
const DECK_SECONDS = 60

function fmtClock(totalSeconds) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

// Helper: parse YouTube/Vimeo URL into embeddable format
function parseVideoUrl(url) {
  if (!url) return null
  try {
    const u = new URL(url.trim())
    // YouTube: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID
    if (u.hostname.includes('youtube.com')) {
      const id = u.searchParams.get('v')
      if (id) return { id, type: 'youtube' }
    }
    if (u.hostname === 'youtu.be') {
      return { id: u.pathname.slice(1), type: 'youtube' }
    }
    // Vimeo: vimeo.com/ID
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/')[1]
      if (id && !id.includes('video')) return { id, type: 'vimeo' }
    }
    return null
  } catch {
    return null
  }
}

function VideoCard({ video }) {
  // Manager-attached URL wins; otherwise a curated topic's verified youtubeId
  // embeds inline; anything else falls back to the search-link card.
  const embed = video.url ? parseVideoUrl(video.url) : null
  const curated = !embed && video.youtubeId ? { id: video.youtubeId, type: 'youtube' } : null
  const activeEmbed = embed || curated
  const isEmbedded = !!activeEmbed
  
  return (
    <div className="w-full max-w-xl">
      <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-br from-slate-800 via-slate-900 to-black">
        {isEmbedded ? (
          <div className="aspect-video">
            {activeEmbed.type === 'youtube' && (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeEmbed.id}`}
                className="w-full h-full"
                allowFullScreen
                title={video.title}
              />
            )}
            {activeEmbed.type === 'vimeo' && (
              <iframe
                src={`https://player.vimeo.com/video/${activeEmbed.id}`}
                className="w-full h-full"
                allowFullScreen
                title={video.title}
              />
            )}
          </div>
        ) : (
          <div className="aspect-video flex flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur flex items-center justify-center">
              <Play className="h-7 w-7 text-white" fill="currentColor" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-white/50 mb-1">Watch next</p>
              <h3 className="text-lg font-semibold text-white">{video.title}</h3>
              <p className="text-sm text-white/50 mt-1">{video.channel}</p>
            </div>
            <a
              href={searchUrl(video)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-900 text-sm font-semibold hover:bg-white/90 transition-colors"
            >
              Open short videos <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        )}
        {video.url && isEmbedded ? null : video.url ? (
          <div className="p-4 bg-surface-2 border-b border-white/10">
            <a
              href={video.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand text-white text-sm font-semibold hover:bg-brand-strong transition-colors"
            >
              Open video <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        ) : (
          <p className="text-xs text-white/40 text-center mt-3">
            {curated
              ? `Curated clip · ${video.channel} — plays right here`
              : isEmbedded
              ? 'Video ready to watch'
              : 'Opens YouTube search in a new tab — related clips for this section.'}
          </p>
        )}
      </div>
    </div>
  )
}

// Mid-deck quick check: one option, instant feedback, nothing saved.
// Remounted via key when the card changes so answered state resets.
function QuickCheckCard({ card }) {
  const q = card.quiz
  const [selected, setSelected] = useState(null)
  const [result, setResult] = useState(null)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState(null)

  const answered = !!result

  const pick = async (optionId) => {
    if (answered || checking) return
    setChecking(true)
    setSelected(optionId)
    setError(null)
    try {
      const r = await quizzesApi.check(q.id, q.questionId, optionId)
      setResult(r)
    } catch (e) {
      setError(e.message || 'Could not check that answer')
      setSelected(null)
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="w-full max-w-xl">
      <p className="text-xs uppercase tracking-[0.2em] text-brand mb-3">Quick check · no score, no pressure</p>
      <h2 className="text-2xl md:text-3xl font-bold text-white leading-snug mb-6">{q.questionText}</h2>
      <div className="space-y-3">
        {q.options.map(opt => {
          const isCorrectOpt = answered && opt.id === result.correctOptionId
          const isWrongPick = answered && selected === opt.id && !result.isCorrect
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => pick(opt.id)}
              disabled={answered || checking}
              className={cn(
                'w-full text-left px-4 py-3.5 rounded-xl border text-white/80 transition-colors',
                !answered && !checking && 'border-white/15 hover:border-brand/60 hover:bg-white/5',
                !answered && checking && 'border-white/10 opacity-60',
                isCorrectOpt && 'border-emerald-400/60 bg-emerald-400/10 text-emerald-200',
                isWrongPick && 'border-rose-400/60 bg-rose-400/10 text-rose-200',
                answered && !isCorrectOpt && !isWrongPick && 'border-white/10 opacity-40'
              )}
            >
              {opt.optionText}
              {isCorrectOpt && <CheckCircle2 className="h-4 w-4 inline ml-2 text-emerald-300" />}
              {isWrongPick && <XCircle className="h-4 w-4 inline ml-2 text-rose-300" />}
            </button>
          )
        })}
      </div>
      {checking && <p className="text-xs text-white/40 mt-4">Checking…</p>}
      {error && <p className="text-xs text-rose-300 mt-4">{error} — try again.</p>}
      {answered && (
        <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <p className={cn('font-semibold', result.isCorrect ? 'text-emerald-300' : 'text-rose-300')}>
            {result.isCorrect ? 'Correct' : 'Not quite'}
          </p>
          {!result.isCorrect && (
            <p className="text-sm text-white/60 mt-1">
              Correct answer: {q.options.find(o => o.id === result.correctOptionId)?.optionText || '—'}
            </p>
          )}
          {result.explanation && (
            <p className="text-sm text-white/70 mt-2 leading-relaxed">{result.explanation}</p>
          )}
        </div>
      )}
    </div>
  )
}

function CardBody({ card, section, manualId }) {
  if (card.type === 'hook') {
    return (
      <div className="w-full max-w-2xl text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-brand mb-4">{card.eyebrow}</p>
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white leading-tight">{card.title}</h2>
        <p className="text-lg md:text-xl text-white/65 mt-5 leading-relaxed">{card.body}</p>
        <div className="mt-6 inline-flex items-center gap-2 text-xs text-white/40">
          <Clock className="h-3.5 w-3.5" /> ~60–90 seconds
        </div>
      </div>
    )
  }

  if (card.type === 'list') {
    return (
      <div className="w-full max-w-xl">
        <p className="text-xs uppercase tracking-[0.2em] text-brand mb-3">{card.eyebrow}</p>
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-5">{card.title}</h2>
        <ul className="space-y-3">
          {card.items.map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-white/75 text-lg leading-relaxed">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-brand flex-shrink-0" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    )
  }

  if (card.type === 'idea') {
    return (
      <div className="w-full max-w-2xl">
        <p className="text-xs uppercase tracking-[0.2em] text-brand mb-4">{card.eyebrow}</p>
        <p className="text-2xl md:text-3xl font-medium text-white leading-snug">{card.body}</p>
      </div>
    )
  }

  if (card.type === 'takeaways') {
    return (
      <div className="w-full max-w-xl">
        <p className="text-xs uppercase tracking-[0.2em] text-brand mb-3">{card.eyebrow}</p>
        <h2 className="text-2xl md:text-3xl font-bold text-white mb-5">{card.title}</h2>
        <div className="space-y-3">
          {card.items.map((item, i) => (
            <div key={i} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <CheckCircle2 className="h-5 w-5 text-brand flex-shrink-0 mt-0.5" />
              <p className="text-white/75">{item}</p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (card.type === 'video') {
    return <VideoCard video={card.video} section={section} />
  }

  if (card.type === 'quickcheck') {
    return <QuickCheckCard key={`${card.quiz.id}-${card.quiz.questionId}`} card={card} />
  }

  if (card.type === 'recap321') {
    const rows = [
      { n: 3, label: 'Things to remember', items: card.three },
      { n: 2, label: 'Rules of thumb', items: card.two },
      { n: 1, label: 'One action', items: [card.one] }
    ]
    return (
      <div className="w-full max-w-2xl">
        <div className="text-center mb-7">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-brand/15 flex items-center justify-center mb-5">
            <Sparkles className="h-8 w-8 text-brand" />
          </div>
          <h2 className="text-3xl font-bold text-white">Sprint complete</h2>
          <p className="text-white/50 mt-2">Lock it in — 3 facts, 2 rules, 1 move.</p>
        </div>
        <div className="space-y-3">
          {rows.map(row => (
            <div key={row.n} className="flex items-stretch gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="w-10 h-10 rounded-xl bg-brand/15 flex items-center justify-center flex-shrink-0">
                <span className="text-lg font-bold text-brand">{row.n}</span>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.18em] text-white/40 mb-1">{row.label}</p>
                {row.items.map((item, i) => (
                  <p key={i} className="text-[15px] text-white/80 leading-relaxed">{item}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to={`/employee/manuals/${manualId}/quiz/${section.id}`}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-brand text-white font-semibold hover:bg-brand-strong transition-colors"
          >
            <Brain className="h-5 w-5" /> Take the 3-question quiz
          </Link>
          <Link
            to={`/employee/manuals/${manualId}`}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/15 text-white/80 hover:bg-white/5 transition-colors"
          >
            <BookOpen className="h-4 w-4" /> Full text
          </Link>
        </div>
      </div>
    )
  }

  // recap (legacy fallback)
  return (
    <div className="w-full max-w-xl text-center">
      <div className="mx-auto w-16 h-16 rounded-2xl bg-brand/15 flex items-center justify-center mb-5">
        <Sparkles className="h-8 w-8 text-brand" />
      </div>
      <h2 className="text-3xl font-bold text-white">{card.title}</h2>
      <p className="text-white/60 mt-3 text-lg">{card.body}</p>
      <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link
          to={`/employee/manuals/${manualId}/quiz/${section.id}`}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-brand text-white font-semibold hover:bg-brand-strong transition-colors"
        >
          <Brain className="h-5 w-5" /> Take the 3-question quiz
        </Link>
        <Link
          to={`/employee/manuals/${manualId}`}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/15 text-white/80 hover:bg-white/5 transition-colors"
        >
          <BookOpen className="h-4 w-4" /> Full text
        </Link>
      </div>
    </div>
  )
}

export function FocusMode() {
  const { id: manualId, sectionId } = useParams()
  const navigate = useNavigate()
  const [manual, setManual] = useState(null)
  const [sections, setSections] = useState([])
  const [progress, setProgress] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [timeLeft, setTimeLeft] = useState(DECK_SECONDS)
  const [index, setIndex] = useState(0)
  const touchStart = useRef(null)
  const deckStartRef = useRef(null)
  const scoredRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const [m, secs, p] = await Promise.all([
          manualsApi.get(manualId),
          sectionsApi.listByManual(manualId),
          progressApi.list()
        ])
        if (cancelled) return
        setManual(m)
        const list = Array.isArray(secs) ? secs : []
        setSections(list)
        setProgress(Array.isArray(p?.progress) ? p.progress : [])
      } catch (e) {
        if (!cancelled) setError(e.message || 'Could not open Focus Mode')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [manualId])

  const passedIds = useMemo(
    () => new Set(progress.filter(p => p.isPassed).map(p => p.sectionId)),
    [progress]
  )

  const currentSection = useMemo(() => {
    if (sectionId) return sections.find(s => String(s.id) === String(sectionId)) || null
    return sections.find(s => !passedIds.has(s.id)) || sections[0] || null
  }, [sections, sectionId, passedIds])

  // Section quiz for the mid-deck quick check (404 = section has no quiz → skip silently)
  useEffect(() => {
    if (!currentSection) {
      setQuiz(null)
      return undefined
    }
    let cancelled = false
    quizzesApi
      .getBySection(currentSection.id)
      .then(q => { if (!cancelled) setQuiz(q) })
      .catch(() => { if (!cancelled) setQuiz(null) })
    return () => { cancelled = true }
  }, [currentSection?.id])

  const cards = useMemo(
    () => (currentSection ? buildFocusCards(currentSection, { quiz }) : []),
    [currentSection, quiz]
  )

  // New section → fresh deck: first card, 60s clock, streak not yet counted
  useEffect(() => {
    setIndex(0)
    setTimeLeft(DECK_SECONDS)
    deckStartRef.current = Date.now()
    scoredRef.current = false
  }, [currentSection?.id])
  useEffect(() => { setIndex(0) }, [sectionId])

  // Sprint countdown (mm:ss, drains to 0:00 — used for the streak below)
  useEffect(() => {
    if (!currentSection) return undefined
    const tick = () => {
      const start = deckStartRef.current || Date.now()
      setTimeLeft(Math.max(0, DECK_SECONDS - Math.floor((Date.now() - start) / 1000)))
    }
    tick()
    const t = setInterval(tick, 250)
    return () => clearInterval(t)
  }, [currentSection?.id])

  // Reaching the recap card inside 60s keeps the sprint streak alive
  useEffect(() => {
    if (!cards.length || index !== cards.length - 1) return
    if (scoredRef.current) return
    scoredRef.current = true
    const start = deckStartRef.current || Date.now()
    const elapsed = Math.max(1, Math.round((Date.now() - start) / 1000))
    const streakKey = `focus:streak:${manualId}`
    let streak = { current: 0, best: 0 }
    try {
      const raw = JSON.parse(localStorage.getItem(streakKey) || 'null')
      if (raw && typeof raw === 'object') {
        streak = { current: raw.current || 0, best: raw.best || 0 }
      }
    } catch { /* corrupt value → start over */ }
    if (elapsed <= DECK_SECONDS) {
      streak.current += 1
      streak.best = Math.max(streak.best, streak.current)
    } else {
      streak.current = 0
    }
    localStorage.setItem(streakKey, JSON.stringify(streak))
    const timeKey = `focus:bestTime:${manualId}`
    const prevBest = parseInt(localStorage.getItem(timeKey), 10)
    if (Number.isNaN(prevBest) || elapsed < prevBest) {
      localStorage.setItem(timeKey, String(elapsed))
    }
  }, [index, cards.length, manualId])

  const go = (delta) => setIndex(i => Math.max(0, Math.min(cards.length - 1, i + delta)))

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
      if (e.key === 'Escape') navigate(`/employee/manuals/${manualId}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cards.length, manualId, navigate])

  if (loading) {
    return (
      <div data-theme="dark" className="min-h-screen bg-bg flex items-center justify-center p-6">
        <div className="w-full max-w-2xl space-y-4">
          <Skeleton variant="title" />
          <Skeleton variant="text" count={3} />
        </div>
      </div>
    )
  }

  if (error || !currentSection) {
    return (
      <div data-theme="dark" className="min-h-screen bg-bg flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-white/70 mb-4">{error || 'No sections to sprint through yet.'}</p>
          <Link to={`/employee/manuals/${manualId}`} className="text-brand hover:underline">Back to the manual</Link>
        </div>
      </div>
    )
  }

  const card = cards[index]
  const sectionPos = sections.findIndex(s => s.id === currentSection.id) + 1
  const progressPct = Math.round(((index + 1) / cards.length) * 100)

  return (
    <div data-theme="dark" className="min-h-screen bg-bg text-ink flex flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 md:px-8 h-16 border-b border-white/10">
        <button
          type="button"
          onClick={() => navigate(`/employee/manuals/${manualId}`)}
          className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" /> Exit sprint
        </button>
        <div className="hidden sm:flex items-center gap-2 text-xs text-white/40 min-w-0">
          <Zap className="h-3.5 w-3.5 text-brand" />
          <span className="truncate max-w-[36vw]">{manual?.title}</span>
          <span className="text-white/20">·</span>
          <span>Section {sectionPos} of {sections.length}</span>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 text-xs font-medium tabular-nums transition-colors',
            timeLeft < 15 ? 'text-amber-400' : 'text-white/70'
          )}
          aria-label="Sprint timer"
        >
          <Clock className="h-3.5 w-3.5" />
          {fmtClock(timeLeft)}
        </span>
        <Link
          to={`/employee/manuals/${manualId}`}
          className="text-xs text-white/50 hover:text-white transition-colors"
        >
          Read full text
        </Link>
      </header>

      {/* Progress rail */}
      <div className="px-4 md:px-8 pt-4">
        <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <div className="h-full bg-brand transition-all duration-300" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-white/35">
          <span>{index + 1} / {cards.length}</span>
          <span className="inline-flex items-center gap-1.5"><Zap className="h-3 w-3" /> Focus mode</span>
        </div>
      </div>

      {/* Card area */}
      <main
        className="flex-1 flex items-center justify-center px-4 md:px-8 py-8"
        onTouchStart={(e) => { touchStart.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          if (touchStart.current == null) return
          const delta = e.changedTouches[0].clientX - touchStart.current
          if (Math.abs(delta) > 50) go(delta < 0 ? 1 : -1)
          touchStart.current = null
        }}
      >
        <div key={index} className="animate-fade-up flex justify-center w-full">
          <CardBody card={card} section={currentSection} manualId={manualId} />
        </div>
      </main>

      {/* Controls */}
      <footer className="px-4 md:px-8 pb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={index === 0}
          className={cn(
            'inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors',
            index === 0 ? 'text-white/20' : 'text-white/70 hover:bg-white/5'
          )}
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="hidden md:flex items-center gap-1.5">
          {cards.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Card ${i + 1}`}
              onClick={() => setIndex(i)}
              className={cn('h-1.5 rounded-full transition-all', i === index ? 'w-6 bg-brand' : 'w-1.5 bg-white/20 hover:bg-white/40')}
            />
          ))}
        </div>

        {index < cards.length - 1 ? (
          <button
            type="button"
            onClick={() => go(1)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-slate-900 text-sm font-semibold hover:bg-white/90 transition-colors"
          >
            Next <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <Link
            to={`/employee/manuals/${manualId}/quiz/${currentSection.id}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-brand-strong transition-colors"
          >
            <Brain className="h-4 w-4" /> Quiz
          </Link>
        )}
      </footer>
    </div>
  )
}
