import { useEffect } from 'react'
import { cn } from '../../lib/utils'
import { Modal } from './Modal'
import { Button } from './Button'
import { X } from 'lucide-react'

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm',
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  loading = false,
  className,
}) {
  const handleConfirm = async () => {
    if (onConfirm) {
      await onConfirm()
    }
    onClose()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') onClose()
    if (e.key === 'Enter' && !loading) handleConfirm()
  }

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      showClose={false}
      closeOnOverlay={false}
      closeOnEscape={true}
      className={className}
      footer={
        <div className="flex w-full justify-end gap-3">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={loading}
            fullWidth={false}
          >
            {cancelText}
          </Button>
          <Button
            variant={variant}
            onClick={handleConfirm}
            loading={loading}
            fullWidth={false}
          >
            {confirmText}
          </Button>
        </div>
      }
    />
  )
}