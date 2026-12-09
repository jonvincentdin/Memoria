/**
 * ============================================================================
 * FILE: src/context/ToastContext.jsx
 * PURPOSE:
 *   Lightweight global toast notifications rendered via `createPortal` so
 *   saves, shares, copies, and errors give immediate non-blocking feedback.
 * ============================================================================
 */

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '@/lib/format'

const ToastContext = createContext(null)

const TONE_CLASSES = {
  success: 'border-success/30 bg-surface text-ink',
  error: 'border-danger/35 bg-surface text-danger',
  info: 'border-line bg-surface text-ink',
}

/**
 * Provides `showToast(message, tone)` across the entire app.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback(
    (message, tone = 'info', durationMs = 3400) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }])
      if (durationMs > 0) {
        setTimeout(() => {
          dismissToast(id)
        }, durationMs)
      }
      return id
    },
    [dismissToast],
  )

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined' &&
        toasts.length > 0 &&
        createPortal(
          <div
            aria-live="polite"
            className="pointer-events-none fixed bottom-20 right-4 z-[60] flex max-w-sm flex-col gap-2 md:bottom-6"
          >
            {toasts.map((toast) => {
              const Icon =
                toast.tone === 'success'
                  ? CheckCircle2
                  : toast.tone === 'error'
                    ? AlertCircle
                    : Info
              return (
                <div
                  key={toast.id}
                  role="status"
                  className={cn(
                    'pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-[13px] font-medium shadow-sheet animate-modal-enter',
                    TONE_CLASSES[toast.tone] || TONE_CLASSES.info,
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1 leading-snug">{toast.message}</span>
                  <button
                    type="button"
                    onClick={() => dismissToast(toast.id)}
                    aria-label="Dismiss notification"
                    className="rounded-full p-1 text-inkFaint transition-colors hover:bg-surfaceMuted hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )
            })}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used inside a <ToastProvider>.')
  }
  return ctx
}
