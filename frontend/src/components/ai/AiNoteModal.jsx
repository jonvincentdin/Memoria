/**
 * ============================================================================
 * FILE: src/components/ai/AiNoteModal.jsx
 * PURPOSE:
 *   AI Note Generator dialog (`POST /api/ai/general` -> preview -> `createNote()`).
 *   Generates clean structured Markdown + Memoria directives from a topic or rough outline.
 * ============================================================================
 */

import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { generateWithAi } from '@/api/ai.api'
import { createNote } from '@/api/notes.api'
import { Modal } from '@/components/ui/Modal'
import { Input, TextArea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { AiSourceSelect } from '@/components/ai/AiSourceSelect'

const DEPTH_PROMPTS = {
  CONCISE: 'Keep it concise with bullet points, key definitions, and quick takeaways.',
  DETAILED: 'Write comprehensive lecture-style study notes with examples, tables, and Memoria directives.',
  EXAM_PREP: 'Focus on high-yield exam concepts, common pitfalls, and collapsible practice Q&A blocks.',
}

/**
 * Modal for generating a new Note with Memoria AI and saving it directly.
 */
export function AiNoteModal({ open, onClose, onCreated }) {
  const [topic, setTopic] = useState('')
  const [instructions, setInstructions] = useState('')
  const [depth, setDepth] = useState('DETAILED')
  const [source, setSource] = useState('system')
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftContent, setDraftContent] = useState('')

  function resetAndClose() {
    setError(null)
    setDraftTitle('')
    setDraftContent('')
    onClose()
  }

  async function handleGenerate(event) {
    event.preventDefault()
    if (!topic.trim()) {
      setError('Enter a topic or paste rough material to turn into a note.')
      return
    }
    setError(null)
    setGenerating(true)

    const prompt = [
      'You are Memoria AI, creating clean structured study notes in Markdown.',
      'Use headings (##, ###), bullet points, tables when comparing items, and Memoria directives where helpful (:::definition{term="..."} ... :::, :::key-concept ... :::, :::details{title="..."} ... :::).',
      DEPTH_PROMPTS[depth],
      `Topic / Title: ${topic.trim()}`,
      instructions.trim() ? `Additional instructions / source material:\n${instructions.trim()}` : '',
      'Output ONLY the Markdown note content starting directly with the first section.',
    ]
      .filter(Boolean)
      .join('\n\n')

    try {
      const res = await generateWithAi(prompt, source)
      setDraftTitle(topic.trim().slice(0, 120))
      setDraftContent(res.text || '')
    } catch (err) {
      setError(err.message || 'Could not generate note.')
    } finally {
      setGenerating(false)
    }
  }

  async function handleSave() {
    if (!draftTitle.trim() || !draftContent.trim()) {
      setError('Title and content are required.')
      return
    }
    setError(null)
    setSaving(true)
    try {
      const created = await createNote({
        title: draftTitle.trim(),
        content: draftContent.trim(),
      })
      onCreated?.(created)
      setTopic('')
      setInstructions('')
      resetAndClose()
    } catch (err) {
      setError(err.message || 'Could not save generated note.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      size="lg"
      title="Generate Note with AI"
      subtitle="Draft structured study notes from a topic or raw outline, preview, and save."
      onClose={resetAndClose}
    >
      <div className="space-y-4">
        {error && <ErrorBanner message={error} />}

        <AiSourceSelect value={source} onChange={setSource} />

        {!draftContent ? (
          <form onSubmit={handleGenerate} className="space-y-4">
            <Input
              id="ai-note-topic"
              label="Topic or Title"
              placeholder="e.g., Operating Systems — CPU Scheduling Algorithms"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              maxLength={120}
              required
            />

            <div className="space-y-1.5">
              <p className="text-[13px] font-medium text-ink">Depth & Style</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'CONCISE', label: 'Concise' },
                  { id: 'DETAILED', label: 'Detailed' },
                  { id: 'EXAM_PREP', label: 'Exam Prep' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDepth(item.id)}
                    className={`rounded-2xl border px-3 py-2 text-[13px] font-medium transition-colors ${
                      depth === item.id
                        ? 'border-action bg-accentSoft text-ink'
                        : 'border-line bg-surfaceMuted/50 text-inkSoft hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <TextArea
              id="ai-note-instructions"
              label="Optional source snippets or focus instructions"
              placeholder="Paste bullet points, syllabus topics, or specific questions to cover…"
              rows={5}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={resetAndClose}>
                Cancel
              </Button>
              <Button type="submit" loading={generating}>
                <Sparkles className="h-4 w-4" />
                Generate Draft
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <Input
              id="ai-note-draft-title"
              label="Note Title"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              maxLength={120}
            />
            <div className="max-h-[45vh] overflow-y-auto rounded-2xl border border-line bg-paper/60 p-4">
              <MarkdownViewer content={draftContent} />
            </div>
            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <Button variant="secondary" onClick={() => setDraftContent('')}>
                Back to Prompt
              </Button>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={resetAndClose}>
                  Cancel
                </Button>
                <Button onClick={handleSave} loading={saving}>
                  Save Note
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
