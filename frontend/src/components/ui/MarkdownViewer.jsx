/**
 * ============================================================================
 * FILE: src/components/ui/MarkdownViewer.jsx
 * PURPOSE:
 *   Zero-dependency Markdown & Memoria directive renderer (`EDIT-02`).
 *   Supports:
 *   - Standard Markdown: headings with anchor IDs, paragraphs (preserving line breaks),
 *     bold, italic, strikethrough, inline code, safe external/mailto links,
 *     inline/block math ($...$ / $$...$$), bullet & numbered lists, blockquotes,
 *     fenced code blocks with language badge + Copy button, horizontal rules,
 *     and tables with Scroll or stacked Cards view.
 *   - Nested Memoria Directives (`:::...`):
 *     `:::definition`, `:::card`, `:::columns` + `:::column`, `:::details`,
 *     `:::key-concept`, `:::note`, `:::warning`, and sanitized inline `:::svg`.
 * ============================================================================
 */

import { useState } from 'react'
import { Check, ChevronDown, Copy } from 'lucide-react'

function slugifyHeading(text, counts) {
  const base =
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'section'
  const prev = counts.get(base) || 0
  counts.set(base, prev + 1)
  return prev === 0 ? base : `${base}-${prev + 1}`
}

/**
 * Extracts H1-H4 headings with deterministic anchor IDs for Table of Contents.
 */
export function extractHeadings(content = '') {
  const lines = String(content).replace(/\r\n/g, '\n').split('\n')
  const headings = []
  const counts = new Map()
  let inCodeFence = false

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence
      continue
    }
    if (inCodeFence) continue

    const match = /^(#{1,4})\s+(.+)$/.exec(trimmed)
    if (match) {
      const cleanText = match[2].replace(/\*\*|\*|`|~~/g, '').trim()
      headings.push({
        id: slugifyHeading(cleanText, counts),
        level: match[1].length,
        text: cleanText,
      })
    }
  }
  return headings
}

/**
 * Strips raw markdown syntax for Read Aloud (TTS) and plain-text previews.
 */
export function stripMarkdownForSpeech(content = '') {
  return String(content)
    .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
    .replace(/^:{3,}.*$/gm, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/(\*\*|__|\*|_|~~|`|\$\$?)/g, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*•◦▪]\s+/gm, '')
    .replace(/\|/g, ' ')
    .replace(/\n{2,}/g, '. ')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseDirectiveHeader(line) {
  const withoutColons = line.replace(/^:{3,}\s*/, '').trim()
  const match = /^([a-zA-Z0-9_-]+)(?:\{([^}]*)\})?/.exec(withoutColons)
  const kind = (match?.[1] || 'note').toLowerCase()
  const attrString = match?.[2] || ''

  const attrs = {}
  const attrPattern = /([a-zA-Z0-9_-]+)="([^"]*)"/g
  let attrMatch
  while ((attrMatch = attrPattern.exec(attrString)) !== null) {
    attrs[attrMatch[1]] = attrMatch[2]
  }
  return { kind, attrs }
}

function collectDirectiveBody(lines, startIndex) {
  const body = []
  let depth = 1
  let i = startIndex + 1

  while (i < lines.length && depth > 0) {
    const trimmed = lines[i].trim()
    if (/^:{3,}\s*[a-zA-Z]/.test(trimmed)) {
      depth++
      body.push(lines[i])
    } else if (/^:{3,}$/.test(trimmed)) {
      depth--
      if (depth > 0) body.push(lines[i])
    } else {
      body.push(lines[i])
    }
    i++
  }
  return { body, nextIndex: i }
}

function extractColumns(lines) {
  const columns = []
  let i = 0
  while (i < lines.length) {
    const trimmed = lines[i].trim()
    if (/^:{3,}\s*column\b/i.test(trimmed)) {
      const { body, nextIndex } = collectDirectiveBody(lines, i)
      columns.push(body)
      i = nextIndex
    } else {
      i++
    }
  }
  return columns
}

