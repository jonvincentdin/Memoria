/**
 * ============================================================================
 * FILE: src/components/ui/Button.tsx
 * PURPOSE:
 *   Reusable Apple-style rounded pill button component.
 *   Supports `primary` (Apple Blue), `secondary` (soft neutral), `ghost`, and
 *   `danger` (Apple Red) variants, plus a built-in loading state.
 * ============================================================================
 */

import type { ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/format'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary: 'bg-[#0071E3] text-white hover:bg-[#0077ED] shadow-sm',
  secondary: 'bg-black/[0.05] text-[#1D1D1F] hover:bg-black/[0.09]',
  ghost: 'bg-transparent text-[#1D1D1F] hover:bg-black/[0.05]',
  danger: 'bg-[#FF3B30]/10 text-[#FF3B30] hover:bg-[#FF3B30]/15',
}

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-[14px]',
  lg: 'h-12 px-7 text-[15px]',
}

/**
 * Renders an accessible pill-shaped button with smooth hover and tap feedback.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-[-0.01em]',
        'transition-all duration-200 active:scale-[0.98]',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0071E3]/25',
        'disabled:opacity-50 disabled:pointer-events-none',
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}
