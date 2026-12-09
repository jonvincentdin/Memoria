/**
 * ============================================================================
 * FILE: src/components/ui/Input.tsx
 * PURPOSE:
 *   Minimalist rounded form inputs (`Input`, `TextArea`) in Memoria's warm
 *   paper/forest palette with olive focus rings.
 * ============================================================================
 */

import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/format'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
}

/**
 * Renders a labeled single-line text input.
 */
export function Input({ label, id, className, ...props }: InputProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-[13px] font-medium text-[#22312B]">
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(
          'w-full h-11 rounded-2xl bg-[#EFF0E4]/70 border border-[#DDE0D2] px-4 text-[15px] text-[#22312B]',
          'placeholder:text-[#636E5E] transition-all duration-150',
          'focus:bg-[#FFFFF9] focus:border-[#496327] focus:outline-none focus:ring-4 focus:ring-[#496327]/15',
          className,
        )}
        {...props}
      />
    </div>
  )
}

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
}

/**
 * Renders a labeled multi-line textarea for notes, reviewers, and flashcards.
 */
export function TextArea({ label, id, className, ...props }: TextAreaProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-[13px] font-medium text-[#22312B]">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={cn(
          'w-full rounded-2xl bg-[#EFF0E4]/70 border border-[#DDE0D2] px-4 py-3 text-[15px] leading-relaxed text-[#22312B]',
          'placeholder:text-[#636E5E] transition-all duration-150 resize-y',
          'focus:bg-[#FFFFF9] focus:border-[#496327] focus:outline-none focus:ring-4 focus:ring-[#496327]/15',
          className,
        )}
        {...props}
      />
    </div>
  )
}
