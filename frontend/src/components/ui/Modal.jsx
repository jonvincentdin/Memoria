/**
 * ============================================================================
 * FILE: src/components/ui/Modal.jsx
 * PURPOSE:
 *   Frosted-backdrop modal sheet rendered into `document.body` via `createPortal`
 *   so it always covers the full viewport above sticky headers and adapts to
 *   Light/Dark themes.
 * ============================================================================
 */

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/format'

const SIZE_CLASSES = {
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
}

/**
 * Renders a full-viewport animated modal sheet with safe vertical scrolling.
 */
export function Modal({ open, title, subtitle, size = 'md', onClose, children }) {
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-panel/45 backdrop-blur-md animate-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
        <div
          className={cn(
            'w-full rounded-[28px] bg-surface p-6 sm:p-8 shadow-sheet border border-line animate-modal-enter',
            SIZE_CLASSES[size] || SIZE_CLASSES.md,
          )}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 id="modal-title" className="text-[22px] font-semibold tracking-[-0.02em] text-ink">
                {title}
              </h2>
              {subtitle && <p className="mt-1 text-[14px] text-inkSoft">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surfaceMuted text-inkSoft transition-all duration-150 hover:bg-line/70 hover:text-ink hover:scale-105 active:scale-90"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {children}
        </div>
      </div>
    </div>,
    document.body,
  )
}
