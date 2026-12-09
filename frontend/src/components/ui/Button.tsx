/**
 * ============================================================================
 * FILE: src/components/ui/Button.tsx
 * PURPOSE:
 *   Reusable minimalist pill button styled in Memoria's forest/paper palette.
 *   Includes springy hover lift and tactile click-down (`active:scale-[0.96]`).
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
  primary:
    'bg-[#2B4837] text-[#FFFFF5] shadow-sm hover:bg-[#223B2C] hover:-translate-y-0.5 hover:shadow-md',
  secondary:
    'bg-[#EFF0E4] text-[#22312B] hover:bg-[#E4E7D5] hover:-translate-y-0.5 hover:shadow-sm',
  ghost:
    'bg-transparent text-[#22312B] hover:bg-[#EFF0E4]',
  danger:
    'bg-[#A83730]/10 text-[#A83730] hover:bg-[#A83730]/18 hover:-translate-y-0.5',
}

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-[14px]',
  lg: 'h-12 px-7 text-[15px]',
}

/**
 * Renders an accessible pill-shaped button with tactile hover and click motion.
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
        'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
        'active:translate-y-0 active:scale-[0.96]',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#496327]/25',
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
