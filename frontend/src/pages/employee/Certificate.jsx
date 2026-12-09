import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import confetti from 'canvas-confetti'
import { Award, CheckCircle2, Printer, ArrowLeft, Sparkles, Calendar, User } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { progressApi, manualsApi } from '@/services/api'
import { formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'

export function Certificate() {
  const { id: manualId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [certificate, setCertificate] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const cert = await progressApi.certificate(manualId)
        if (!cancelled) {
          setCertificate(cert)
          setError(null)
          // Trigger confetti on load
          setTimeout(() => {
            confetti({
              particleCount: 150,
              spread: 100,
              origin: { y: 0.7 },
              colors: ['#0E9F6E', '#34D399', '#10B981', '#FCD34D']
            })
          }, 500)
        }
      } catch (e) {
        if (!cancelled) {
          if (e.status === 404) {
            setError('not_earned')
          } else {
            setError(e.message || 'Failed to load certificate')
            toast.error('Could not load certificate')
          }
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [manualId, toast])

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton variant="card" height="500px" />
      </div>
    )
  }

  if (error === 'not_earned') {
    return (
      <div className="py-16">
        <EmptyState
          icon={Award}
          title="Certificate not yet earned"
          description="Complete all sections and acknowledge the manual to unlock your certificate."
          action={
            <Button
              onClick={() => navigate(`/employee/manuals/${manualId}`)}
              leftIcon={<ArrowLeft className="h-4 w-4" />}
            >
              Back to Manual
            </Button>
          }
        />
      </div>
    )
  }

  if (error || !certificate) {
    return (
      <EmptyState
        icon={Award}
        title="Certificate not found"
        description="This certificate may not be available."
        action={
          <Button onClick={() => navigate('/employee')} leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to My Manuals
          </Button>
        }
      />
    )
  }

  return (
    <div data-theme="light" className="max-w-4xl mx-auto space-y-6">
      {/* Print Header (visible only when printing) */}
      <div className="hidden print:block print:mb-6">
        <p className="text-sm text-muted">Smart Manual — Certificate of Completion</p>
      </div>

      {/* Action Bar (hidden when printing) */}
      <div className="no-print flex items-center justify-between">
        <Button
          variant="secondary"
          onClick={() => navigate(`/employee/manuals/${manualId}`)}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Back to Manual
        </Button>
        <Button
          variant="primary"
          onClick={handlePrint}
          leftIcon={<Printer className="h-4 w-4" />}
        >
          Print Certificate
        </Button>
      </div>

      {/* Certificate */}
      <Card className={cn(
        'relative overflow-hidden border-2',
        'bg-gradient-to-br from-white to-surface-2',
        'dark:from-surface dark:to-surface-2',
        'border-brand/30'
      )}>
        {/* Decorative border */}
        <div className="absolute inset-4 border-2 border-brand/20 rounded-card pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-6 border border-brand/10 rounded-card pointer-events-none" aria-hidden="true" />

        {/* Corner decorations */}
        <div className="absolute top-0 left-0 w-32 h-32 bg-gradient-to-br from-brand/10 to-transparent rounded-br-full" aria-hidden="true" />
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-brand/10 to-transparent rounded-bl-full" aria-hidden="true" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-brand/10 to-transparent rounded-tr-full" aria-hidden="true" />
        <div className="absolute bottom-0 right-0 w-32 h-32 bg-gradient-to-tl from-brand/10 to-transparent rounded-tl-full" aria-hidden="true" />

        <CardContent className="p-12 md:p-16 relative z-10">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="flex justify-center mb-4">
              <div className="p-4 bg-brand/10 rounded-full">
                <Award className="h-12 w-12 text-brand-strong" aria-hidden="true" />
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-ink tracking-tight mb-2">
              Certificate of Completion
            </h1>
            <p className="text-lg text-muted">
              This is to certify that
            </p>
          </div>

          {/* Recipient Name */}
          <div className="text-center mb-10">
            <div className="inline-block px-8 py-4 border-b-2 border-brand-strong">
              <span className="text-3xl md:text-4xl font-bold text-brand-strong">
                {certificate.name}
              </span>
            </div>
          </div>

          {/* Achievement */}
          <div className="text-center mb-10">
            <p className="text-body-lg text-ink mb-2">
              has successfully completed the manual
            </p>
            <p className="text-2xl md:text-3xl font-semibold text-ink">
              {certificate.manualTitle}
            </p>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="text-center p-4 rounded-card bg-surface/50">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Sparkles className="h-5 w-5 text-brand" aria-hidden="true" />
                <span className="text-sm font-medium text-muted">Average Score</span>
              </div>
              <p className="text-3xl font-bold text-brand-strong">{certificate.scoreAvg}%</p>
            </div>

            <div className="text-center p-4 rounded-card bg-surface/50">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Calendar className="h-5 w-5 text-brand" aria-hidden="true" />
                <span className="text-sm font-medium text-muted">Completed On</span>
              </div>
              <p className="text-lg font-semibold text-ink">{formatDate(certificate.signedAt)}</p>
            </div>

            <div className="text-center p-4 rounded-card bg-surface/50">
              <div className="flex items-center justify-center gap-2 mb-2">
                <User className="h-5 w-5 text-brand" aria-hidden="true" />
                <span className="text-sm font-medium text-muted">Sections</span>
              </div>
              <p className="text-lg font-semibold text-ink">{certificate.sections.length} passed</p>
            </div>
          </div>

          {/* Signature Line */}
          <div className="flex items-center justify-center gap-2 mb-8">
            <CheckCircle2 className="h-5 w-5 text-green-500" aria-hidden="true" />
            <span className="text-sm text-muted">
              Electronically signed by <strong className="text-ink">{certificate.name}</strong>
            </span>
          </div>

          {/* Verification */}
          <div className="text-center pt-8 border-t border-line">
            <p className="text-xs text-muted">
              Verification ID: <span className="font-mono">{`CERT-${manualId}-${Date.now().toString(36).toUpperCase()}`}</span>
            </p>
            <p className="text-xs text-muted mt-1">
              This certificate was issued by Smart Manual on {formatDate(new Date())}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Sections Completed */}
      {certificate.sections && certificate.sections.length > 0 && (
        <Card className="no-print">
          <CardHeader>
            <CardTitle className="text-heading-3">Sections Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {certificate.sections.map((sec, idx) => (
                <li key={idx} className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" aria-hidden="true" />
                  <span className="text-body text-ink">
                    Section {sec.sectionNumber}: {sec.title}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}