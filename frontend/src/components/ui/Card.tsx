/**
 * ============================================================================
 * FILE: src/components/ui/Card.tsx
 * PURPOSE:
 *   Apple-inspired elevated white card container with generous rounded corners,
 *   hairline border, and optional interactive hover lift.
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
 * Renders a clean white surface card used across dashboards, lists, and forms.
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
        'rounded-3xl bg-white border border-black/[0.06] shadow-card',
        interactive &&
          'transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 cursor-pointer',
        PADDING_STYLES[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
