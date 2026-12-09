import { forwardRef } from 'react'
import { cn } from '../../lib/utils'

export const Checkbox = forwardRef(function Checkbox({
  label,
  description,
  className,
  id,
  error,
  ...props
}, ref) {
  const checkboxId = id || label?.toLowerCase().replace(/\s+/g, '-')
  const errorId = error ? `${checkboxId}-error` : undefined

  return (
    <div className={cn('flex items-start gap-3', className)}>
      <input
        ref={ref}
        type="checkbox"
        id={checkboxId}
        className={cn(
          'mt-0.5 h-4 w-4 rounded border-line',
          'text-brand focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-bg',
          'checked:bg-brand checked:border-brand',
          'transition-colors duration-fast',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'error:border-danger',
          props.className
        )}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={errorId || undefined}
        {...props}
      />
      {(label || description) && (
        <div className="flex flex-col">
          {label && (
            <label htmlFor={checkboxId} className="text-sm text-ink cursor-pointer select-none">
              {label}
            </label>
          )}
          {description && (
            <p className="text-sm text-muted mt-0.5">{description}</p>
          )}
        </div>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger" role="alert">{error}</p>
      )}
    </div>
  )
})

Checkbox.displayName = 'Checkbox'