function sanitizeSvgMarkup(raw) {
  const svgMatch = /<svg[\s\S]*?<\/svg>/i.exec(raw)
  if (!svgMatch) return null
  return svgMatch[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<(iframe|object|embed)[\s\S]*?<\/\1>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
}

function isSafeHref(href) {
  return /^(https?:\/\/|mailto:|#)/i.test(href.trim())
}

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1600)
      }).catch(() => {})
    }
  }

  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-line bg-panel text-panelForeground">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-panelForeground/70">
        <span>{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] normal-case text-panelForeground/80 transition-colors hover:bg-white/10 hover:text-panelForeground"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function renderInline(text) {
  const tokens = []
  const pattern = /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\$[^$\n]+\$|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/g
  let lastIndex = 0
  let match

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={match.index} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      tokens.push(
        <del key={match.index} className="text-inkFaint line-through">
          {token.slice(2, -2)}
        </del>,
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={match.index}
          className="rounded-lg bg-surfaceMuted px-1.5 py-0.5 font-mono text-[0.88em] text-action"
        >
          {token.slice(1, -1)}
        </code>,
      )
    } else if (token.startsWith('$') && token.endsWith('$')) {
      tokens.push(
        <span
          key={match.index}
          className="rounded-md bg-surfaceMuted/80 px-1.5 py-0.5 font-mono text-[0.9em] italic text-ink"
        >
          {token.slice(1, -1)}
        </span>,
      )
    } else if (token.startsWith('[') && token.includes('](')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token)
      if (linkMatch && isSafeHref(linkMatch[2])) {
        const href = linkMatch[2].trim()
        const external = /^https?:\/\//i.test(href)
        tokens.push(
          <a
            key={match.index}
            href={href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            className="font-medium text-accentDark underline decoration-accentDark/40 underline-offset-2 hover:decoration-accentDark"
          >
            {linkMatch[1]}
          </a>,
        )
      } else {
        tokens.push(token)
      }
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={match.index} className="italic">
          {token.slice(1, -1)}
        </em>,
      )
    }
    lastIndex = pattern.lastIndex
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex))
  }
  return tokens
}

