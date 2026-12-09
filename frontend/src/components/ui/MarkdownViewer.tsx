/**
 * ============================================================================
 * FILE: src/components/ui/MarkdownViewer.tsx
 * PURPOSE:
 *   Lightweight, zero-dependency Markdown & Memoria callout renderer used in
 *   Read/Review mode on `ReviewerDetailPage` and `NoteDetailPage`.
 *   Renders headings, paragraphs, bold/italic/code, bullet & numbered lists,
 *   blockquotes, tables, horizontal rules, code fences, and `:::note` callouts.
 * ============================================================================
 */

import type { ReactNode } from 'react'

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
 * Splits raw Markdown text into structured blocks and renders them in a calm,
 * readable study-guide layout.
 */
export function MarkdownViewer({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const elements: ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    // Skip blank lines
    if (!trimmed) {
      i++
      continue
    }

    // Callout container: :::note / :::tip / :::warning ... :::
    if (trimmed.startsWith(':::')) {
      const kind = trimmed.slice(3).trim().toLowerCase() || 'note'
      const bodyLines: string[] = []
      i++
      while (i < lines.length && lines[i].trim() !== ':::') {
        bodyLines.push(lines[i])
        i++
      }
      i++ // consume closing :::
      const label = kind.charAt(0).toUpperCase() + kind.slice(1)
      const isWarning = kind === 'warning' || kind === 'caution'
      elements.push(
        <div
          key={`callout-${i}`}
          className={
            isWarning
              ? 'my-5 rounded-2xl border border-[#8B581A]/20 bg-[#F2EADA]/70 px-5 py-4 text-[15px] leading-relaxed text-[#22312B]'
              : 'my-5 rounded-2xl border border-[#496327]/20 bg-[#E9EFD0]/65 px-5 py-4 text-[15px] leading-relaxed text-[#22312B]'
          }
        >
          <p className="mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#496327]">
            {label}
          </p>
          <div className="space-y-1.5">
            {bodyLines
              .filter((l) => l.trim().length > 0)
              .map((l, idx) => (
                <p key={idx}>{renderInline(l.trim())}</p>
              ))}
          </div>
        </div>,
      )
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
      i++ // consume closing ```
      elements.push(
        <pre
          key={`code-${i}`}
          className="my-5 overflow-x-auto rounded-2xl bg-[#243B2F] p-5 font-mono text-[13px] leading-relaxed text-[#FAFAF0]"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      )
      continue
    }

    // Horizontal divider: --- or ***
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      elements.push(<hr key={`hr-${i}`} className="my-7 border-t border-[#DDE0D2]" />)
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
            key={`h1-${i}`}
            className="mt-2 mb-4 font-display text-[30px] font-normal leading-tight tracking-[-0.025em] text-[#22312B]"
          >
            {renderInline(text)}
          </h1>,
        )
      } else if (level === 2) {
        elements.push(
          <h2
            key={`h2-${i}`}
            className="mt-8 mb-3 text-[21px] font-semibold tracking-[-0.02em] text-[#22312B]"
          >
            {renderInline(text)}
          </h2>,
        )
      } else if (level === 3) {
        elements.push(
          <h3
            key={`h3-${i}`}
            className="mt-6 mb-2 text-[17px] font-semibold tracking-[-0.015em] text-[#2B4837]"
          >
            {renderInline(text)}
          </h3>,
        )
      } else {
        elements.push(
          <h4 key={`h4-${i}`} className="mt-5 mb-2 text-[15px] font-semibold text-[#22312B]">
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
        .filter((r) => !/^\|[\s:-]+\|$/.test(r.replace(/\|/g, '|')))
        .filter((r) => !parseRow(r).every((cell) => /^:?-{2,}:?$/.test(cell)))
        .map(parseRow)

      if (rows.length > 0) {
        const [header, ...body] = rows
        elements.push(
          <div key={`table-${i}`} className="my-5 overflow-x-auto rounded-2xl border border-[#DDE0D2]">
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
          key={`quote-${i}`}
          className="my-4 border-l-[3px] border-[#496327] bg-[#EFF0E4]/50 rounded-r-2xl px-4 py-3 text-[15px] italic text-[#515F53]"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>,
      )
      continue
    }

    // Unordered list: - item, * item, or Unicode bullet (• / ◦ / ▪) from imported PDFs/slides
    if (/^([-*•◦▪])\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^([-*•◦▪])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([-*•◦▪])\s+/, ''))
        i++
      }
      elements.push(
        <ul key={`ul-${i}`} className="my-3 list-disc space-y-2 pl-6 text-[15.5px] leading-relaxed text-[#22312B]">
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
        <ol key={`ol-${i}`} className="my-3 list-decimal space-y-2 pl-6 text-[15.5px] leading-relaxed text-[#22312B]">
          {items.map((item, idx) => (
            <li key={idx} className="marker:font-semibold marker:text-[#496327]">
              {renderInline(item)}
            </li>
          ))}
        </ol>,
      )
      continue
    }

    // Regular paragraph (preserve single line breaks so imported PDF/slide notes stay readable)
    const paraLines: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4}\s+|[-*•◦▪]\s+|\d+\.\s+|>|```|:::|\||-{3,}|\*{3,})/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim())
      i++
    }
    elements.push(
      <p key={`p-${i}`} className="my-3.5 text-[15.5px] leading-[1.8] text-[#22312B]/90">
        {paraLines.map((paraLine, idx) => (
          <span key={idx}>
            {renderInline(paraLine)}
            {idx < paraLines.length - 1 && <br />}
          </span>
        ))}
      </p>,
    )
  }

  return <article className="max-w-none">{elements}</article>
}
