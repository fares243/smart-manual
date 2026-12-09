import { cn } from '../../lib/utils'

export function ProgressBar({ value, max = 100, className, size = 'md', showLabel = false, label, color = 'brand', ...props }) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100))

  const sizes = {
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-4',
    xl: 'h-6',
  }

  const colors = {
    brand: 'bg-brand',
    success: 'bg-green-500',
    warn: 'bg-warn',
    danger: 'bg-danger',
    info: 'bg-info',
  }

  return (
    <div className={cn('w-full', className)} {...props}>
      <div className={cn('relative overflow-hidden rounded-pill bg-surface-2', sizes[size])}>
        <div
          className={cn(
            'h-full rounded-pill transition-all duration-500 ease-out',
            colors[color]
          )}
          style={{ width: `${percentage}%` }}
          role="progressbar"
          aria-valuenow={Math.round(percentage)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label || `Progress: ${Math.round(percentage)}%`}
        />
      </div>
      {showLabel && (
        <div className="flex justify-between text-sm text-muted mt-1.5">
          <span>{label || 'Progress'}</span>
          <span className="font-mono tabular-nums">{Math.round(percentage)}%</span>
        </div>
      )}
    </div>
  )
}