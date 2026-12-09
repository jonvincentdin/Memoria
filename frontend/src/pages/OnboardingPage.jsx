/**
 * ============================================================================
 * FILE: src/pages/OnboardingPage.jsx
 * PURPOSE:
 *   Protected 3-step welcome wizard (`/onboarding`) helping new students pick
 *   their appearance, default study mode, and starting workflow, saving
 *   `onboardingCompletedAt` into `/api/workbench/userSettings`.
 *
 * REACT CONCEPTS USED:
 *   - useTheme()    : Updates appearance and study preferences immediately.
 *   - useNavigate   : Navigates to Notes, Walkthrough, or Dashboard on completion.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - POST/PUT /api/workbench/userSettings -> WorkbenchController
 * ============================================================================
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Monitor, Moon, Sparkles, Sun } from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/format'

/**
 * Renders the 3-step Onboarding wizard at `/onboarding`.
 */
export function OnboardingPage() {
  const navigate = useNavigate()
  const { settings, updateSettings } = useTheme()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)

  async function handleFinish(destination = '/dashboard') {
    setSaving(true)
    try {
      await updateSettings({ onboardingCompletedAt: new Date().toISOString() })
    } catch {
      // Non-fatal: still let user enter workspace
    } finally {
      setSaving(false)
      navigate(destination, { replace: true })
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-accentSoft px-3.5 py-1 text-[12px] font-semibold text-accentDark">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Step {step} of 3</span>
        </div>
        <button
          type="button"
          onClick={() => void handleFinish('/dashboard')}
          className="text-[13px] font-medium text-inkSoft hover:text-ink"
        >
          Skip setup
        </button>
      </div>

      {step === 1 && (
        <Card padding="lg" className="space-y-6">
          <div>
            <h1 className="font-display text-[30px] text-ink">Choose your study atmosphere</h1>
            <p className="mt-1 text-[15px] text-inkSoft">
              Pick a warm-paper light theme, forest-charcoal dark theme, or follow your device.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'LIGHT', label: 'Warm Paper', icon: Sun },
              { id: 'DARK', label: 'Forest Dark', icon: Moon },
              { id: 'SYSTEM', label: 'System Auto', icon: Monitor },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => void updateSettings({ appearance: id })}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-2xl border p-4 text-[13px] font-medium transition-colors',
                  settings.appearance === id
                    ? 'border-action bg-accentSoft text-ink'
                    : 'border-line bg-surfaceMuted/50 text-inkSoft hover:text-ink',
                )}
              >
                <Icon className="h-5 w-5 text-action" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex justify-end">
            <Button onClick={() => setStep(2)}>
              <span>Next</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card padding="lg" className="space-y-6">
          <div>
            <h1 className="font-display text-[30px] text-ink">Set your quiz & reading defaults</h1>
            <p className="mt-1 text-[15px] text-inkSoft">
              You can adjust these anytime in Settings.
            </p>
          </div>

          <div className="space-y-3">
            <label className="flex items-center justify-between rounded-2xl border border-line bg-surfaceMuted/40 p-4 cursor-pointer">
              <div>
                <p className="text-[14px] font-medium text-ink">Autosave quiz drafts</p>
                <p className="text-[12px] text-inkSoft">Resume in-progress exams without losing answers.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoSave !== false}
                onChange={(e) => void updateSettings({ autoSave: e.target.checked })}
                className="h-4 w-4 accent-action"
              />
            </label>

            <label className="flex items-center justify-between rounded-2xl border border-line bg-surfaceMuted/40 p-4 cursor-pointer">
              <div>
                <p className="text-[14px] font-medium text-ink">Show answer explanations</p>
                <p className="text-[12px] text-inkSoft">Display rationale during Practice mode review.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.showExplanations !== false}
                onChange={(e) => void updateSettings({ showExplanations: e.target.checked })}
                className="h-4 w-4 accent-action"
              />
            </label>
          </div>

          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button onClick={() => setStep(3)}>
              <span>Next</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card padding="lg" className="space-y-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accentSoft text-success">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-[30px] text-ink">Your study desk is ready</h1>
            <p className="mt-1 text-[15px] text-inkSoft">
              Start by importing a lecture file, generating a reviewer, or opening the walkthrough.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="secondary" loading={saving} onClick={() => void handleFinish('/notes')}>
              Go to Notes
            </Button>
            <Button variant="secondary" loading={saving} onClick={() => void handleFinish('/walkthrough')}>
              Read Walkthrough
            </Button>
            <Button loading={saving} onClick={() => void handleFinish('/dashboard')}>
              Open Dashboard
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
