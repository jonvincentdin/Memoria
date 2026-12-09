/**
 * ============================================================================
 * FILE: src/components/ui/Brand.tsx
 * PURPOSE:
 *   Original Memoria brand mark (continuous-line `MemoryMark` SVG) and
 *   lowercase serif wordmark (`memoria.`), with subtle hover/click motion.
 * ============================================================================
 */

import { Link } from 'react-router-dom'
import { cn } from '@/lib/format'

/**
 * Renders Memoria's signature continuous-line vector mark.
 */
export function MemoryMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn('h-8 w-8 shrink-0 transition-transform duration-200 ease-out group-hover:scale-105', className)}
    >
      <path
        d="M6 26V13a6 6 0 0 1 12 0v10a4 4 0 0 1-8 0v-6a4 4 0 0 1 8 0v6a4 4 0 0 0 8 0V13a6 6 0 0 0-12 0v13"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="30" cy="27" r="2.5" fill="currentColor" />
    </svg>
  )
}

/**
 * Renders the Memoria logo + wordmark link with gentle press feedback.
 */
export function Brand({
  to = '/',
  compact = false,
  className,
}: {
  to?: string
  compact?: boolean
  className?: string
}) {
  return (
    <Link
      to={to}
      aria-label="Memoria home"
      className={cn(
        'group inline-flex items-center gap-2 text-[#22312B] transition-transform duration-150 active:scale-[0.97]',
        className,
      )}
    >
      <MemoryMark />
      <span
        className={cn(
          'font-display text-[1.55rem] leading-none tracking-[-0.055em]',
          compact && 'hidden sm:inline',
        )}
      >
        memoria<span className="text-[#496327]">.</span>
      </span>
    </Link>
  )
}
