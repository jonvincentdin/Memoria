/**
 * ============================================================================
 * FILE: src/components/editor/MarkdownEditor.jsx
 * PURPOSE:
 *   Zero-dependency Markdown + Memoria directive editor (`EDIT-01`) with:
 *   - Formatting toolbar (H1/H2/H3, bold, italic, code, quote, lists, link, table)
 *   - Memoria directive insert menu (definition, card, columns, details, warning, svg)
 *   - Write / Split / Preview modes powered by `MarkdownViewer`
 *   - Keyboard shortcuts (Ctrl/Cmd+B, Ctrl/Cmd+I, Tab indentation) + character/word count
 * ============================================================================
 */

import { useMemo, useRef, useState } from 'react'
import {
  Bold,
  Code,
  Columns,
  Eye,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Plus,
  Quote,
  SplitSquareHorizontal,
  Table,
  Type,
} from 'lucide-react'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { cn } from '@/lib/format'

const DIRECTIVE_TEMPLATES = [
  {
    label: 'Definition card',
    snippet: '\n:::definition{term="Key Term"}\nClear explanation of the concept.\n:::\n',
  },
  {
    label: 'Study card',
    snippet: '\n:::card{title="Card Title" subtitle="Summary"}\nMain takeaways here.\n:::\n',
  },
  {
    label: 'Two columns',
    snippet:
      '\n:::columns\n:::column\n**Left Side**\n- Point A\n:::\n:::column\n**Right Side**\n- Point B\n:::\n:::\n',
  },
  {
    label: 'Collapsible Q&A',
    snippet: '\n:::details{title="Practice Question — Click to reveal"}\nDetailed answer goes here.\n:::\n',
  },
  {
    label: 'Key concept callout',
    snippet: '\n:::key-concept{title="Key Concept"}\nImportant principle to remember.\n:::\n',
  },
  {
    label: 'Warning callout',
    snippet: '\n:::warning{title="Common Pitfall"}\nWatch out for this common mistake.\n:::\n',
  },
  {
    label: 'Inline SVG diagram',
    snippet:
      '\n:::svg{caption="Diagram Caption"}\n<svg width="260" height="80" viewBox="0 0 260 80" xmlns="http://www.w3.org/2000/svg">\n  <rect x="10" y="15" width="90" height="50" rx="10" fill="none" stroke="currentColor" stroke-width="2" />\n  <text x="55" y="45" text-anchor="middle" fill="currentColor" font-size="13">Input</text>\n  <line x1="100" y1="40" x2="150" y2="40" stroke="currentColor" stroke-width="2" />\n  <rect x="150" y="15" width="95" height="50" rx="10" fill="none" stroke="currentColor" stroke-width="2" />\n  <text x="198" y="45" text-anchor="middle" fill="currentColor" font-size="13">Output</text>\n</svg>\n:::\n',
  },
]

/**
 * Renders a Markdown + Memoria directive editor with live split preview.
 */
