/**
 * ============================================================================
 * FILE: src/lib/format.ts
 * PURPOSE:
 *   Small utility helpers for className merging and human-readable date formatting.
 * ============================================================================
 */

import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merges Tailwind CSS classes safely without style conflicts.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/**
 * Formats an ISO timestamp returned by Spring Boot (`LocalDateTime`) into a
 * short, readable date like "Dec 9, 2026".
 */
export function formatDate(isoString?: string | null): string {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

/**
 * Truncates long preview text cleanly with an ellipsis.
 */
export function excerpt(text: string, maxLength = 140): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= maxLength) return clean
  return `${clean.slice(0, maxLength).trimEnd()}…`
}
