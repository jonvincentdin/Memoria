/**
 * ============================================================================
 * FILE: src/components/ui/Badge.jsx
 * PURPOSE:
 *   Soft tinted pill badge using Memoria's semantic theme tokens for statuses
 *   (Due, Mastered, Archived, Style tags, Permissions).
 * ============================================================================
 */

import { cn } from '@/lib/format'

const TONE_STYLES = {
  neutral: 'bg-surfaceMuted text-inkSoft',
  blue: 'bg-memorySoft text-memory',
  green: 'bg-accentSoft text-success',
  orange: 'bg-bookSoft text-warning',
  red: 'bg-danger/10 text-danger',
}

/**
 * Renders a compact rounded-full status pill.
 */
export function Badge({ tone = 'neutral', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]',
        TONE_STYLES[tone] || TONE_STYLES.neutral,
        className,
      )}
    >
      {children}
    </span>
  )
}
