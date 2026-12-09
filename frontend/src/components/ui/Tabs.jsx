import { useState, useRef, useEffect } from 'react'
import { cn } from '../../lib/utils'

export function Tabs({ defaultValue, value, onChange, children, className, variant = 'line' }) {
  const [activeTab, setActiveTab] = useState(defaultValue)
  const isControlled = value !== undefined
  const currentValue = isControlled ? value : activeTab

  const handleTabClick = (tabValue) => {
    if (!isControlled) setActiveTab(tabValue)
    onChange?.(tabValue)
  }

  const tabs = []
  const panels = []

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return
    if (child.type === TabList) {
      tabs.push(child)
    } else if (child.type === TabPanel) {
      panels.push(child)
    }
  })

  return (
    <div className={cn(className)} data-tabs>
      {React.Children.map(tabs, (child) =>
        React.cloneElement(child, {
          activeValue: currentValue,
          onTabClick: handleTabClick,
          variant,
        })
      )}
      {React.Children.map(panels, (child) =>
        React.cloneElement(child, { activeValue: currentValue })
      )}
    </div>
  )
}

function TabList({ children, activeValue, onTabClick, variant, className }) {
  const variants = {
    line: 'border-b border-line',
    enclosed: 'bg-surface-2 rounded-input p-1',
    soft: '',
  }

  return (
    <div
      role="tablist"
      aria-orientation="horizontal"
      className={cn('flex gap-1', variants[variant], className)}
    >
      {React.Children.map(children, (child) =>
        React.cloneElement(child, { activeValue, onTabClick })
      )}
    </div>
  )
}

function Tab({ value, children, disabled, className, activeValue, onTabClick, variant }) {
  const isActive = activeValue === value
  const isDisabled = disabled

  const variants = {
    line: isActive
      ? 'text-brand border-b-2 border-brand -mb-px'
      : 'text-muted hover:text-ink',
    enclosed: isActive
      ? 'bg-surface text-ink shadow-soft'
      : 'text-muted hover:text-ink',
    soft: isActive
      ? 'bg-brand-soft text-brand-strong'
      : 'text-muted hover:text-ink',
  }

  return (
    <button
      role="tab"
      aria-selected={isActive}
      aria-disabled={isDisabled}
      id={`tab-${value}`}
      aria-controls={`panel-${value}`}
      tabIndex={isActive ? 0 : -1}
      onClick={() => !isDisabled && onTabClick(value)}
      disabled={isDisabled}
      className={cn(
        'px-4 py-2.5 text-sm font-medium rounded-t-input',
        'transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        className
      )}
    >
      {children}
    </button>
  )
}

function TabPanel({ value, children, className, activeValue }) {
  const isActive = activeValue === value

  if (!isActive) return null

  return (
    <div
      role="tabpanel"
      id={`panel-${value}`}
      aria-labelledby={`tab-${value}`}
      className={cn('animate-fade-up', className)}
      tabIndex={0}
    >
      {children}
    </div>
  )
}

Tabs.TabList = TabList
Tabs.Tab = Tab
Tabs.TabPanel = TabPanel

// Need React for isValidElement
import React from 'react'