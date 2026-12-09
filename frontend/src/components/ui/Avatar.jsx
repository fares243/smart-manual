import { cn } from '../../lib/utils'
import { initials } from '../../lib/utils'

export function Avatar({
  src,
  alt,
  name,
  size = 'md',
  className,
  fallback,
  status,
  ...props
}) {
  const sizes = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl',
    '2xl': 'w-20 h-20 text-2xl',
  }

  const statusSizes = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
    xl: 'w-3.5 h-3.5',
    '2xl': 'w-4 h-4',
  }

  const statusColors = {
    online: 'bg-green-500',
    away: 'bg-warn',
    busy: 'bg-danger',
    offline: 'bg-muted',
  }

  const hasImage = src && !fallback

  return (
    <div className={cn('relative inline-flex shrink-0', className)} {...props}>
      {hasImage ? (
        <img
          src={src}
          alt={alt || name || 'Avatar'}
          className={cn('rounded-full object-cover', sizes[size])}
          onError={(e) => {
            e.currentTarget.style.display = 'none'
            e.currentTarget.nextElementSibling?.style.setProperty('display', 'flex')
          }}
        />
      ) : null}
      <div
        className={cn(
          'rounded-full bg-brand-soft text-brand-strong flex items-center justify-center font-medium',
          'overflow-hidden',
          sizes[size],
          hasImage && !fallback ? 'hidden' : 'flex'
        )}
        aria-hidden={hasImage && !fallback}
      >
        {name ? initials(name) : fallback || '?'}
      </div>

      {status && (
        <span
          className={cn(
            'absolute bottom-0 right-0 rounded-full border-2 border-surface',
            statusSizes[size],
            statusColors[status]
          )}
          aria-label={`Status: ${status}`}
        />
      )}
    </div>
  )
}

export function AvatarGroup({ children, max = 5, className, size = 'md', ...props }) {
  const kids = React.Children.toArray(children).slice(0, max)
  const remaining = React.Children.count(children) - max

  const overlaps = {
    xs: '-space-x-1',
    sm: '-space-x-1.5',
    md: '-space-x-2',
    lg: '-space-x-2.5',
    xl: '-space-x-3',
    '2xl': '-space-x-4',
  }

  return (
    <div className={cn('flex', overlaps[size], className)} {...props}>
      {kids.map((child, index) =>
        React.cloneElement(child, {
          key: child.key || index,
          size,
          className: cn('ring-2 ring-surface', child.props.className),
        })
      )}
      {remaining > 0 && (
        <div
          className={cn(
            'rounded-full bg-surface-2 text-muted flex items-center justify-center font-medium ring-2 ring-surface',
            sizes[size]
          )}
          aria-label={`${remaining} more`}
        >
          +{remaining}
        </div>
      )}
    </div>
  )
}

import React from 'react'