function renderBlocks(lines, keyPrefix = 'b', options = {}) {
  const elements = []
  const headingCounts = options.headingCounts || new Map()
  const tableView = options.tableView || 'scroll'
  let i = 0

  while (i < lines.length) {
    const trimmed = lines[i].trim()

    if (!trimmed || /^:{3,}$/.test(trimmed)) {
      i++
      continue
    }

    // Memoria directive block: :::kind{attrs} ... :::
    if (/^:{3,}\s*[a-zA-Z]/.test(trimmed)) {
      const { kind, attrs } = parseDirectiveHeader(trimmed)
      const { body, nextIndex } = collectDirectiveBody(lines, i)
      const blockKey = `${keyPrefix}-dir-${i}`

      if (kind === 'columns') {
        const cols = extractColumns(body)
        elements.push(
          <div key={blockKey} className="my-5 grid gap-4 md:grid-cols-2">
            {cols.map((colLines, colIdx) => (
              <div
                key={`${blockKey}-col-${colIdx}`}
                className="rounded-2xl border border-line bg-paper/80 p-5"
              >
                {renderBlocks(colLines, `${blockKey}-c${colIdx}`, options)}
              </div>
            ))}
          </div>,
        )
      } else if (kind === 'definition') {
        elements.push(
          <div
            key={blockKey}
            className="my-4 rounded-2xl border border-accentDark/25 bg-accentSoft/60 px-5 py-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accentDark">
              Definition
            </p>
            {attrs.term && (
              <p className="mt-1 text-[17px] font-semibold tracking-[-0.015em] text-ink">
                {attrs.term}
              </p>
            )}
            <div className="mt-1.5">{renderBlocks(body, blockKey, options)}</div>
          </div>,
        )
      } else if (kind === 'card') {
        elements.push(
          <div
            key={blockKey}
            className="my-4 rounded-2xl border border-line bg-paper/75 px-5 py-4"
          >
            {attrs.title && (
              <p className="text-[16px] font-semibold tracking-[-0.015em] text-ink">
                {attrs.title}
              </p>
            )}
            {attrs.subtitle && (
              <p className="mt-0.5 text-[13px] font-medium text-accentDark">{attrs.subtitle}</p>
            )}
            <div className="mt-2">{renderBlocks(body, blockKey, options)}</div>
          </div>,
        )
      } else if (kind === 'details') {
        elements.push(
          <details
            key={blockKey}
            className="group my-3 rounded-2xl border border-line bg-paper/75 px-5 py-3.5 transition-colors open:bg-surface"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-ink">
              <span>{attrs.title || 'Show Answer'}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-inkSoft transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="mt-3 border-t border-line pt-3">
              {renderBlocks(body, blockKey, options)}
            </div>
          </details>,
        )
      } else if (kind === 'svg') {
        const sanitizedSvg = sanitizeSvgMarkup(body.join('\n'))
        elements.push(
          <figure
            key={blockKey}
            className="my-5 rounded-2xl border border-line bg-surfaceMuted/50 px-5 py-4 text-center"
          >
            {sanitizedSvg ? (
              <div
                className="mx-auto flex max-w-full justify-center overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
              />
            ) : null}
            {(attrs.caption || attrs.alt || !sanitizedSvg) && (
              <figcaption className="mt-2 text-[13px] font-medium text-inkSoft">
                {attrs.caption || attrs.alt || 'Diagram'}
              </figcaption>
            )}
          </figure>,
        )
      } else if (kind === 'warning' || kind === 'caution') {
        elements.push(
          <div
            key={blockKey}
            className="my-5 rounded-2xl border border-warning/25 bg-bookSoft/70 px-5 py-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-warning">
              Warning
            </p>
            {attrs.title && (
              <p className="mt-1 text-[16px] font-semibold text-ink">{attrs.title}</p>
            )}
            <div className="mt-1.5">{renderBlocks(body, blockKey, options)}</div>
          </div>,
        )
      } else {
        const label = kind.replace(/-/g, ' ')
        elements.push(
          <div
            key={blockKey}
            className="my-5 rounded-2xl border border-accentDark/25 bg-accentSoft/60 px-5 py-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accentDark">
              {attrs.title || label}
            </p>
            <div className="mt-1.5">{renderBlocks(body, blockKey, options)}</div>
          </div>,
        )
      }

      i = nextIndex
      continue
    }

    // Block math: $$ ... $$
    if (trimmed.startsWith('$$')) {
      const mathLines = []
      if (trimmed.length > 2 && trimmed.endsWith('$$')) {
        mathLines.push(trimmed.slice(2, -2).trim())
        i++
      } else {
        i++
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          mathLines.push(lines[i])
          i++
        }
        if (i < lines.length) {
          const closing = lines[i].trim().slice(0, -2).trim()
          if (closing) mathLines.push(closing)
          i++
        }
      }
      elements.push(
        <div
          key={`${keyPrefix}-math-${i}`}
          className="my-4 overflow-x-auto rounded-2xl border border-line bg-surfaceMuted/60 px-5 py-3.5 text-center font-mono text-[14px] text-ink"
        >
          {mathLines.join('\n')}
        </div>,
      )
      continue
    }

    // Fenced code block: ```lang
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim()
      const codeLines = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      i++
      elements.push(
        <CodeBlock
          key={`${keyPrefix}-code-${i}`}
          language={language}
          code={codeLines.join('\n')}
        />,
      )
      continue
    }

    // Horizontal divider: --- or ***
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      elements.push(<hr key={`${keyPrefix}-hr-${i}`} className="my-7 border-t border-line" />)
      i++
      continue
    }

    // Headings: # / ## / ### / ####
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed)
    if (headingMatch) {
      const level = headingMatch[1].length
      const text = headingMatch[2]
      const cleanText = text.replace(/\*\*|\*|`|~~/g, '').trim()
      const headingId = slugifyHeading(cleanText, headingCounts)

      if (level === 1) {
        elements.push(
          <h1
            id={headingId}
            key={`${keyPrefix}-h1-${i}`}
            className="scroll-mt-24 mt-2 mb-4 font-display text-[30px] font-normal leading-tight tracking-[-0.025em] text-ink"
          >
            {renderInline(text)}
          </h1>,
        )
      } else if (level === 2) {
        elements.push(
          <h2
            id={headingId}
            key={`${keyPrefix}-h2-${i}`}
            className="scroll-mt-24 mt-8 mb-3 text-[21px] font-semibold tracking-[-0.02em] text-ink"
          >
            {renderInline(text)}
          </h2>,
        )
      } else if (level === 3) {
        elements.push(
          <h3
            id={headingId}
            key={`${keyPrefix}-h3-${i}`}
            className="scroll-mt-24 mt-6 mb-2 text-[17px] font-semibold tracking-[-0.015em] text-action"
          >
            {renderInline(text)}
          </h3>,
        )
      } else {
        elements.push(
          <h4
            id={headingId}
            key={`${keyPrefix}-h4-${i}`}
            className="scroll-mt-24 mt-5 mb-2 text-[15px] font-semibold text-ink"
          >
            {renderInline(text)}
          </h4>,
        )
      }
      i++
      continue
    }

    // Markdown table: | a | b |
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines = []
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim())
        i++
      }
      const parseRow = (row) =>
        row
          .slice(1, -1)
          .split('|')
          .map((cell) => cell.trim())
      const rows = tableLines
        .filter((r) => !parseRow(r).every((cell) => /^:?-{2,}:?$/.test(cell)))
        .map(parseRow)

      if (rows.length > 0) {
        const [header, ...body] = rows
        if (tableView === 'cards') {
          elements.push(
            <div key={`${keyPrefix}-table-cards-${i}`} className="my-5 grid gap-3 sm:grid-cols-2">
              {body.map((row, rIdx) => (
                <div
                  key={rIdx}
                  className="rounded-2xl border border-line bg-surface p-4 space-y-2 shadow-card"
                >
                  {header.map((colTitle, cIdx) => (
                    <div key={cIdx}>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-inkFaint">
                        {renderInline(colTitle)}
                      </p>
                      <p className="text-[14px] text-ink">{renderInline(row[cIdx] || '—')}</p>
                    </div>
                  ))}
                </div>
              ))}
            </div>,
          )
        } else {
          elements.push(
            <div key={`${keyPrefix}-table-${i}`} className="my-5 overflow-x-auto rounded-2xl border border-line">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead className="bg-surfaceMuted/80 text-ink">
                  <tr>
                    {header.map((cell, idx) => (
                      <th key={idx} className="border-b border-line px-4 py-3 font-semibold">
                        {renderInline(cell)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-surface">
                  {body.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-4 py-3 text-ink/90">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>,
          )
        }
      }
      continue
    }

    // Blockquote: > text
    if (trimmed.startsWith('>')) {
      const quoteLines = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      elements.push(
        <blockquote
          key={`${keyPrefix}-quote-${i}`}
          className="my-4 rounded-r-2xl border-l-[3px] border-accentDark bg-surfaceMuted/50 px-4 py-3 text-[15px] italic text-inkSoft"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>,
      )
      continue
    }

    // Unordered list: - item, * item, or Unicode bullet
    if (/^([-*•◦▪])\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^([-*•◦▪])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([-*•◦▪])\s+/, ''))
        i++
      }
      elements.push(
        <ul
          key={`${keyPrefix}-ul-${i}`}
          className="my-3 list-disc space-y-2 pl-6 text-[15px] leading-relaxed text-ink"
        >
          {items.map((item, idx) => (
            <li key={idx} className="marker:text-accentDark">
              {renderInline(item)}
            </li>
          ))}
        </ul>,
      )
      continue
    }

    // Ordered list: 1. item
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      elements.push(
        <ol
          key={`${keyPrefix}-ol-${i}`}
          className="my-3 list-decimal space-y-2 pl-6 text-[15px] leading-relaxed text-ink"
        >
          {items.map((item, idx) => (
            <li key={idx} className="marker:font-semibold marker:text-accentDark">
              {renderInline(item)}
            </li>
          ))}
        </ol>,
      )
      continue
    }

    // Regular paragraph (preserves single line breaks for imported PDF/slide notes)
    const paraLines = []
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4}\s+|[-*•◦▪]\s+|\d+\.\s+|>|```|\$\$|:{3,}|\||-{3,}|\*{3,})/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim())
      i++
    }
    elements.push(
      <p key={`${keyPrefix}-p-${i}`} className="my-2.5 text-[15px] leading-[1.75] text-ink/90">
        {paraLines.map((paraLine, idx) => (
          <span key={idx}>
            {renderInline(paraLine)}
            {idx < paraLines.length - 1 && <br />}
          </span>
        ))}
      </p>,
    )
  }

  return elements
}

/**
 * Renders full Markdown + Memoria study-guide directives cleanly.
 */
export function MarkdownViewer({ content = '', tableView = 'scroll' }) {
  const lines = String(content).replace(/\r\n/g, '\n').split('\n')
  const headingCounts = new Map()
  return <article className="max-w-none">{renderBlocks(lines, 'b', { headingCounts, tableView })}</article>
}
