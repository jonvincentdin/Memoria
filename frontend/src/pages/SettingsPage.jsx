/**
 * ============================================================================
 * FILE: src/pages/SettingsPage.jsx
 * PURPOSE:
 *   Account & Preferences management (`/settings`):
 *   - Profile name, email, and password update (`PATCH /api/account`)
 *   - Account deletion (`DELETE /api/account`)
 *   - Appearance (Light / Dark / System), compact layout, reduce motion,
 *     table view, and default quiz behavior (`workbench/userSettings`)
 *   - Personal AI BYOK connections (`GET/POST/DELETE /api/ai/connections`)
 *
 * REACT CONCEPTS USED:
 *   - useAuth() / useTheme() / useToast() : Global contexts for account, theme, and alerts.
 *   - useEffect / useState                : Loads AI provider status/keys and manages forms.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - PATCH  /api/account
 *   - DELETE /api/account
 *   - GET    /api/ai/status
 *   - GET/POST/DELETE /api/ai/connections
 *   - GET/POST/PUT    /api/workbench/userSettings
 * ============================================================================
 */

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, Monitor, Moon, Plus, ShieldAlert, Sun, Trash2, User } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { useToast } from '@/context/ToastContext'
import { deleteAccount, updateAccount } from '@/api/account.api'
import { addAiConnection, deleteAiConnection, getAiStatus, listAiConnections } from '@/api/ai.api'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { cn } from '@/lib/format'

/**
 * Renders the Settings & Preferences page at `/settings`.
 */
