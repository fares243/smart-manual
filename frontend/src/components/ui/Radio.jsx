import { forwardRef } from 'react'
import { cn } from '../../lib/utils'

export const Radio = forwardRef(function Radio({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      type="radio"
      className={cn(
        'h-4 w-4 appearance-none border-line',
        'text-brand focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-bg',
        'checked:border-brand checked:bg-brand',
        'transition-colors duration-fast',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
      {...props}
    />
  )
})

Radio.displayName = 'Radio'