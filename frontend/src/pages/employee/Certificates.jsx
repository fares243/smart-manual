import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, ArrowRight, CheckCircle2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { assignmentsApi } from '@/services/api'

export function Certificates() {
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const toast = useToast()

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const data = await assignmentsApi.myAssignments()
        if (cancelled) return
        setAssignments(data || [])
        setError(null)
      } catch (e) {
        if (!cancelled) {
          setError(e.message || 'Failed to load certificates')
          toast.error('Could not load your certificates')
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
          title="Could not load your certificates"
          description={error}
        />
      </div>
    )
  }

  const earned = assignments.filter(
    (m) => (m.totalSections || 0) > 0 && (m.passedSections || 0) >= m.totalSections
  )

  return (
    <div className="container-narrow py-8 space-y-8 animate-fade-up">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-brand-soft rounded-xl text-brand-strong">
          <Award className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-heading-2 font-bold text-ink">Certificates</h1>
          <p className="text-body text-muted">Recognition for the manuals you have fully completed.</p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} padding="p-6">
              <div className="space-y-3">
                <Skeleton variant="title" width="70%" />
                <Skeleton variant="text" width="40%" />
                <Skeleton variant="button" width="160px" />
              </div>
            </Card>
          ))}
        </div>
      ) : earned.length === 0 ? (
        <EmptyState
          icon="default"
          title="No certificates yet"
          description="Finish a manual to earn one — pass every section quiz and it will appear here."
          action={
            <Link to="/employee">
              <Button variant="primary" leftIcon={<CheckCircle2 className="h-4 w-4" />}>
                Go to My Manuals
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {earned.map((m) => (
            <Card key={m.id} padding="p-6" hover>
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-ink leading-snug line-clamp-2">{m.title}</h3>
                  <Badge tone="success" dot>
                    Completed
                  </Badge>
                </div>
                <p className="text-body-sm text-muted">
                  All {m.totalSections} sections passed
                </p>
                <Link
                  to={`/employee/manuals/${m.id}/certificate`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-strong hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 rounded"
                >
                  View certificate
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export default Certificates
