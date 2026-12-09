/**
 * ============================================================================
 * FILE: src/components/ui/EmptyState.tsx
 * PURPOSE:
 *   Clean, centered empty state displayed when a list has no items yet.
 * ============================================================================
 */

import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}

/**
 * Renders a minimalist empty state inside a warm-paper rounded container.
 */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl bg-[#FFFFF9] border border-[#DDE0D2] px-6 py-16 text-center shadow-card">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E9EFD0] text-[#2B4837]">
        {icon}
      </div>
      <h3 className="text-[18px] font-semibold tracking-[-0.015em] text-[#22312B]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-[#515F53]">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
