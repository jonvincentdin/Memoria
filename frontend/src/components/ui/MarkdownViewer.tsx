/**
 * ============================================================================
 * FILE: src/components/ui/MarkdownViewer.tsx
 * PURPOSE:
 *   Clean, zero-dependency Markdown & Memoria directive renderer used in
 *   Read/Review mode on `ReviewerDetailPage` and `NoteDetailPage`.
 *
 *   Supports:
 *   - Standard Markdown: headings, paragraphs (preserving single line breaks),
 *     bold/italic/inline code, bullet lists (-, *, •), numbered lists, tables,
 *     blockquotes, code fences, and horizontal dividers.
 *   - Nested Memoria Directives (`:::...`):
 *     * `:::definition{term="..."}` — Styled definition card
 *     * `:::card{title="..." subtitle="..."}` — Elevated study card
 *     * `:::columns` + nested `:::column` — Responsive side-by-side grid
 *     * `:::details{title="..."}` — Interactive collapsible Q&A accordion
 *     * `:::key-concept`, `:::note`, `:::warning{title="..."}` — Callout cards
 *     * `:::svg{alt="..." caption="..."}` — Clean figure caption box
 * ============================================================================
 */

import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

/**
 * Parses `key="value"` attributes inside `{...}` on a Memoria directive header.
 * Example: `:::definition{term="Data Analytics"}` -> `{ term: "Data Analytics" }`.
 */
function parseDirectiveHeader(line: string): { kind: string; attrs: Record<string, string> } {
  const withoutColons = line.replace(/^:{3,}\s*/, '').trim()
  const match = /^([a-zA-Z0-9_-]+)(?:\{([^}]*)\})?/.exec(withoutColons)
  const kind = (match?.[1] || 'note').toLowerCase()
  const attrString = match?.[2] || ''

  const attrs: Record<string, string> = {}
  const attrPattern = /([a-zA-Z0-9_-]+)="([^"]*)"/g
  let attrMatch: RegExpExecArray | null
  while ((attrMatch = attrPattern.exec(attrString)) !== null) {
    attrs[attrMatch[1]] = attrMatch[2]
  }

  return { kind, attrs }
}

/**
 * Collects all lines inside a `:::directive` block, tracking nested `:::` depth
 * so nested containers like `:::columns` -> `:::column` close accurately.
 */
