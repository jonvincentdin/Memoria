/**
 * ============================================================================
 * FILE: src/components/ui/Modal.tsx
 * PURPOSE:
 *   Frosted-backdrop Apple sheet dialog used for creating notes, reviewers,
 *   quizzes, and flashcards without leaving the current page.
 *
 * REACT CONCEPTS USED:
 *   - useEffect : Listens for the `Escape` key to dismiss the modal cleanly.
 * ============================================================================
 */

import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
}

/**
 * Renders a centered modal sheet with a blurred backdrop when `open` is true.
 */
export function Modal({ open, title, subtitle, onClose, children }: ModalProps) {
  // Close modal when user presses Escape
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-[28px] bg-white p-6 sm:p-8 shadow-sheet border border-black/[0.06]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 id="modal-title" className="text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-[14px] text-[#6E6E73]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#6E6E73] hover:bg-black/[0.09] hover:text-[#1D1D1F] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {children}
      </div>
    </div>
  )
}