export function MarkdownEditor({
  value = '',
  onChange,
  placeholder = 'Write in Markdown or insert Memoria blocks…',
  minHeightClass = 'min-h-[360px]',
  maxLength,
  label,
  defaultMode = 'write',
  tableView = 'scroll',
}) {
  const textareaRef = useRef(null)
  const [mode, setMode] = useState(defaultMode)
  const [insertOpen, setInsertOpen] = useState(false)

  const stats = useMemo(() => {
    const trimmed = value.trim()
    const words = trimmed ? trimmed.split(/\s+/).length : 0
    return { words, chars: value.length }
  }, [value])

  function applyWrap(before, after = before, fallback = 'text') {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = value.slice(start, end) || fallback
    const next = value.slice(0, start) + before + selected + after + value.slice(end)
    onChange(next)

    requestAnimationFrame(() => {
      el.focus()
      const cursorStart = start + before.length
      el.setSelectionRange(cursorStart, cursorStart + selected.length)
    })
  }

  function applyLinePrefix(prefix) {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    const next = value.slice(0, lineStart) + prefix + value.slice(lineStart)
    onChange(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + prefix.length, start + prefix.length)
    })
  }

  function insertSnippet(snippet) {
    const el = textareaRef.current
    if (!el) {
      onChange(`${value}${snippet}`)
      setInsertOpen(false)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const next = value.slice(0, start) + snippet + value.slice(end)
    onChange(next)
    setInsertOpen(false)
    requestAnimationFrame(() => {
      el.focus()
      const pos = start + snippet.length
      el.setSelectionRange(pos, pos)
    })
  }

  function handleKeyDown(event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'b') {
      event.preventDefault()
      applyWrap('**', '**', 'bold text')
    } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'i') {
      event.preventDefault()
      applyWrap('*', '*', 'italic text')
    } else if (event.key === 'Tab') {
      event.preventDefault()
      insertSnippet('  ')
    }
  }

  const toolbarButtons = [
    { title: 'Heading 2', icon: Heading2, action: () => applyLinePrefix('## ') },
    { title: 'Bold (Ctrl+B)', icon: Bold, action: () => applyWrap('**', '**', 'bold') },
    { title: 'Italic (Ctrl+I)', icon: Italic, action: () => applyWrap('*', '*', 'italic') },
    { title: 'Inline Code', icon: Code, action: () => applyWrap('`', '`', 'code') },
    { title: 'Quote', icon: Quote, action: () => applyLinePrefix('> ') },
    { title: 'Bullet List', icon: List, action: () => applyLinePrefix('- ') },
    { title: 'Numbered List', icon: ListOrdered, action: () => applyLinePrefix('1. ') },
    { title: 'Link', icon: Link2, action: () => applyWrap('[', '](https://)', 'link text') },
    {
      title: 'Insert Table',
      icon: Table,
      action: () =>
        insertSnippet('\n| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |\n'),
    },
  ]

  return (
    <div className="space-y-2">
      {label && <p className="text-[13px] font-medium text-ink">{label}</p>}

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        {/* Editor Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surfaceMuted/60 px-3 py-2">
          <div className="flex flex-wrap items-center gap-1">
            {mode !== 'preview' && (
              <>
                {toolbarButtons.map(({ title, icon: Icon, action }) => (
                  <button
                    key={title}
                    type="button"
                    title={title}
                    aria-label={title}
                    onClick={action}
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-inkSoft transition-colors hover:bg-surface hover:text-ink"
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                ))}

                {/* Memoria Directive Insert Dropdown */}
                <div className="relative ml-1">
                  <button
                    type="button"
                    onClick={() => setInsertOpen((prev) => !prev)}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-[12px] font-medium text-ink transition-colors hover:bg-surfaceMuted"
                  >
                    <Plus className="h-3.5 w-3.5 text-action" />
                    <span>Insert Block</span>
                  </button>
                  {insertOpen && (
                    <div className="absolute left-0 z-20 mt-1.5 w-52 rounded-2xl border border-line bg-surface p-1.5 shadow-sheet animate-modal-enter">
                      {DIRECTIVE_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() => insertSnippet(tpl.snippet)}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] text-ink hover:bg-surfaceMuted"
                        >
                          <Columns className="h-3.5 w-3.5 text-inkSoft" />
                          <span>{tpl.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Write / Split / Preview Switcher */}
          <div className="flex items-center gap-1 rounded-xl bg-surface p-0.5 border border-line">
            {[
              { id: 'write', label: 'Write', icon: Type },
              { id: 'split', label: 'Split', icon: SplitSquareHorizontal },
              { id: 'preview', label: 'Preview', icon: Eye },
            ].map(({ id, label: tabLabel, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors',
                  mode === id
                    ? 'bg-action text-actionForeground'
                    : 'text-inkSoft hover:text-ink',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tabLabel}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Editor & Preview Panes */}
        <div
          className={cn(
            'grid',
            mode === 'split' ? 'lg:grid-cols-2 lg:divide-x lg:divide-line' : 'grid-cols-1',
          )}
        >
          {mode !== 'preview' && (
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              maxLength={maxLength}
              className={cn(
                'w-full resize-y bg-transparent p-4 font-mono text-[14px] leading-relaxed text-ink placeholder:text-inkFaint focus:outline-none',
                minHeightClass,
              )}
            />
          )}

          {mode !== 'write' && (
            <div className={cn('overflow-y-auto bg-paper/40 p-5', minHeightClass)}>
              {value.trim() ? (
                <MarkdownViewer content={value} tableView={tableView} />
              ) : (
                <p className="text-[14px] italic text-inkFaint">Nothing to preview yet.</p>
              )}
            </div>
          )}
        </div>

        {/* Footer Stats */}
        <div className="flex items-center justify-between border-t border-line bg-surfaceMuted/40 px-4 py-1.5 text-[12px] text-inkFaint">
          <span>Markdown & Memoria directives supported</span>
          <span>
            {stats.words} words · {stats.chars}
            {maxLength ? ` / ${maxLength}` : ''} chars
          </span>
        </div>
      </div>
    </div>
  )
}
