/**
 * ============================================================================
 * FILE: src/components/reading/ReadingToolsBar.jsx
 * PURPOSE:
 *   Reader utility bar (`EDIT-03`) providing:
 *   - Table of Contents drawer/popover from `extractHeadings(content)`
 *   - Browser Web Speech API Read Aloud (Play/Pause/Stop + rate selector)
 *   - Table display toggle (Scroll vs Stacked Cards)
 *   - Distraction-free Fullscreen Reader modal
 * ============================================================================
 */

import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ListTree,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Square,
  Table2,
  Volume2,
} from 'lucide-react'
import {
  MarkdownViewer,
  extractHeadings,
  stripMarkdownForSpeech,
} from '@/components/ui/MarkdownViewer'
import { cn } from '@/lib/format'

/**
 * Renders Reading Tools controls and optional Fullscreen Reader overlay.
 */
export function ReadingToolsBar({
  title = '',
  content = '',
  tableView = 'scroll',
  onToggleTableView,
}) {
  const headings = useMemo(() => extractHeadings(content), [content])
  const [tocOpen, setTocOpen] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'

  const [ttsState, setTtsState] = useState('idle') // 'idle' | 'speaking' | 'paused'
  const [ttsRate, setTtsRate] = useState(1)

  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel()
      }
    }
  }, [speechSupported, content])

  useEffect(() => {
    if (!fullscreen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') setFullscreen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [fullscreen])

  function startSpeech() {
    if (!speechSupported) return
    const plain = stripMarkdownForSpeech(`${title}. ${content}`)
    if (!plain) return
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(plain)
    utterance.rate = ttsRate
    utterance.onend = () => setTtsState('idle')
    utterance.onerror = () => setTtsState('idle')
    window.speechSynthesis.speak(utterance)
    setTtsState('speaking')
  }

  function togglePlayPause() {
    if (!speechSupported) return
    if (ttsState === 'idle') {
      startSpeech()
    } else if (ttsState === 'speaking') {
      window.speechSynthesis.pause()
      setTtsState('paused')
    } else {
      window.speechSynthesis.resume()
      setTtsState('speaking')
    }
  }

  function stopSpeech() {
    if (!speechSupported) return
    window.speechSynthesis.cancel()
    setTtsState('idle')
  }

  function scrollToHeading(id) {
    setTocOpen(false)
    const target = document.getElementById(id)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <>
      <div className="relative flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surfaceMuted/60 px-3 py-2">
        {/* Table of Contents */}
        <div className="relative">
          <button
            type="button"
            disabled={headings.length === 0}
            onClick={() => setTocOpen((prev) => !prev)}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-surface px-3 text-[12px] font-medium text-ink border border-line transition-colors hover:bg-surfaceMuted disabled:opacity-45"
          >
            <ListTree className="h-3.5 w-3.5 text-action" />
            <span>Contents ({headings.length})</span>
          </button>

          {tocOpen && headings.length > 0 && (
            <div className="absolute left-0 z-20 mt-2 max-h-72 w-72 overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-sheet animate-modal-enter">
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-inkFaint">
                Jump to section
              </p>
              <ul className="space-y-0.5">
                {headings.map((h) => (
                  <li key={h.id}>
                    <button
                      type="button"
                      onClick={() => scrollToHeading(h.id)}
                      className={cn(
                        'w-full truncate rounded-xl px-2.5 py-1.5 text-left text-[13px] text-ink hover:bg-surfaceMuted',
                        h.level === 2 && 'pl-4',
                        h.level >= 3 && 'pl-6 text-inkSoft',
                      )}
                    >
                      {h.text}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Read Aloud (TTS) */}
        <div className="flex items-center gap-1 rounded-xl border border-line bg-surface px-2 py-1">
          <Volume2 className="h-3.5 w-3.5 text-action" />
          <button
            type="button"
            disabled={!speechSupported}
            onClick={togglePlayPause}
            title={speechSupported ? 'Read aloud' : 'Speech synthesis unavailable in this browser'}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[12px] font-medium text-ink hover:bg-surfaceMuted disabled:opacity-45"
          >
            {ttsState === 'speaking' ? (
              <>
                <Pause className="h-3 w-3" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" />
                <span>{ttsState === 'paused' ? 'Resume' : 'Listen'}</span>
              </>
            )}
          </button>
          {ttsState !== 'idle' && (
            <button
              type="button"
              onClick={stopSpeech}
              aria-label="Stop reading aloud"
              className="rounded-lg p-1 text-inkSoft hover:bg-surfaceMuted hover:text-ink"
            >
              <Square className="h-3 w-3" />
            </button>
          )}
          <select
            aria-label="Reading speed"
            value={ttsRate}
            disabled={!speechSupported}
            onChange={(e) => {
              const rate = Number(e.target.value)
              setTtsRate(rate)
              if (ttsState !== 'idle') startSpeech()
            }}
            className="bg-transparent text-[11px] font-medium text-inkSoft focus:outline-none"
          >
            <option value={0.8}>0.8x</option>
            <option value={1}>1x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
          </select>
        </div>

        {/* Table View Toggle */}
        {onToggleTableView && (
          <button
            type="button"
            onClick={() => onToggleTableView(tableView === 'scroll' ? 'cards' : 'scroll')}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[12px] font-medium text-ink transition-colors hover:bg-surfaceMuted"
          >
            <Table2 className="h-3.5 w-3.5 text-action" />
            <span>Tables: {tableView === 'cards' ? 'Cards' : 'Scroll'}</span>
          </button>
        )}

        {/* Focus Fullscreen */}
        <button
          type="button"
          onClick={() => setFullscreen(true)}
          className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[12px] font-medium text-ink transition-colors hover:bg-surfaceMuted"
        >
          <Maximize2 className="h-3.5 w-3.5 text-action" />
          <span>Focus Mode</span>
        </button>
      </div>

      {/* Fullscreen Focus Reader */}
      {fullscreen &&
        createPortal(
          <div className="fixed inset-0 z-50 overflow-y-auto bg-paper text-ink animate-backdrop-enter">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface/90 px-4 py-3 backdrop-blur-xl sm:px-8">
              <p className="truncate font-display text-[20px] text-ink">{title || 'Focus Reader'}</p>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="inline-flex items-center gap-1.5 rounded-full bg-surfaceMuted px-4 py-1.5 text-[13px] font-medium text-ink hover:bg-line/70"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit Focus</span>
              </button>
            </div>
            <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
              <MarkdownViewer content={content} tableView={tableView} />
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
