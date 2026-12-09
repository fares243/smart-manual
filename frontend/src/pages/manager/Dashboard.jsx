import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { dashboardApi } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { StatCard } from '@/components/manager/StatCard'
import { CompletionChart } from '@/components/manager/CompletionChart'
import { ActivityFeed } from '@/components/manager/ActivityFeed'
import { PageHeader } from '@/components/layout/PageHeader'
import { FileText, Users, TrendingUp, Star } from 'lucide-react'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = async () => {
    try {
      setError(null)
      const dash = await dashboardApi.manager()
      setData(dash)
    } catch (e) {
      setError(e.message || 'Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const greetingName = user?.name?.split(' ')[0] || 'Manager'

  if (error && !loading) {
    return (
      <div className="container-narrow py-8">
        <PageHeader title="Dashboard" />
        <Card className="text-center py-12">
          <EmptyState
            title="Couldn't load dashboard"
            description={error}
            action={<Button variant="primary" onClick={load}>Retry</Button>}
          />
        </Card>
      </div>
    )
  }

  return (
    <div className="container-narrow py-8">
      <PageHeader
        title={`Good ${timeOfDay()}, ${greetingName}`}
        subtitle="Here's what's happening with your manuals and team."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {loading || !data ? (
          <>
            <Skeleton variant="card" />
            <Skeleton variant="card" />
            <Skeleton variant="card" />
            <Skeleton variant="card" />
          </>
        ) : (
          <>
            <StatCard label="Manuals" value={data.manuals} icon={<FileText />} tone="brand" href="/manager/manuals" />
            <StatCard label="Employees" value={data.employees} icon={<Users />} tone="info" href="/manager/employees" />
            <StatCard label="Completion Rate" value={`${data.completionRate}%`} icon={<TrendingUp />} tone="success" />
            <StatCard label="Avg Quiz Score" value={`${data.avgScore}%`} icon={<Star />} tone="warn" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Completion Overview</CardTitle>
              <CardDescription>Team progress across all manuals</CardDescription>
            </CardHeader>
            <CardContent>
              {loading || !data ? (
                <Skeleton variant="card" className="h-64" />
              ) : (
                <CompletionChart data={data} />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest employee actions</CardDescription>
            </CardHeader>
            <CardContent>
              {loading || !data ? (
                <div className="space-y-3">
                  <Skeleton variant="text" count={4} />
                </div>
              ) : data.recentActivity?.length ? (
                <ActivityFeed items={data.recentActivity} />
              ) : (
                <EmptyState title="No recent activity" description="Employee actions will appear here." />
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="primary" fullWidth leftIcon={<FileText />} onClick={() => navigate('/manager/manuals/new')}>
                Upload PDF
              </Button>
              <Button variant="secondary" fullWidth leftIcon={<FileText />} onClick={() => navigate('/manager/manuals/new')}>
                New Manual
              </Button>
              <Button variant="ghost" fullWidth leftIcon={<Users />} onClick={() => navigate('/manager/employees')}>
                View Employees
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pending Signatures</CardTitle>
            </CardHeader>
            <CardContent>
              {loading || !data ? (
                <Skeleton variant="text" count={2} />
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="text-heading-2 text-ink">{Math.max(0, data.pendingSignatures)}</span>
                  <span className="text-body-sm text-muted">awaiting e-signature</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function timeOfDay() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}