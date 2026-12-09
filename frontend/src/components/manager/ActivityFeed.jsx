import { cn } from '@/lib/utils'
import { formatRelative } from '@/lib/utils'
import { CheckCircle2, Award, PenLine, AlertCircle } from 'lucide-react'

const icons = {
  signature: <Award className="h-4 w-4 text-brand" />,
  quiz: <CheckCircle2 className="h-4 w-4 text-info" />,
  section: <PenLine className="h-4 w-4 text-warn" />,
  default: <AlertCircle className="h-4 w-4 text-muted" />,
}

export function ActivityFeed({ items, maxItems = 6 }) {
  const displayItems = items.slice(0, maxItems)

  if (!displayItems.length) return null

  return (
    <div className="space-y-3">
      {displayItems.map((item, i) => (
        <div key={item.at + i} className="flex items-start gap-3 p-3 rounded-input hover:bg-surface-2 transition-colors">
          <div className="flex-shrink-0 mt-0.5 p-1.5 bg-brand-soft rounded-full">{icons[item.type] || icons.default}</div>
          <div className="flex-1 min-w-0">
            <p className="text-body-sm text-ink">{item.message}</p>
            <p className="text-xs text-muted mt-0.5">{formatRelative(item.at)}</p>
          </div>
        </div>
      ))}
    </div>
  )
}