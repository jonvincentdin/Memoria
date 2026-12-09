import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { cn, excerpt, formatDate } from '../src/lib/format.js'

describe('format utilities', () => {
  it('cn merges class names and resolves conflicting Tailwind utilities', () => {
    const isHidden = false
    const merged = cn('px-2 py-1 text-sm', isHidden && 'hidden', 'px-4 font-medium')
    assert.equal(merged, 'py-1 text-sm px-4 font-medium')
  })

  it('formatDate returns "—" for null, undefined, or invalid dates and formats valid ISO timestamps', () => {
    assert.equal(formatDate(null), '—')
    assert.equal(formatDate(undefined), '—')
    assert.equal(formatDate(''), '—')
    assert.equal(formatDate('not-a-valid-date'), '—')

    assert.equal(formatDate('2026-12-09T10:30:00'), 'Dec 9, 2026')
  })

  it('excerpt strips Markdown syntax and Memoria directives and truncates with "…"', () => {
    const raw = [
      '# Mitosis Overview',
      ':::definition',
      '**Prophase** starts with `chromatin` condensation.',
      '> Key takeaway for *cell* division.',
      ':::',
    ].join('\n')

    const full = excerpt(raw, 200)
    assert.equal(
      full,
      'Mitosis Overview Prophase starts with chromatin condensation. Key takeaway for cell division.'
    )

    const shortened = excerpt(raw, 35)
    assert.equal(shortened.endsWith('…'), true)
    assert.equal(shortened, 'Mitosis Overview Prophase starts wi…')
  })
})
