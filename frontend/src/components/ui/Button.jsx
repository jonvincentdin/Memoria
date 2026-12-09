/**
 * ============================================================================
 * FILE: src/components/ui/Button.jsx
 * PURPOSE:
 *   Reusable minimalist pill button styled with Memoria's semantic tokens.
 *   Includes springy hover lift and tactile click-down (`active:scale-[0.96]`).
 * ============================================================================
 */

import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/format'

const VARIANT_STYLES = {
  primary:
    'bg-action text-actionForeground shadow-sm hover:bg-actionHover hover:-translate-y-0.5 hover:shadow-md',
  secondary:
    'bg-surfaceMuted text-ink hover:bg-line/70 hover:-translate-y-0.5 hover:shadow-sm',
  ghost:
    'bg-transparent text-ink hover:bg-surfaceMuted',
  danger:
    'bg-danger/10 text-danger hover:bg-danger/20 hover:-translate-y-0.5',
}

const SIZE_STYLES = {
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-[14px]',
  lg: 'h-12 px-7 text-[15px]',
}

/**
 * Renders an accessible pill-shaped button with tactile hover and click motion.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-[-0.01em]',
        'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
        'active:translate-y-0 active:scale-[0.96]',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accentDark/25',
        'disabled:opacity-50 disabled:pointer-events-none',
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}
