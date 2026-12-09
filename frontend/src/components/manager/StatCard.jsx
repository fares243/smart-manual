import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/Card'
import { ChevronRight } from 'lucide-react'

export function StatCard({ label, value, icon, tone = 'brand', href }) {
  const tones = {
    brand: 'text-brand bg-brand-soft',
    info: 'text-info bg-info/10',
    success: 'text-green-500 bg-green-50 dark:bg-green-900/20',
    warn: 'text-warn bg-warn/10',
  }

  const content = (
    <Card className={cn('hover:shadow-hover hover:-translate-y-0.5 transition-all', href && 'cursor-pointer')}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-body-sm text-muted">{label}</p>
            <p className="text-heading-2 text-ink font-bold mt-1">{value}</p>
          </div>
          <div className={cn('p-3 rounded-full', tones[tone])}>{icon}</div>
        </div>
        {href && (
          <div className="flex items-center gap-1 text-body-sm text-muted mt-4">
            <span>View details</span>
            <ChevronRight className="h-4 w-4" />
          </div>
        )}
      </CardContent>
    </Card>
  )

  return href ? <Link to={href}>{content}</Link> : content
}