function collectDirectiveBody(lines: string[], startIndex: number): { body: string[]; nextIndex: number } {
  const body: string[] = []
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

/**
 * Splits a `:::columns` body into an array of individual `:::column` bodies.
 */
function extractColumns(lines: string[]): string[][] {
  const columns: string[][] = []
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

/**
 * Parses inline markdown syntax (`**bold**`, `*italic*`, `` `code` ``) into React nodes.
 */
function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={match.index} className="font-semibold text-[#22312B]">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={match.index}
          className="rounded-lg bg-[#EFF0E4] px-1.5 py-0.5 font-mono text-[0.88em] text-[#2B4837]"
        >
          {token.slice(1, -1)}
        </code>,
      )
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

/**
 * Recursively parses an array of Markdown lines into structured React elements.
 */
function renderBlocks(lines: string[], keyPrefix = 'b'): ReactNode[] {
  const elements: ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const trimmed = lines[i].trim()

    // Skip blank lines or stray closing ::: markers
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
                className="rounded-2xl border border-[#DDE0D2] bg-[#F7F7EF]/80 p-5"
              >
                {renderBlocks(colLines, `${blockKey}-c${colIdx}`)}
              </div>
            ))}
          </div>,
        )
      } else if (kind === 'definition') {
        elements.push(
          <div
            key={blockKey}
            className="my-4 rounded-2xl border border-[#496327]/20 bg-[#E9EFD0]/55 px-5 py-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#496327]">
              Definition
            </p>
            {attrs.term && (
              <p className="mt-1 text-[17px] font-semibold tracking-[-0.015em] text-[#22312B]">
                {attrs.term}
              </p>
            )}
            <div className="mt-1.5">{renderBlocks(body, blockKey)}</div>
          </div>,
        )
      } else if (kind === 'card') {
        elements.push(
          <div
            key={blockKey}
            className="my-4 rounded-2xl border border-[#DDE0D2] bg-[#F7F7EF]/70 px-5 py-4"
          >
            {attrs.title && (
              <p className="text-[16px] font-semibold tracking-[-0.015em] text-[#22312B]">
                {attrs.title}
              </p>
            )}
            {attrs.subtitle && (
              <p className="mt-0.5 text-[13px] font-medium text-[#496327]">{attrs.subtitle}</p>
            )}
            <div className="mt-2">{renderBlocks(body, blockKey)}</div>
          </div>,
        )
      } else if (kind === 'details') {
        elements.push(
          <details
            key={blockKey}
            className="group my-3 rounded-2xl border border-[#DDE0D2] bg-[#F7F7EF]/70 px-5 py-3.5 transition-colors open:bg-[#FFFFF9]"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-[#22312B]">
              <span>{attrs.title || 'Show Answer'}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-[#515F53] transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="mt-3 border-t border-[#DDE0D2] pt-3">
              {renderBlocks(body, blockKey)}
            </div>
          </details>,
        )
      } else if (kind === 'svg') {
        elements.push(
          <figure
            key={blockKey}
            className="my-5 rounded-2xl border border-[#DDE0D2] bg-[#EFF0E4]/50 px-5 py-4 text-center"
          >
            <p className="text-[13px] font-medium text-[#515F53]">
              {attrs.caption || attrs.alt || 'Diagram'}
            </p>
          </figure>,
        )
      } else if (kind === 'warning' || kind === 'caution') {
        elements.push(
          <div
            key={blockKey}
            className="my-5 rounded-2xl border border-[#8B581A]/20 bg-[#F2EADA]/70 px-5 py-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8B581A]">
              Warning
            </p>
            {attrs.title && (
              <p className="mt-1 text-[16px] font-semibold text-[#22312B]">{attrs.title}</p>
            )}
            <div className="mt-1.5">{renderBlocks(body, blockKey)}</div>
          </div>,
        )
      } else {
        // Default callout: :::note, :::key-concept, :::tip, etc.
        const label = kind.replace(/-/g, ' ')
        elements.push(
          <div
            key={blockKey}
            className="my-5 rounded-2xl border border-[#496327]/20 bg-[#E9EFD0]/60 px-5 py-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#496327]">
              {attrs.title || label}
            </p>
            <div className="mt-1.5">{renderBlocks(body, blockKey)}</div>
          </div>,
        )
      }

      i = nextIndex
      continue
    }

    // Fenced code block: ```
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      i++
      elements.push(
        <pre
          key={`${keyPrefix}-code-${i}`}
          className="my-5 overflow-x-auto rounded-2xl bg-[#243B2F] p-5 font-mono text-[13px] leading-relaxed text-[#FAFAF0]"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      )
      continue
    }

    // Horizontal divider: --- or ***
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      elements.push(<hr key={`${keyPrefix}-hr-${i}`} className="my-7 border-t border-[#DDE0D2]" />)
      i++
      continue
    }

    // Headings: # / ## / ### / ####
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed)
    if (headingMatch) {
      const level = headingMatch[1].length
      const text = headingMatch[2]
      if (level === 1) {
        elements.push(
          <h1
            key={`${keyPrefix}-h1-${i}`}
            className="mt-2 mb-4 font-display text-[30px] font-normal leading-tight tracking-[-0.025em] text-[#22312B]"
          >
            {renderInline(text)}
          </h1>,
        )
      } else if (level === 2) {
        elements.push(
          <h2
            key={`${keyPrefix}-h2-${i}`}
            className="mt-8 mb-3 text-[21px] font-semibold tracking-[-0.02em] text-[#22312B]"
          >
            {renderInline(text)}
          </h2>,
        )
      } else if (level === 3) {
        elements.push(
          <h3
            key={`${keyPrefix}-h3-${i}`}
            className="mt-6 mb-2 text-[17px] font-semibold tracking-[-0.015em] text-[#2B4837]"
          >
            {renderInline(text)}
          </h3>,
        )
      } else {
        elements.push(
          <h4 key={`${keyPrefix}-h4-${i}`} className="mt-5 mb-2 text-[15px] font-semibold text-[#22312B]">
            {renderInline(text)}
          </h4>,
        )
      }
      i++
      continue
    }

    // Markdown table: | a | b |
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim())
        i++
      }
      const parseRow = (row: string) =>
        row
          .slice(1, -1)
          .split('|')
          .map((cell) => cell.trim())
      const rows = tableLines
        .filter((r) => !parseRow(r).every((cell) => /^:?-{2,}:?$/.test(cell)))
        .map(parseRow)

      if (rows.length > 0) {
        const [header, ...body] = rows
        elements.push(
          <div key={`${keyPrefix}-table-${i}`} className="my-5 overflow-x-auto rounded-2xl border border-[#DDE0D2]">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead className="bg-[#EFF0E4]/80 text-[#22312B]">
                <tr>
                  {header.map((cell, idx) => (
                    <th key={idx} className="px-4 py-3 font-semibold border-b border-[#DDE0D2]">
                      {renderInline(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE0D2] bg-[#FFFFF9]">
                {body.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-3 text-[#22312B]/90">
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
      continue
    }

    // Blockquote: > text
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      elements.push(
        <blockquote
          key={`${keyPrefix}-quote-${i}`}
          className="my-4 border-l-[3px] border-[#496327] bg-[#EFF0E4]/50 rounded-r-2xl px-4 py-3 text-[15px] italic text-[#515F53]"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>,
      )
      continue
    }

    // Unordered list: - item, * item, or Unicode bullet (• / ◦ / ▪)
    if (/^([-*•◦▪])\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^([-*•◦▪])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([-*•◦▪])\s+/, ''))
        i++
      }
      elements.push(
        <ul
          key={`${keyPrefix}-ul-${i}`}
          className="my-3 list-disc space-y-2 pl-6 text-[15px] leading-relaxed text-[#22312B]"
        >
          {items.map((item, idx) => (
            <li key={idx} className="marker:text-[#496327]">
              {renderInline(item)}
            </li>
          ))}
        </ul>,
      )
      continue
    }

    // Ordered list: 1. item
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      elements.push(
        <ol
          key={`${keyPrefix}-ol-${i}`}
          className="my-3 list-decimal space-y-2 pl-6 text-[15px] leading-relaxed text-[#22312B]"
        >
          {items.map((item, idx) => (
            <li key={idx} className="marker:font-semibold marker:text-[#496327]">
              {renderInline(item)}
            </li>
          ))}
        </ol>,
      )
      continue
    }

    // Regular paragraph (preserves single line breaks for imported PDF/slide notes)
    const paraLines: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4}\s+|[-*•◦▪]\s+|\d+\.\s+|>|```|:{3,}|\||-{3,}|\*{3,})/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim())
      i++
    }
    elements.push(
      <p key={`${keyPrefix}-p-${i}`} className="my-2.5 text-[15px] leading-[1.75] text-[#22312B]/90">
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
export function MarkdownViewer({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  return <article className="max-w-none">{renderBlocks(lines)}</article>
}
