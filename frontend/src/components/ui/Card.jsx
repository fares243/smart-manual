import { cn } from '../../lib/utils'

export function Card({ children, className, hover = false, padding = 'p-6', ...props }) {
  return (
    <div
      className={cn(
        'bg-surface rounded-card border border-line shadow-soft',
        hover && 'transition-all duration-normal hover:shadow-hover hover:-translate-y-0.5',
        padding,
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ children, className, ...props }) {
  return (
    <div className={cn('mb-4', className)} {...props}>
      {children}
    </div>
  )
}

export function CardTitle({ children, className, ...props }) {
  return (
    <h3 className={cn('text-heading-3 text-ink', className)} {...props}>
      {children}
    </h3>
  )
}

export function CardDescription({ children, className, ...props }) {
  return (
    <p className={cn('text-body-sm text-muted mt-1', className)} {...props}>
      {children}
    </p>
  )
}

export function CardContent({ children, className, ...props }) {
  return (
    <div className={cn(className)} {...props}>
      {children}
    </div>
  )
}

export function CardFooter({ children, className, ...props }) {
  return (
    <div className={cn('mt-4 pt-4 border-t border-line flex items-center gap-3', className)} {...props}>
      {children}
    </div>
  )
}