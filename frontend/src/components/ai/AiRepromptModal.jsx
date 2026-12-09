/**
 * ============================================================================
 * FILE: src/components/ai/AiRepromptModal.jsx
 * PURPOSE:
 *   AI Reprompt dialog for refining an existing Note or Reviewer using preset
 *   or custom instructions, previewing the update, and applying it.
 * ============================================================================
 */

import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { generateWithAi } from '@/api/ai.api'
import { Modal } from '@/components/ui/Modal'
import { TextArea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { AiSourceSelect } from '@/components/ai/AiSourceSelect'

const PRESETS = [
  {
    label: 'Simplify & clarify',
    instruction: 'Rewrite this in simpler, clearer language while keeping every key fact accurate.',
  },
  {
    label: 'Add Memoria callouts',
    instruction:
      'Enrich this with Memoria directives (:::definition{term="..."}, :::key-concept, :::details{title="Practice Q&A"}) and clean comparison tables.',
  },
  {
    label: 'Expand with examples',
    instruction: 'Keep the structure and expand each major concept with concrete study examples.',
  },
  {
    label: 'Condense to cheat sheet',
    instruction: 'Condense this into a scannable one-page exam cheat sheet with high-yield bullets.',
  },
]

/**
 * Modal for AI-reprompting an existing Note or Reviewer.
 */
export function AiRepromptModal({ open, title, content, onClose, onApply }) {
  const [instruction, setInstruction] = useState('')
  const [source, setSource] = useState('system')
  const [loading, setLoading] = useState(false)
  const [applying, setApplying] = useState(false)
  const [error, setError] = useState(null)
  const [preview, setPreview] = useState('')

  function handleClose() {
    setError(null)
    setPreview('')
    onClose()
  }

  async function handleGenerate(event) {
    event.preventDefault()
    if (!instruction.trim()) {
      setError('Enter or pick an instruction for Memoria AI.')
      return
    }
    setError(null)
    setLoading(true)

    const prompt = [
      `Revise the following study document titled "${title}".`,
      `Instruction: ${instruction.trim()}`,
      'Return ONLY the updated Markdown document without extra commentary.',
      '--- CURRENT DOCUMENT ---',
      content,
    ].join('\n\n')

    try {
      const res = await generateWithAi(prompt, source)
      setPreview(res.text || '')
    } catch (err) {
      setError(err.message || 'Could not refine content with AI.')
    } finally {
      setLoading(false)
    }
  }

  async function handleConfirmApply() {
    if (!preview.trim()) return
    setApplying(true)
    setError(null)
    try {
      await onApply(preview.trim())
      handleClose()
    } catch (err) {
      setError(err.message || 'Could not save revised content.')
    } finally {
      setApplying(false)
    }
  }

  return (
    <Modal
      open={open}
      size="lg"
      title="Refine with Memoria AI"
      subtitle={`Improving "${title}" — preview changes before saving.`}
      onClose={handleClose}
    >
      <div className="space-y-4">
        {error && <ErrorBanner message={error} />}

        <AiSourceSelect value={source} onChange={setSource} />

        {!preview ? (
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setInstruction(preset.instruction)}
                  className="rounded-full border border-line bg-surfaceMuted/70 px-3 py-1.5 text-[12px] font-medium text-ink transition-colors hover:bg-accentSoft"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <TextArea
              id="reprompt-instruction"
              label="What would you like to improve?"
              placeholder="e.g., Turn section 2 into a comparison table and add 3 practice questions at the end."
              rows={4}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              required
            />

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" loading={loading}>
                <Sparkles className="h-4 w-4" />
                Generate Revision
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="max-h-[50vh] overflow-y-auto rounded-2xl border border-line bg-paper/60 p-4">
              <MarkdownViewer content={preview} />
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <Button variant="secondary" onClick={() => setPreview('')}>
                Adjust Instruction
              </Button>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={handleClose}>
                  Cancel
                </Button>
                <Button onClick={handleConfirmApply} loading={applying}>
                  Apply & Save
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
