/**
 * ============================================================================
 * FILE: src/components/ui/Input.jsx
 * PURPOSE:
 *   Minimalist rounded form inputs (`Input`, `TextArea`) in Memoria's semantic
 *   theme palette with olive focus rings.
 * ============================================================================
 */

import { cn } from '@/lib/format'

/**
 * Renders a labeled single-line text input.
 */
export function Input({ label, id, className, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-[13px] font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(
          'w-full h-11 rounded-2xl bg-surfaceMuted/70 border border-line px-4 text-[15px] text-ink',
          'placeholder:text-inkFaint transition-all duration-150',
          'focus:bg-surface focus:border-accentDark focus:outline-none focus:ring-4 focus:ring-accentDark/15',
          className,
        )}
        {...props}
      />
    </div>
  )
}

/**
 * Renders a labeled multi-line textarea for notes, reviewers, and flashcards.
 */
export function TextArea({ label, id, className, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-[13px] font-medium text-ink">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={cn(
          'w-full rounded-2xl bg-surfaceMuted/70 border border-line px-4 py-3 text-[15px] leading-relaxed text-ink',
          'placeholder:text-inkFaint transition-all duration-150 resize-y',
          'focus:bg-surface focus:border-accentDark focus:outline-none focus:ring-4 focus:ring-accentDark/15',
          className,
        )}
        {...props}
      />
    </div>
  )
}
