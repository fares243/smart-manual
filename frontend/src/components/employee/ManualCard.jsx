import { Link } from 'react-router-dom'
import { BookOpen, Play, CheckCircle2, Clock, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Card, CardContent } from '@/components/ui/Card'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils'

const coverPalette = [
  'from-emerald-500 to-teal-700',
  'from-indigo-500 to-purple-700',
  'from-amber-500 to-orange-700',
  'from-rose-500 to-pink-700',
  'from-cyan-500 to-blue-700',
  'from-violet-500 to-fuchsia-700',
]

function coverFor(id) {
  return coverPalette[(id - 1) % coverPalette.length]
}

// Best sprint streak from Focus Mode runs (localStorage, per manual)
function sprintBestStreak(manualId) {
  try {
    const raw = JSON.parse(localStorage.getItem(`focus:streak:${manualId}`) || 'null')
    return raw && raw.best > 0 ? raw.best : 0
  } catch {
    return 0
  }
}

function statusInfo(status) {
  switch (status) {
    case 'completed':
      return { label: 'Completed', tone: 'success', icon: CheckCircle2 }
    case 'in_progress':
      return { label: 'In progress', tone: 'warn', icon: Clock }
    default:
      return { label: 'Not started', tone: 'neutral', icon: BookOpen }
  }
}

export function ManualCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="aspect-[16/7] skeleton" />
      <div className="p-5 space-y-3">
        <Skeleton variant="title" />
        <Skeleton variant="text" count={2} />
        <div className="flex items-center justify-between pt-2">
          <Skeleton variant="circle" width={48} height={48} />
          <Skeleton variant="button" width={96} height={36} />
        </div>
      </div>
    </Card>
  )
}

export function ManualCard({ manual, progress }) {
  const totalSections = manual.totalSections || 0
  const passedSections = progress || manual.passedSections || 0
  const percentage = totalSections > 0 ? Math.round((passedSections / totalSections) * 100) : 0

  const status =
    totalSections === 0 ? 'not_started'
    : passedSections === 0 ? 'not_started'
    : passedSections >= totalSections ? 'completed'
    : 'in_progress'

  const st = statusInfo(status)
  const StatusIcon = st.icon
  const cover = coverFor(manual.id)
  const bestStreak = sprintBestStreak(manual.id)

  return (
    <Card hover className="overflow-hidden flex flex-col h-full group">
      {/* Cover block */}
      <div className={cn('aspect-[16/7] relative flex items-end p-5 bg-gradient-to-br', cover)}>
        <div className="absolute inset-0 bg-black/20" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
            <BookOpen className="h-6 w-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <Badge tone="default" size="sm" className="bg-white/20 text-white border-0">
              {totalSections} section{totalSections === 1 ? '' : 's'}
            </Badge>
          </div>
        </div>
        <Badge
          size="sm"
          tone={st.tone}
          className={cn(
            'relative z-10 backdrop-blur-sm',
            st.tone === 'neutral' && 'bg-black/25 text-white border-0',
            st.tone === 'warn' && 'bg-black/25 text-white border-0',
            st.tone === 'success' && 'bg-black/25 text-white border-0'
          )}
        >
          <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {st.label}
        </Badge>
      </div>

      <CardContent className="flex-1 flex flex-col p-5">
        <h3 className="text-heading-3 text-ink line-clamp-2 group-hover:text-brand transition-colors">
          {manual.title}
        </h3>
        <p className="text-body-sm text-muted mt-1.5 line-clamp-2 flex-1">
          {manual.description || 'No description provided.'}
        </p>

        <div className="mt-4 flex items-center gap-4">
          <ProgressRing
            value={passedSections}
            max={totalSections || 1}
            size={56}
            strokeWidth={6}
            color={status === 'completed' ? 'success' : 'brand'}
            showValue={false}
          >
            <span className="text-xs font-semibold text-ink">
              {passedSections}/{totalSections}
            </span>
          </ProgressRing>
          <div className="flex-1 min-w-0">
            <p className="text-body-sm font-medium text-ink">
              {passedSections} of {totalSections} sections passed
            </p>
            <p className="text-xs text-muted">
              {status === 'completed'
                ? 'All done — claim your certificate'
                : status === 'in_progress'
                ? 'Keep going to finish the manual'
                : 'Start reading to begin'}
            </p>
            {bestStreak > 0 && (
              <span className="mt-2 inline-flex items-center gap-1 whitespace-nowrap rounded-pill border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600">
                <Zap className="h-3 w-3" aria-hidden="true" />
                Best streak: {bestStreak}
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-line space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-muted">
            {status === 'completed' ? (
              <Link
                to={`/employee/manuals/${manual.id}/certificate`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-strong transition-colors"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                View certificate
              </Link>
            ) : (
              <span>Section {Math.min(passedSections + 1, totalSections || 1)} of {totalSections}</span>
            )}
            <span className="text-[11px] text-muted">{percentage}% complete</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to={`/employee/manuals/${manual.id}/focus`}
              className={cn(
                'flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-input text-sm font-medium',
                'border border-line text-ink hover:bg-surface-2 transition-colors',
                'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'
              )}
              title="Fast-paced reading with short videos"
            >
              <Zap className="h-4 w-4 text-brand" aria-hidden="true" />
              Sprint
            </Link>
            <Link
              to={`/employee/manuals/${manual.id}`}
              className={cn(
                'flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-input text-sm font-medium',
                'bg-brand text-white hover:bg-brand-strong transition-colors',
                'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'
              )}
            >
              {status === 'completed' ? 'Review' : status === 'in_progress' ? 'Continue' : 'Start'}
              {status === 'not_started' ? (
                <Play className="h-4 w-4" aria-hidden="true" />
              ) : null}
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}