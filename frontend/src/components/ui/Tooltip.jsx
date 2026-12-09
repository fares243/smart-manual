import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../lib/utils'

export function Tooltip({
  children,
  content,
  position = 'top',
  delay = 200,
  className,
  arrow = true,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const timeoutRef = useRef(null)
  const triggerRef = useRef(null)

  const show = () => {
    timeoutRef.current = setTimeout(() => setIsOpen(true), delay)
  }

  const hide = () => {
    clearTimeout(timeoutRef.current)
    setIsOpen(false)
  }

  const trigger = React.Children.only(children)
  const triggerProps = {
    ref: triggerRef,
    onMouseEnter: show,
    onMouseLeave: hide,
    onFocus: show,
    onBlur: hide,
    'aria-describedby': isOpen ? 'tooltip-content' : undefined,
  }

  if (!isOpen) return React.cloneElement(trigger, triggerProps)

  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  }

  const arrowPositions = {
    top: 'bottom-[-4px] left-1/2 -translate-x-1/2 rotate-45',
    bottom: 'top-[-4px] left-1/2 -translate-x-1/2 rotate-45',
    left: 'right-[-4px] top-1/2 -translate-y-1/2 rotate-45',
    right: 'left-[-4px] top-1/2 -translate-y-1/2 rotate-45',
  }

  const tooltipContent = (
    <div
      id="tooltip-content"
      role="tooltip"
      className={cn(
        'fixed z-tooltip px-3 py-1.5 text-xs font-medium text-white bg-ink rounded-input',
        'shadow-card whitespace-nowrap animate-fade-up',
        positions[position],
        className
      )}
      style={{ maxWidth: '300px' }}
    >
      {content}
      {arrow && (
        <div
          className={cn(
            'absolute w-2 h-2 bg-ink rotate-45',
            arrowPositions[position]
          )}
          aria-hidden="true"
        />
      )}
    </div>
  )

  return (
    <>
      {React.cloneElement(trigger, triggerProps)}
      {typeof document !== 'undefined' && createPortal(tooltipContent, document.body)}
    </>
  )
}

import React from 'react'