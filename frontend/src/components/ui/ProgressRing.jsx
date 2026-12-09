import { cn } from '../../lib/utils'

export function ProgressRing({
  value,
  max = 100,
  size = 120,
  strokeWidth = 8,
  className,
  color = 'brand',
  showValue = true,
  children,
  ...props
}) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - percentage / 100)

  const colors = {
    brand: 'stroke-brand',
    success: 'stroke-green-500',
    warn: 'stroke-warn',
    danger: 'stroke-danger',
    info: 'stroke-info',
  }

  const trackColors = {
    brand: 'stroke-brand/20',
    success: 'stroke-green-500/20',
    warn: 'stroke-warn/20',
    danger: 'stroke-danger/20',
    info: 'stroke-info/20',
  }

  return (
    <div
      className={cn('inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      {...props}
    >
      <svg
        className="transform -rotate-90"
        width={size}
        height={size}
        role="img"
        aria-labelledby="progress-ring-title"
      >
        <title id="progress-ring-title">Progress ring showing {Math.round(percentage)}% completion</title>
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className={cn(trackColors[color])}
        />
        {/* Progress */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn('transition-all duration-700 ease-out', colors[color])}
          style={{ strokeDashoffset: offset }}
        />
      </svg>
      {(showValue || children) && (
        <div className="absolute flex flex-col items-center justify-center">
          {showValue && (
            <span className="text-heading-3 font-bold text-ink tabular-nums">
              {Math.round(percentage)}%
            </span>
          )}
          {children && (
            <span className="text-body-sm text-muted">{children}</span>
          )}
        </div>
      )}
    </div>
  )
}