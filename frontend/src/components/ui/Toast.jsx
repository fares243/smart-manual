import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../lib/utils'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'

const ToastContext = createContext(null)

const toastIcons = {
  success: <CheckCircle className="h-5 w-5 text-green-500" />,
  error: <AlertCircle className="h-5 w-5 text-danger" />,
  warning: <AlertTriangle className="h-5 w-5 text-warn" />,
  info: <Info className="h-5 w-5 text-info" />,
}

const toastStyles = {
  success: 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20',
  error: 'border-danger/20 dark:border-danger/20 bg-danger/10 dark:bg-danger/10',
  warning: 'border-warn/20 dark:border-warn/20 bg-warn/10 dark:bg-warn/10',
  info: 'border-info/20 dark:border-info/20 bg-info/10 dark:bg-info/10',
}

function ToastItem({ toast, onClose }) {
  const [isExiting, setIsExiting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExiting(true)
      setTimeout(() => onClose(toast.id), 200)
    }, toast.duration || 5000)
    return () => clearTimeout(timer)
  }, [toast, onClose])

  return (
    <div
      className={cn(
        'flex items-start gap-3 p-4 rounded-card border shadow-card',
        'animate-fade-up',
        isExiting && 'animate-out fade-out-100 slide-out-to-right-2 duration-200',
        toastStyles[toast.type]
      )}
      role="alert"
      aria-live="polite"
    >
      <div className="flex-shrink-0 mt-0.5">{toastIcons[toast.type]}</div>
      <div className="flex-1 min-w-0">
        {toast.title && <p className="font-medium text-ink">{toast.title}</p>}
        {toast.message && <p className="text-body-sm text-muted mt-0.5">{toast.message}</p>}
      </div>
      <button
        onClick={() => {
          setIsExiting(true)
          setTimeout(() => onClose(toast.id), 200)
        }}
        className="flex-shrink-0 p-1 rounded-input text-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

export function ToastProvider({ children, position = 'top-right' }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((toast) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2)
    const newToast = {
      id,
      type: 'info',
      duration: 5000,
      ...toast,
    }
    setToasts((prev) => [...prev, newToast])
    return id
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback((options) => {
    if (typeof options === 'string') {
      return addToast({ message: options })
    }
    return addToast(options)
  }, [addToast])

  // Convenience methods
  toast.success = (message, title) => addToast({ type: 'success', message, title })
  toast.error = (message, title) => addToast({ type: 'error', message, title })
  toast.warning = (message, title) => addToast({ type: 'warning', message, title })
  toast.info = (message, title) => addToast({ type: 'info', message, title })

  const value = { toast, toasts, removeToast }

  const positions = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'top-center': 'top-4 left-1/2 -translate-x-1/2',
    'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
  }

  const portalContent = (
    <div
      className={cn(
        'fixed z-toast flex flex-col gap-2 pointer-events-none',
        'w-full max-w-sm',
        positions[position]
      )}
      role="region"
      aria-label="Notifications"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onClose={removeToast} />
      ))}
    </div>
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined' && createPortal(portalContent, document.body)}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx.toast
}