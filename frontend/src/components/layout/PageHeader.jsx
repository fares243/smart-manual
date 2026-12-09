import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'

export function PageHeader({
  title,
  subtitle,
  breadcrumbs = [],
  action,
  className,
}) {
  return (
    <div className={cn('mb-6 lg:mb-8', className)}>
      {breadcrumbs.length > 0 && (
        <nav className="flex items-center gap-2 text-sm text-muted mb-3" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, index) => (
            <span key={crumb.path || index} className="flex items-center gap-2">
              {index > 0 && <span className="text-muted/50">/</span>}
              {crumb.path ? (
                <a href={crumb.path} className="hover:text-ink transition-colors">{crumb.label}</a>
              ) : (
                <span className="text-ink font-medium">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-1 text-ink">{title}</h1>
          {subtitle && (
            <p className="text-body text-muted mt-1">{subtitle}</p>
          )}
        </div>

        {action && (
          <div className="flex items-center gap-2 sm:ml-4">
            {action}
          </div>
        )}
      </div>
    </div>
  )
}