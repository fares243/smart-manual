import { useState, useEffect } from 'react'
import { manualsApi } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { PageHeader } from '@/components/layout/PageHeader'
import { useToast } from '@/components/ui/Toast'
import { Printer, Download, TrendingUp, Award, FileText, Users, CheckCircle2, XCircle, Clock } from 'lucide-react'
import { formatRelative, pct } from '@/lib/utils'

export default function Analytics() {
  const toast = useToast()

  const [manuals, setManuals] = useState([])
  const [selectedManualId, setSelectedManualId] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(false)

  const loadManuals = async () => {
    try {
      const list = await manualsApi.list()
      const published = list.filter(m => m.isPublished)
      setManuals(published)
      if (published.length && !selectedManualId) {
        setSelectedManualId(published[0].id)
      }
    } catch (e) {
      toast.error(e.message || 'Failed to load manuals')
    }
  }

  const loadAnalytics = async (id) => {
    if (!id) return
    setLoading(true)
    try {
      const data = await manualsApi.analytics(id)
      setAnalytics(data)
    } catch (e) {
      toast.error(e.message || 'Failed to load analytics')
      setAnalytics(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadManuals() }, [])
  useEffect(() => { loadAnalytics(selectedManualId) }, [selectedManualId])

  const handlePrint = () => window.print()

  if (!selectedManualId && !loading) {
    return (
      <div className="container-narrow py-8">
        <PageHeader title="Analytics" subtitle="View completion rates, quiz scores, and signature status." />
        <Card className="py-12 text-center">
          <EmptyState
            title="No published manuals"
            description="Publish a manual to see analytics."
            icon="document"
          />
        </Card>
      </div>
    )
  }

  const manual = manuals.find(m => m.id === selectedManualId)

  return (
    <div className="container-narrow py-8">
      <PageHeader
        title="Analytics"
        subtitle={manual ? `Insights for "${manual.title}"` : 'Select a manual to view analytics.'}
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" leftIcon={<Download />} onClick={handlePrint}>Export / Print</Button>
          </div>
        }
      />

      {/* Manual Selector */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <Select
            label="Select Manual"
            options={manuals.map(m => ({ value: m.id, label: m.title }))}
            value={selectedManualId}
            onChange={(e) => setSelectedManualId(parseInt(e.target.value))}
            className="w-full max-w-xs"
          />
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card><CardContent className="p-8"><Skeleton variant="card" className="h-32" /></CardContent></Card>
          <Card><CardContent className="p-8"><Skeleton variant="card" className="h-32" /></CardContent></Card>
          <Card><CardContent className="p-8"><Skeleton variant="card" className="h-32" /></CardContent></Card>
        </div>
      ) : analytics ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <Card>
              <CardContent className="p-6 flex flex-col items-center text-center">
                <ProgressRing
                  value={analytics.totals.avgCompletionPct || 0}
                  size={100}
                  strokeWidth={8}
                  showValue
                  color="brand"
                />
                <p className="text-body text-muted mt-3">Overall Completion</p>
                <p className="text-heading-3 text-ink font-bold">{analytics.totals.avgCompletionPct || 0}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 flex flex-col items-center text-center">
                <ProgressRing
                  value={analytics.totals.avgScore || 0}
                  size={100}
                  strokeWidth={8}
                  showValue
                  color="warn"
                />
                <p className="text-body text-muted mt-3">Average Quiz Score</p>
                <p className="text-heading-3 text-ink font-bold">{analytics.totals.avgScore || 0}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 flex flex-col items-center text-center">
                <div className="text-4xl font-bold text-ink mb-1">{analytics.totals.signedCount}/{analytics.totals.assignedCount}</div>
                <p className="text-body text-muted">E-Signatures</p>
                <ProgressBar value={analytics.totals.assignedCount ? pct(analytics.totals.signedCount, analytics.totals.assignedCount) : 0} size="md" showLabel label="Signed" color="success" className="w-full max-w-xs mt-2" />
              </CardContent>
            </Card>
          </div>

          {/* Employee Table */}
          <Card>
            <CardHeader>
              <CardTitle>Employee Progress</CardTitle>
              <CardDescription>Per-employee breakdown for this manual</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics.rows.length === 0 ? (
                <EmptyState title="No assigned employees" description="Assign employees to this manual to see their progress." icon="users" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full" role="table">
                    <thead>
                      <tr className="border-b border-line text-left text-sm text-muted">
                        <th className="p-4 font-medium">Employee</th>
                        <th className="p-4 font-medium">Sections</th>
                        <th className="p-4 font-medium">Completion</th>
                        <th className="p-4 font-medium">Avg Score</th>
                        <th className="p-4 font-medium">E-Signature</th>
                        <th className="p-4 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.rows.map(row => (
                        <tr key={row.employeeId} className="border-b border-line/50">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-brand-soft text-brand-strong flex items-center justify-center font-medium text-xs">
                                {row.name.charAt(0)}
                              </div>
                              <div>
                                <p className="font-medium text-ink">{row.name}</p>
                                <p className="text-body-sm text-muted">{row.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-body-sm text-muted">{row.passedSections}/{row.totalSections}</td>
                          <td className="p-4">
                            <ProgressBar value={row.completionPct} size="sm" showLabel className="w-40" />
                          </td>
                          <td className="p-4">
                            <ProgressBar value={row.avgScore} size="sm" showLabel color="warn" className="w-40" />
                          </td>
                          <td className="p-4">
                            <Badge tone={row.signed ? 'success' : 'neutral'} size="sm" dot>
                              {row.signed ? 'Signed' : 'Pending'}
                            </Badge>
                          </td>
                          <td className="p-4">
                            <Badge tone={row.completionPct === 100 && row.signed ? 'success' : row.completionPct > 0 ? 'info' : 'neutral'} size="sm">
                              {row.completionPct === 100 && row.signed ? 'Complete' : row.completionPct > 0 ? 'In Progress' : 'Not Started'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Totals */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
              <div className="p-4 bg-surface-2 rounded-input">
                <p className="text-2xl font-bold text-ink">{analytics.totals.totalEmployees}</p>
                <p className="text-body-sm text-muted">Total Employees</p>
              </div>
              <div className="p-4 bg-surface-2 rounded-input">
                <p className="text-2xl font-bold text-ink">{analytics.totals.assignedCount}</p>
                <p className="text-body-sm text-muted">Assigned</p>
              </div>
              <div className="p-4 bg-surface-2 rounded-input">
                <p className="text-2xl font-bold text-ink">{analytics.totals.completedCount}</p>
                <p className="text-body-sm text-muted">Completed</p>
              </div>
              <div className="p-4 bg-surface-2 rounded-input">
                <p className="text-2xl font-bold text-ink">{analytics.totals.signedCount}</p>
                <p className="text-body-sm text-muted">Signed</p>
              </div>
              <div className="p-4 bg-surface-2 rounded-input">
                <p className="text-2xl font-bold text-ink">{analytics.totals.avgCompletionPct}%</p>
                <p className="text-body-sm text-muted">Avg Completion</p>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card className="py-12 text-center">
          <EmptyState title="No data available" description="This manual has no analytics data yet." icon="document" />
        </Card>
      )}
    </div>
  )
}