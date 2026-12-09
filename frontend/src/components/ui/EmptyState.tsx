/**
 * ============================================================================
 * FILE: src/components/ui/EmptyState.tsx
 * PURPOSE:
 *   Clean, centered empty state displayed when a list (notes, reviewers, etc.)
 *   has no items yet, inviting the user to take the next action.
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
 * Renders a minimalist empty state inside a soft rounded container.
 */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl bg-white border border-black/[0.06] px-6 py-16 text-center shadow-card">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F5F7] text-[#6E6E73]">
        {icon}
      </div>
      <h3 className="text-[18px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-[#6E6E73]">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
