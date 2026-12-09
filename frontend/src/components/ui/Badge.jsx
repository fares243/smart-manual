import { cn } from '../../lib/utils'

const toneStyles = {
  default: 'bg-brand-soft text-brand-strong border-brand-soft/50',
  success: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800',
  warn: 'bg-warn/10 text-warn border-warn/20',
  danger: 'bg-danger/10 text-danger border-danger/20',
  info: 'bg-info/10 text-info border-info/20',
  neutral: 'bg-surface-2 text-muted border-line',
}

export function Badge({ children, tone = 'default', className, size = 'md', dot = false, ...props }) {
  const sizes = {
    sm: 'px-2 py-0.5 text-xs gap-1',
    md: 'px-2.5 py-1 text-sm gap-1.5',
    lg: 'px-3 py-1.5 text-base gap-2',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-pill border',
        'transition-colors duration-fast',
        toneStyles[tone],
        sizes[size],
        className
      )}
      {...props}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full', tone === 'default' && 'bg-brand', tone === 'success' && 'bg-green-500', tone === 'warn' && 'bg-warn', tone === 'danger' && 'bg-danger', tone === 'info' && 'bg-info', tone === 'neutral' && 'bg-muted')} aria-hidden="true" />}
      {children}
    </span>
  )
}