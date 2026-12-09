/**
 * ============================================================================
 * FILE: src/components/ui/Modal.tsx
 * PURPOSE:
 *   Frosted-backdrop modal sheet in Memoria's warm paper surface (`#FFFFF9`)
 *   rendered into `document.body` via React `createPortal` so it always covers
 *   the full viewport above sticky headers and scrolls cleanly on short screens.
 *
 * REACT CONCEPTS USED:
 *   - createPortal (react-dom) : Mounts modal outside transformed `<main>` ancestors.
 *   - useEffect                : Handles `Escape` key dismissal and locks body scroll.
 * ============================================================================
 */

import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
}

/**
 * Renders a full-viewport animated modal sheet with safe vertical scrolling.
 */
export function Modal({ open, title, subtitle, onClose, children }: ModalProps) {
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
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
      className="fixed inset-0 z-50 overflow-y-auto bg-[#16261C]/35 backdrop-blur-md animate-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
        <div
          className="w-full max-w-xl rounded-[28px] bg-[#FFFFF9] p-6 sm:p-8 shadow-sheet border border-[#DDE0D2] animate-modal-enter"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 id="modal-title" className="text-[22px] font-semibold tracking-[-0.02em] text-[#22312B]">
                {title}
              </h2>
              {subtitle && <p className="mt-1 text-[14px] text-[#515F53]">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFF0E4] text-[#515F53] transition-all duration-150 hover:bg-[#E4E7D5] hover:text-[#22312B] hover:scale-105 active:scale-90"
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