export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth()
  const { settings, updateSettings } = useTheme()
  const { showToast } = useToast()
  const navigate = useNavigate()

  // Account form state
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [savingAccount, setSavingAccount] = useState(false)
  const [accountError, setAccountError] = useState(null)

  // Delete account modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  // AI connections state
  const [aiStatus, setAiStatus] = useState({ systemAvailable: false, personalAvailable: false, defaults: {} })
  const [connections, setConnections] = useState([])
  const [provider, setProvider] = useState('GEMINI')
  const [label, setLabel] = useState('')
  const [model, setModel] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [savingAi, setSavingAi] = useState(false)
  const [aiError, setAiError] = useState(null)

  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setEmail(user.email || '')
    }
  }, [user])

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      getAiStatus(controller.signal).catch(() => ({ systemAvailable: false, personalAvailable: false, defaults: {} })),
      listAiConnections(controller.signal).catch(() => ({ connections: [] })),
    ]).then(([st, conns]) => {
      if (controller.signal.aborted) return
      setAiStatus(st || { systemAvailable: false, personalAvailable: false, defaults: {} })
      setConnections(Array.isArray(conns?.connections) ? conns.connections : [])
    })
    return () => controller.abort()
  }, [])

  async function handleSaveAccount(event) {
    event.preventDefault()
    setAccountError(null)
    setSavingAccount(true)
    try {
      await updateAccount({
        name: name.trim(),
        email: email.trim(),
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      })
      await refreshUser()
      setCurrentPassword('')
      setNewPassword('')
      showToast('Account profile updated.', 'success')
    } catch (err) {
      setAccountError(err.message || 'Could not update account.')
    } finally {
      setSavingAccount(false)
    }
  }

  async function handleDeleteAccount(event) {
    event.preventDefault()
    setDeleteError(null)
    setDeleting(true)
    try {
      await deleteAccount(deletePassword)
      await logout()
      navigate('/', { replace: true })
    } catch (err) {
      setDeleteError(err.message || 'Could not delete account.')
    } finally {
      setDeleting(false)
    }
  }

  async function handlePrefChange(patch) {
    try {
      await updateSettings(patch)
      showToast('Preferences saved.', 'success')
    } catch (err) {
      showToast(err.message || 'Could not save preferences.', 'error')
    }
  }

  async function handleAddAiConnection(event) {
    event.preventDefault()
    setAiError(null)
    setSavingAi(true)
    try {
      const res = await addAiConnection({
        provider,
        apiKey: apiKey.trim(),
        model: model.trim() || undefined,
        label: label.trim() || undefined,
      })
      if (res?.connection) {
        setConnections((prev) => [res.connection, ...prev])
      }
      setApiKey('')
      setLabel('')
      setModel('')
      showToast('AI provider key saved securely.', 'success')
    } catch (err) {
      setAiError(err.message || 'Could not save API key.')
    } finally {
      setSavingAi(false)
    }
  }

  async function handleRemoveAiConnection(id) {
    setAiError(null)
    try {
      await deleteAiConnection(id)
      setConnections((prev) => prev.filter((c) => c.id !== id))
      showToast('API key removed.', 'info')
    } catch (err) {
      setAiError(err.message || 'Could not remove API key.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="font-display text-[32px] leading-tight tracking-[-0.03em] text-ink">
          Settings & Preferences
        </h1>
        <p className="mt-1 text-[15px] text-inkSoft">
          Customize your workspace appearance, study defaults, personal AI keys, and account.
        </p>
      </div>

      {/* 1. Appearance & Study Preferences */}
      <Card padding="lg" className="space-y-6">
        <div>
          <h2 className="text-[20px] font-semibold text-ink">Appearance & Reading</h2>
          <p className="mt-1 text-[14px] text-inkSoft">
            Saved automatically to your account across sessions.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-[13px] font-medium text-ink">Theme</p>
          <div className="grid grid-cols-3 gap-2.5 max-w-md">
            {[
              { id: 'LIGHT', label: 'Light', icon: Sun },
              { id: 'DARK', label: 'Dark', icon: Moon },
              { id: 'SYSTEM', label: 'System', icon: Monitor },
            ].map(({ id, label: themeLabel, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => void handlePrefChange({ appearance: id })}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-[13px] font-medium transition-colors',
                  settings.appearance === id
                    ? 'border-action bg-accentSoft text-ink'
                    : 'border-line bg-surfaceMuted/50 text-inkSoft hover:text-ink',
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{themeLabel}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surfaceMuted/40 p-4 cursor-pointer">
            <div>
              <p className="text-[14px] font-medium text-ink">Compact layout</p>
              <p className="text-[12px] text-inkSoft">Tighter vertical spacing on study pages.</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings.compactLayout)}
              onChange={(e) => void handlePrefChange({ compactLayout: e.target.checked })}
              className="h-4 w-4 accent-action"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surfaceMuted/40 p-4 cursor-pointer">
            <div>
              <p className="text-[14px] font-medium text-ink">Reduce motion</p>
              <p className="text-[12px] text-inkSoft">Disable slide and modal transitions.</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(settings.reduceMotion)}
              onChange={(e) => void handlePrefChange({ reduceMotion: e.target.checked })}
              className="h-4 w-4 accent-action"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 border-t border-line pt-5">
          <div className="space-y-1.5">
            <label htmlFor="pref-table-view" className="block text-[13px] font-medium text-ink">
              Default Markdown Table View
            </label>
            <select
              id="pref-table-view"
              value={settings.tableView || 'scroll'}
              onChange={(e) => void handlePrefChange({ tableView: e.target.value })}
              className="h-11 w-full rounded-2xl border border-line bg-surfaceMuted/70 px-4 text-[14px] text-ink focus:border-accentDark focus:outline-none"
            >
              <option value="scroll">Horizontal scrollable table</option>
              <option value="cards">Stacked key-value cards</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pref-quiz-mode" className="block text-[13px] font-medium text-ink">
              Default Quiz Mode
            </label>
            <select
              id="pref-quiz-mode"
              value={settings.defaultQuizMode || 'QUIZ'}
              onChange={(e) => void handlePrefChange({ defaultQuizMode: e.target.value })}
              className="h-11 w-full rounded-2xl border border-line bg-surfaceMuted/70 px-4 text-[14px] text-ink focus:border-accentDark focus:outline-none"
            >
              <option value="PRACTICE">Practice</option>
              <option value="QUIZ">Quiz</option>
              <option value="TIMED_EXAM">Timed Exam</option>
              <option value="MOCK_EXAM">Mock Exam</option>
            </select>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surfaceMuted/40 p-4 cursor-pointer">
            <div>
              <p className="text-[14px] font-medium text-ink">Show answer explanations</p>
              <p className="text-[12px] text-inkSoft">Display explanations during quiz review.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.showExplanations !== false}
              onChange={(e) => void handlePrefChange({ showExplanations: e.target.checked })}
              className="h-4 w-4 accent-action"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surfaceMuted/40 p-4 cursor-pointer">
            <div>
              <p className="text-[14px] font-medium text-ink">Autosave quiz drafts</p>
              <p className="text-[12px] text-inkSoft">Sync in-progress answers to Spring.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoSave !== false}
              onChange={(e) => void handlePrefChange({ autoSave: e.target.checked })}
              className="h-4 w-4 accent-action"
            />
          </label>
        </div>
      </Card>

      {/* 2. AI Providers (BYOK) */}
      <Card padding="lg" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-action" />
            <div>
              <h2 className="text-[20px] font-semibold text-ink">AI Providers (BYOK)</h2>
              <p className="text-[13px] text-inkSoft">
                Connect your own OpenAI, Anthropic, or Google Gemini key encrypted on the server.
              </p>
            </div>
          </div>
          <Badge tone={aiStatus.systemAvailable ? 'green' : 'neutral'}>
            {aiStatus.systemAvailable ? 'Shared AI Active' : 'Personal Keys Mode'}
          </Badge>
        </div>

        {aiError && <ErrorBanner message={aiError} />}

        <form onSubmit={handleAddAiConnection} className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="ai-provider" className="block text-[13px] font-medium text-ink">
              Provider
            </label>
            <select
              id="ai-provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="h-11 w-full rounded-2xl border border-line bg-surfaceMuted/70 px-4 text-[14px] text-ink focus:border-accentDark focus:outline-none"
            >
              <option value="GEMINI">Google Gemini</option>
              <option value="OPENAI">OpenAI</option>
              <option value="ANTHROPIC">Anthropic</option>
            </select>
          </div>

          <Input
            id="ai-label"
            label="Label (optional)"
            placeholder="e.g., Personal Gemini Key"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={60}
          />

          <Input
            id="ai-model"
            label="Model override (optional)"
            placeholder={aiStatus.defaults?.[provider] || 'Default model'}
            value={model}
            onChange={(e) => setModel(e.target.value)}
            maxLength={100}
          />

          <Input
            id="ai-key"
            label="API Key"
            type="password"
            placeholder="Paste API key…"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            required
          />

          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" size="sm" loading={savingAi}>
              <Plus className="h-4 w-4" />
              Save API Key
            </Button>
          </div>
        </form>

        {connections.length > 0 && (
          <div className="space-y-2 border-t border-line pt-4">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-inkFaint">
              Saved Keys ({connections.length}/5)
            </p>
            {connections.map((conn) => (
              <div
                key={conn.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surfaceMuted/40 px-4 py-2.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-ink">
                      {conn.label || conn.provider}
                    </span>
                    <Badge tone="neutral">{conn.provider}</Badge>
                    {conn.model && <span className="text-[12px] text-inkSoft">{conn.model}</span>}
                  </div>
                  <p className="text-[12px] text-inkFaint">Ends in ••••{conn.keyHint}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemoveAiConnection(conn.id)}
                  aria-label="Remove key"
                  className="rounded-full p-2 text-inkFaint hover:bg-danger/10 hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 3. Account Profile & Password */}
      <Card padding="lg" className="space-y-5">
        <div className="flex items-center gap-2.5">
          <User className="h-5 w-5 text-action" />
          <div>
            <h2 className="text-[20px] font-semibold text-ink">Account Profile</h2>
            <p className="text-[13px] text-inkSoft">
              Changing your email or password requires your current password.
            </p>
          </div>
        </div>

        {accountError && <ErrorBanner message={accountError} />}

        <form onSubmit={handleSaveAccount} className="grid gap-4 sm:grid-cols-2">
          <Input
            id="acct-name"
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            required
          />
          <Input
            id="acct-email"
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={254}
            required
          />
          <Input
            id="acct-current-password"
            label="Current Password (for email or password change)"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <Input
            id="acct-new-password"
            label="New Password (optional, 8+ chars)"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" loading={savingAccount}>
              Save Account Changes
            </Button>
          </div>
        </form>
      </Card>

      {/* 4. Danger Zone */}
      <Card padding="lg" className="border-danger/30 space-y-3">
        <div className="flex items-center gap-2 text-danger">
          <ShieldAlert className="h-5 w-5" />
          <h2 className="text-[18px] font-semibold">Delete Account</h2>
        </div>
        <p className="text-[14px] text-inkSoft">
          Permanently remove your account, notes, reviewers, quizzes, flashcards, shares, and
          workspaces. This cannot be undone.
        </p>
        <div>
          <Button variant="danger" size="sm" onClick={() => setDeleteModalOpen(true)}>
            Delete My Account
          </Button>
        </div>
      </Card>

      <Modal
        open={deleteModalOpen}
        title="Delete Account"
        subtitle="Enter your password to permanently erase your account and study data."
        onClose={() => setDeleteModalOpen(false)}
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          {deleteError && <ErrorBanner message={deleteError} />}
          <Input
            id="delete-acct-password"
            label="Current Password"
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={deleting}>
              Permanently Delete
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
