import { forwardRef } from 'react'
import { cn } from '../../lib/utils'

export const Select = forwardRef(function Select({
  label,
  error,
  hint,
  options = [],
  placeholder = 'Select...',
  className,
  id,
  fullWidth = true,
  ...props
}, ref) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-')
  const errorId = error ? `${selectId}-error` : undefined
  const hintId = hint ? `${selectId}-hint` : undefined

  return (
    <div className={cn(fullWidth && 'w-full', className)}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-ink mb-1.5">
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        className={cn(
          'w-full bg-surface border border-line rounded-input appearance-none',
          'text-ink',
          'transition-colors duration-fast',
          'focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-0 focus:border-brand',
          'disabled:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-60',
          'error:border-danger focus:ring-danger focus:border-danger',
          'py-2 pl-3 pr-10',
          props.className
        )}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={cn(errorId, hintId) || undefined}
        {...props}
      >
        <option value="" disabled>{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger flex items-center gap-1" role="alert">
          <svg className="h-4 w-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-sm text-muted">{hint}</p>
      )}
    </div>
  )
})

Select.displayName = 'Select'