import { cn } from '../../lib/utils'

export function Skeleton({ className, variant = 'text', width, height, count, ...props }) {
  const baseStyles = 'skeleton animate-shimmer'

  const variants = {
    text: 'h-4 rounded',
    title: 'h-6 w-3/4 rounded',
    card: 'rounded-card',
    avatar: 'rounded-full',
    circle: 'rounded-full',
    button: 'h-10 rounded-input',
    input: 'h-10 rounded-input',
  }

  const renderSkeleton = (w, h, v) => (
    <div
      className={cn(baseStyles, variants[v], className)}
      style={{ width: w, height: h }}
      {...props}
    />
  )

  if (count && count > 1) {
    return (
      <div className={cn('space-y-3', className)}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="space-y-2">
            {variant === 'card' ? (
              <>
                <div className="aspect-video rounded-card skeleton animate-shimmer" />
                <div className="h-6 w-3/4 skeleton animate-shimmer" />
                <div className="h-4 w-1/2 skeleton animate-shimmer" />
                <div className="h-4 w-1/3 skeleton animate-shimmer" />
              </>
            ) : (
              renderSkeleton(width, height, variant)
            )}
          </div>
        ))}
      </div>
    )
  }

  return renderSkeleton(width, height, variant)
}