/**
 * ============================================================================
 * FILE: src/components/ui/Badge.jsx
 * PURPOSE:
 *   Soft tinted pill badge using Memoria's semantic forest/sage/amber/terracotta
 *   palette for statuses (Due, Mastered, Archived, Style tags).
 * ============================================================================
 */

import { cn } from '@/lib/format'

const TONE_STYLES = {
  neutral: 'bg-[#EFF0E4] text-[#515F53]',
  blue: 'bg-[#E8EEF1] text-[#4A5D74]',
  green: 'bg-[#E9EFD0] text-[#286B44]',
  orange: 'bg-[#F2EADA] text-[#8B581A]',
  red: 'bg-[#A83730]/10 text-[#A83730]',
}

/**
 * Renders a compact rounded-full status pill.
 */
export function Badge({
  tone = 'neutral',
  className,
  children,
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
