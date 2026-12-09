/**
 * ============================================================================
 * FILE: src/components/ui/ErrorBanner.tsx
 * PURPOSE:
 *   Displays REST API errors returned by Spring Boot in Memoria's semantic
 *   danger palette (`#A83730`), with an optional Retry button.
 * ============================================================================
 */

import { AlertCircle } from 'lucide-react'
import { Button } from './Button'

interface ErrorBannerProps {
  message: string
  onRetry?: () => void
}

/**
 * Renders an inline error alert banner for failed API requests or form validation.
 */
export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#A83730]/[0.08] border border-[#A83730]/20 px-4 py-3 text-[14px] text-[#A83730]"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry} className="text-[#A83730] hover:bg-[#A83730]/10">
          Try Again
        </Button>
      )}
    </div>
  )
}
