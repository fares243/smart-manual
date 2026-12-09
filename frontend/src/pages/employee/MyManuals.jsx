import { useEffect, useState } from 'react'
import { BookOpen, Sparkles, ArrowRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { assignmentsApi, manualsApi } from '@/services/api'
import { ManualCard, ManualCardSkeleton } from '@/components/employee/ManualCard'
import { cn, formatRelative } from '@/lib/utils'

export function MyManuals() {
  const [manuals, setManuals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const toast = useToast()

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        // Try assignmentsApi.my first (employee's assigned manuals)
        let data
        try {
          data = await assignmentsApi.myAssignments()
        } catch {
          // Fallback to all manuals if assignments endpoint has issues
          data = await manualsApi.list()
        }

        // Enrich with progress data from the assignment response (already has passedSections)
        if (!cancelled) {
          setManuals(data || [])
          setError(null)
        }
      } catch (e) {
        if (!cancelled) {
          setError(e.message || 'Failed to load manuals')
          toast.error('Could not load your manuals')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [toast])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton variant="title" width="200px" />
          <Skeleton variant="button" width="140px" />
        </div>
        <div className={cn(
          'grid grid-cols-1 md:grid-cols-2 gap-6',
          manuals.length >= 3 && 'xl:grid-cols-3'
        )}>
          {[...Array(6)].map((_, i) => (
            <ManualCardSkeleton key={i} />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <p className="text-danger text-lg mb-4">{error}</p>
        <Button onClick={() => window.location.reload()} leftIcon={<ArrowRight className="h-4 w-4" />}>
          Retry
        </Button>
      </div>
    )
  }

  if (manuals.length === 0) {
    return (
      <div className="py-16">
        <EmptyState
          icon="document"
          title="No manuals assigned yet"
          description="When your manager assigns you a manual, it will appear here. You'll be able to read sections, take quizzes, and earn certificates."
          action={
            <Badge tone="info" size="lg" dot>
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4" />
                Check back soon
              </span>
            </Badge>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Welcome Header */}
      <div className="relative overflow-hidden rounded-card bg-gradient-to-r from-brand to-brand-strong p-8 md:p-10 text-white">
        <div className="absolute inset-0 bg-black/5" aria-hidden="true" />
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-white/15 rounded-xl">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-heading-2 font-bold">Your Manuals</h1>
          </div>
          <p className="text-white/90 text-body-lg">
            Read, learn, and complete your assigned manuals. Progress is saved automatically.
          </p>
        </div>
        {/* Decorative blobs */}
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/5 blur-3xl animate-float" aria-hidden="true" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-white/5 blur-3xl animate-float" style={{ animationDelay: '1.5s' }} aria-hidden="true" />
      </div>

      {/* Manuals Grid */}
      <div className={cn(
        'grid grid-cols-1 md:grid-cols-2 gap-6',
        manuals.length >= 3 && 'xl:grid-cols-3'
      )}>
        {manuals.map((manual) => (
          <ManualCard
            key={manual.id}
            manual={manual}
            progress={manual.passedSections}
          />
        ))}
      </div>
    </div>
  )
}