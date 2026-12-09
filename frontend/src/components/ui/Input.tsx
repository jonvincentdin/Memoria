/**
 * ============================================================================
 * FILE: src/components/ui/Input.tsx
 * PURPOSE:
 *   Minimalist iOS-style form inputs (`Input`, `TextArea`) with clear labels,
 *   soft filled backgrounds, and Apple Blue focus rings.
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
        <label htmlFor={id} className="block text-[13px] font-medium text-[#1D1D1F]">
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(
          'w-full h-11 rounded-2xl bg-[#F5F5F7] border border-black/[0.06] px-4 text-[15px] text-[#1D1D1F]',
          'placeholder:text-[#86868B] transition-all duration-150',
          'focus:bg-white focus:border-[#0071E3] focus:outline-none focus:ring-4 focus:ring-[#0071E3]/15',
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
        <label htmlFor={id} className="block text-[13px] font-medium text-[#1D1D1F]">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={cn(
          'w-full rounded-2xl bg-[#F5F5F7] border border-black/[0.06] px-4 py-3 text-[15px] leading-relaxed text-[#1D1D1F]',
          'placeholder:text-[#86868B] transition-all duration-150 resize-y',
          'focus:bg-white focus:border-[#0071E3] focus:outline-none focus:ring-4 focus:ring-[#0071E3]/15',
          className,
        )}
        {...props}
      />
    </div>
  )
}
