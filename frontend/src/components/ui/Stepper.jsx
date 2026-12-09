import { cn } from '../../lib/utils'
import { Check, ChevronRight } from 'lucide-react'

export function Stepper({ steps, currentStep, className, orientation = 'horizontal', clickable = false, onStepClick }) {
  const isLast = (index) => index === steps.length - 1

  return (
    <div className={cn('relative', className)} role="navigation" aria-label="Progress steps">
      {/* Connecting line */}
      {orientation === 'horizontal' && steps.length > 1 && (
        <div className="absolute top-3 left-0 right-0 h-0.5 bg-line -z-10" aria-hidden="true">
          <div
            className="h-full bg-brand transition-all duration-500"
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
          />
        </div>
      )}

      <ol className={cn(orientation === 'horizontal' ? 'flex items-start' : 'space-y-6')}>
        {steps.map((step, index) => {
          const stepNumber = index + 1
          const isActive = stepNumber === currentStep
          const isCompleted = stepNumber < currentStep
          const isPending = stepNumber > currentStep

          const stepClasses = {
            horizontal: 'flex flex-col items-center flex-1 relative z-10',
            vertical: 'flex items-start gap-3 relative pl-8',
          }

          const circleClasses = {
            base: 'w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-300',
            completed: 'bg-brand text-white border-brand',
            active: 'bg-brand text-white border-brand ring-4 ring-brand/20',
            pending: 'bg-surface text-muted border-line',
          }

          const labelClasses = {
            horizontal: 'mt-2 text-center text-sm',
            vertical: 'flex-1 min-w-0',
          }

          return (
            <li key={step.id || stepNumber} className={stepClasses[orientation]}>
              <button
                type="button"
                onClick={() => clickable && onStepClick?.(stepNumber)}
                disabled={!clickable || isPending}
                className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium',
                  'transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                  'disabled:cursor-not-allowed',
                  isCompleted && circleClasses.completed,
                  isActive && circleClasses.active,
                  isPending && circleClasses.pending
                )}
                aria-current={isActive ? 'step' : undefined}
                aria-disabled={isPending || !clickable}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  stepNumber
                )}
              </button>

              <div className={cn(labelClasses[orientation])}>
                <p className={cn(
                  'font-medium transition-colors',
                  isCompleted && 'text-ink',
                  isActive && 'text-brand',
                  isPending && 'text-muted'
                )}>
                  {step.label}
                </p>
                {step.description && (
                  <p className={cn(
                    'text-sm mt-0.5 transition-colors',
                    isCompleted && 'text-muted',
                    isActive && 'text-muted',
                    isPending && 'text-muted/70'
                  )}>
                    {step.description}
                  </p>
                )}
              </div>

              {/* Vertical connecting line */}
              {orientation === 'vertical' && !isLast(index) && (
                <div
                  className="absolute left-2 top-8 bottom-0 w-0.5"
                  aria-hidden="true"
                >
                  <div
                    className="h-full bg-line"
                    style={{ height: isCompleted ? '100%' : '0%' }}
                  />
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}