/**
 * ============================================================================
 * FILE: src/components/library/TagManager.jsx
 * PURPOSE:
 *   Displays assigned tag pills for a study item and provides a compact popover
 *   to toggle existing tags or create new ones.
 * ============================================================================
 */

import { useState } from 'react'
import { Plus, Tag, X } from 'lucide-react'
import { cn } from '@/lib/format'

/**
 * Renders interactive tag chips and an inline tag-picker popover.
 */
export function TagManager({
  tags = [],
  allTagNames = [],
  onUpdateTags,
  onCreateTag,
  readOnly = false,
}) {
  const [open, setOpen] = useState(false)
  const [newTag, setNewTag] = useState('')
  const [saving, setSaving] = useState(false)

  async function toggleTag(name) {
    if (!onUpdateTags) return
    setSaving(true)
    try {
      const next = tags.includes(name)
        ? tags.filter((t) => t !== name)
        : [...tags, name]
      await onUpdateTags(next)
    } finally {
      setSaving(false)
    }
  }

  async function handleAddTag(event) {
    event.preventDefault()
    const clean = newTag.trim()
    if (!clean) return
    setSaving(true)
    try {
      await onCreateTag?.(clean)
      if (!tags.includes(clean)) {
        await onUpdateTags?.([...tags, clean])
      }
      setNewTag('')
    } finally {
      setSaving(false)
    }
  }

  const available = [...new Set([...allTagNames, ...tags])].sort((a, b) => a.localeCompare(b))

  return (
    <div className="relative flex flex-wrap items-center gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-full border border-line bg-surfaceMuted px-2.5 py-0.5 text-[12px] font-medium text-inkSoft"
        >
          <Tag className="h-3 w-3 text-accentDark" />
          <span>{tag}</span>
          {!readOnly && onUpdateTags && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void toggleTag(tag)}
              aria-label={`Remove tag ${tag}`}
              className="rounded-full p-0.5 hover:bg-surface hover:text-ink"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </span>
      ))}

      {!readOnly && onUpdateTags && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-full border border-dashed border-lineStrong px-2.5 py-0.5 text-[12px] font-medium text-inkSoft transition-colors hover:bg-surfaceMuted hover:text-ink"
          >
            <Plus className="h-3 w-3" />
            <span>Tag</span>
          </button>

          {open && (
            <div className="absolute left-0 z-20 mt-2 w-64 rounded-2xl border border-line bg-surface p-3 shadow-sheet animate-modal-enter space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-inkFaint">
                  Manage Tags
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full p-1 text-inkFaint hover:bg-surfaceMuted"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <form onSubmit={handleAddTag} className="flex gap-1.5">
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="New tag name…"
                  maxLength={32}
                  className="h-8 flex-1 rounded-xl border border-line bg-surfaceMuted/60 px-2.5 text-[13px] text-ink placeholder:text-inkFaint focus:border-accentDark focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={saving || !newTag.trim()}
                  className="rounded-xl bg-action px-3 text-[12px] font-medium text-actionForeground disabled:opacity-50"
                >
                  Add
                </button>
              </form>

              {available.length > 0 && (
                <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pt-1">
                  {available.map((name) => {
                    const selected = tags.includes(name)
                    return (
                      <button
                        key={name}
                        type="button"
                        disabled={saving}
                        onClick={() => void toggleTag(name)}
                        className={cn(
                          'rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors',
                          selected
                            ? 'bg-action text-actionForeground'
                            : 'bg-surfaceMuted text-inkSoft hover:text-ink',
                        )}
                      >
                        {name}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
