/**
 * ============================================================================
 * FILE: src/pages/NotebooksPage.jsx
 * PURPOSE:
 *   Subject-grouped Notebooks page (`/notebooks`) powered by `BooksPage`.
 * ============================================================================
 */

import { BooksPage } from '@/pages/BooksPage'

/**
 * Renders Notebooks at `/notebooks`.
 */
export function NotebooksPage() {
  return <BooksPage kindFilter="NOTEBOOK" />
}
