/**
 * ============================================================================
 * FILE: src/components/ui/Card.tsx
 * PURPOSE:
 *   Elevated warm-paper surface card (`#FFFFF9`) with generous rounded corners,
 *   hairline `#DDE0D2` border, and springy hover-lift / click-press feedback.
 * ============================================================================
 */

import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/format'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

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
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-3xl bg-[#FFFFF9] border border-[#DDE0D2] shadow-card',
        'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
        interactive
          ? 'cursor-pointer hover:-translate-y-1 hover:border-[#B6BFAA] hover:shadow-card-hover active:translate-y-0 active:scale-[0.985]'
          : 'hover:border-[#CFD5C2]',
        PADDING_STYLES[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
