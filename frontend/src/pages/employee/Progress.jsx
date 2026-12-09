import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, ArrowRight, Zap, BookOpen, CheckCircle2, Percent, PenLine } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useToast } from '@/components/ui/Toast'
import { assignmentsApi, dashboardApi } from '@/services/api'
import { cn } from '@/lib/utils'

const stats = [
  { key: 'manuals', label: 'Manuals assigned', icon: BookOpen },
  { key: 'completedSections', label: 'Sections completed', icon: CheckCircle2 },
  { key: 'avgScore', label: 'Average score', icon: Percent, suffix: '%' },
  { key: 'signatures', label: 'Signatures', icon: PenLine },
]

function StatCard({ label, value, icon: Icon, suffix = '' }) {
  return (
    <Card padding="p-5">
      <div className="flex items-center gap-4">
        <div className="p-2.5 rounded-xl bg-brand-soft text-brand-strong flex-shrink-0">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-body-sm text-muted truncate">{label}</p>
          <p className="text-heading-3 font-bold text-ink tabular-nums">
            {value}
            {suffix}
          </p>
        </div>
      </div>
    </Card>
  )
}

function AssignmentSkeleton() {
  return (
    <Card padding="p-6">
      <div className="space-y-3">
        <Skeleton variant="title" width="60%" />
        <Skeleton variant="text" width="40%" />
        <Skeleton variant="button" width="100%" height="10px" />
        <div className="flex gap-3 pt-2">
          <Skeleton variant="button" width="110px" />
          <Skeleton variant="button" width="100px" />
        </div>
      </div>
    </Card>
  )
}

export function Progress() {
  const [dashboard, setDashboard] = useState(null)
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const toast = useToast()

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const [dash, assigned] = await Promise.all([
          dashboardApi.employee(),
          assignmentsApi.myAssignments(),
        ])
        if (cancelled) return
        setDashboard(dash || {})
        setAssignments(assigned || [])
        setError(null)
      } catch (e) {
        if (!cancelled) {
          setError(e.message || 'Failed to load progress')
          toast.error('Could not load your progress')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [toast])

  if (error) {
    return (
      <div className="container-narrow py-12">
        <EmptyState
          icon="default"
          title="Could not load your progress"
          description={error}
        />
      </div>
    )
  }

  return (
    <div className="container-narrow py-8 space-y-8 animate-fade-up">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-brand-soft rounded-xl text-brand-strong">
          <BarChart3 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-heading-2 font-bold text-ink">My Progress</h1>
          <p className="text-body text-muted">Track how far you are in every assigned manual.</p>
        </div>
      </div>

      {/* Stat cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} padding="p-5">
              <Skeleton variant="button" width="100%" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(({ key, label, icon, suffix }) => (
            <StatCard
              key={key}
              label={label}
              value={dashboard?.[key] ?? 0}
              icon={icon}
              suffix={suffix}
            />
          ))}
        </div>
      )}

      {/* Assigned manuals */}
      <section aria-label="Assigned manuals" className="space-y-4">
        <h2 className="text-heading-3 font-semibold text-ink">Assigned manuals</h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => (
              <AssignmentSkeleton key={i} />
            ))}
          </div>
        ) : assignments.length === 0 ? (
          <EmptyState
            icon="document"
            title="No manuals assigned yet"
            description="When your manager assigns you a manual, your progress for it will show up here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignments.map((m) => {
              const total = m.totalSections || 0
              const passed = m.passedSections || 0
              const pct = total > 0 ? Math.round((passed / total) * 100) : 0
              const done = total > 0 && passed >= total
              return (
                <Card key={m.id} padding="p-6" hover>
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold text-ink leading-snug line-clamp-2">{m.title}</h3>
                      <Badge tone={done ? 'success' : pct > 0 ? 'info' : 'default'} dot>
                        {done ? 'Completed' : `${pct}%`}
                      </Badge>
                    </div>
                    <ProgressBar
                      value={passed}
                      max={total || 1}
                      size="sm"
                      color={done ? 'success' : 'brand'}
                      label={`${passed} of ${total} sections`}
                      showLabel
                    />
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link
                        to={`/employee/manuals/${m.id}`}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-input',
                          'bg-brand text-white hover:bg-brand-strong transition-colors duration-fast',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'
                        )}
                      >
                        Continue
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link
                        to={`/employee/manuals/${m.id}/focus`}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-input',
                          'bg-surface-2 text-ink hover:bg-line transition-colors duration-fast',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'
                        )}
                      >
                        <Zap className="h-4 w-4" aria-hidden="true" />
                        Sprint
                      </Link>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default Progress
