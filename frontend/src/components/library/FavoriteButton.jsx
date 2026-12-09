/**
 * ============================================================================
 * FILE: src/components/library/FavoriteButton.jsx
 * PURPOSE:
 *   Accessible star button to favorite/unfavorite a Note, Reviewer, or Quiz.
 * ============================================================================
 */

import { Star } from 'lucide-react'
import { cn } from '@/lib/format'

/**
 * Renders a tactile star toggle button.
 */
export function FavoriteButton({ active, onClick, className, label }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onClick?.()
      }}
      aria-pressed={active}
      aria-label={label || (active ? 'Remove from favorites' : 'Add to favorites')}
      title={active ? 'Remove from favorites' : 'Add to favorites'}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-150 active:scale-90',
        active
          ? 'border-warning/35 bg-bookSoft text-warning'
          : 'border-line bg-surfaceMuted/60 text-inkFaint hover:text-ink',
        className,
      )}
    >
      <Star className={cn('h-3.5 w-3.5', active && 'fill-current')} />
    </button>
  )
}
