/**
 * ============================================================================
 * FILE: src/components/ui/Badge.tsx
 * PURPOSE:
 *   Soft tinted pill badge for statuses (Due, Mastered, Archived, Style tags).
 * ============================================================================
 */

import type { ReactNode } from 'react'
import { cn } from '@/lib/format'

export type BadgeTone = 'neutral' | 'blue' | 'green' | 'orange' | 'red'

const TONE_STYLES: Record<BadgeTone, string> = {
  neutral: 'bg-black/[0.05] text-[#6E6E73]',
  blue: 'bg-[#0071E3]/10 text-[#0071E3]',
  green: 'bg-[#34C759]/12 text-[#1E8E3E]',
  orange: 'bg-[#FF9500]/12 text-[#B25E00]',
  red: 'bg-[#FF3B30]/10 text-[#D70015]',
}

/**
 * Renders a compact rounded-full status pill.
 */
export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]',
        TONE_STYLES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
