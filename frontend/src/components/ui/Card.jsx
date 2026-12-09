/**
 * ============================================================================
 * FILE: src/components/ui/Card.jsx
 * PURPOSE:
 *   Elevated surface card using semantic tokens (`bg-surface`, `border-line`)
 *   with generous rounded corners and springy hover-lift / click-press feedback.
 * ============================================================================
 */

import { cn } from '@/lib/format'

const PADDING_STYLES = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
}

/**
 * Renders a clean elevated card with optional hover-lift and tap compression.
 */
export function Card({
  interactive = false,
  padding = 'md',
  className,
  children,
  ...props
}) {
  return (
    <div
      className={cn(
        'rounded-3xl bg-surface border border-line shadow-card',
        'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
        interactive
          ? 'cursor-pointer hover:-translate-y-1 hover:border-lineStrong hover:shadow-card-hover active:translate-y-0 active:scale-[0.985]'
          : 'hover:border-lineStrong/70',
        PADDING_STYLES[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
