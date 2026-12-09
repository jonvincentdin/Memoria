/**
 * ============================================================================
 * FILE: src/components/ai/AiSourceSelect.jsx
 * PURPOSE:
 *   Checks `GET /api/ai/status` and `GET /api/ai/connections`, letting the user
 *   choose between Server AI (`system`) and their connected personal keys (`personal`).
 * ============================================================================
 */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { getAiStatus, listAiConnections } from '@/api/ai.api'

/**
 * Renders an AI provider source selector (`system` or `personal`) with setup guidance.
 */
export function AiSourceSelect({ value, onChange, onAvailabilityChange }) {
  const [status, setStatus] = useState({ systemAvailable: false, personalAvailable: false })
  const [connections, setConnections] = useState([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      getAiStatus(controller.signal).catch(() => ({ systemAvailable: false })),
      listAiConnections(controller.signal).catch(() => ({ connections: [] })),
    ])
      .then(([statusRes, connRes]) => {
        if (controller.signal.aborted) return
        const conns = Array.isArray(connRes?.connections) ? connRes.connections : []
        const nextStatus = statusRes || { systemAvailable: false }
        setStatus(nextStatus)
        setConnections(conns)
        setLoaded(true)

        const sysOk = Boolean(nextStatus.systemAvailable)
        const personalOk = conns.length > 0
        onAvailabilityChange?.({ systemAvailable: sysOk, personalAvailable: personalOk, connections: conns })

        if (!sysOk && personalOk && value === 'system') {
          onChange('personal')
        }
      })
    return () => controller.abort()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const systemAvailable = Boolean(status.systemAvailable)
  const hasPersonal = connections.length > 0

  return (
    <div className="rounded-2xl border border-line bg-surfaceMuted/50 p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-accentDark">
          <Sparkles className="h-3.5 w-3.5" />
          AI Source
        </span>
        <Link to="/settings" className="text-[12px] font-medium text-action hover:underline">
          Manage AI keys
        </Link>
      </div>

      {!loaded ? (
        <p className="text-[12px] text-inkSoft">Checking available AI providers…</p>
      ) : !systemAvailable && !hasPersonal ? (
        <p className="text-[12px] text-warning">
          No AI provider is active yet. Add a personal API key in Settings → AI providers to enable generation.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!systemAvailable}
            onClick={() => onChange('system')}
            className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
              value === 'system'
                ? 'bg-action text-actionForeground'
                : 'bg-surface text-inkSoft border border-line hover:text-ink'
            } disabled:opacity-45`}
          >
            Memoria Server AI {systemAvailable ? '' : '(Unavailable)'}
          </button>
          <button
            type="button"
            disabled={!hasPersonal}
            onClick={() => onChange('personal')}
            className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
              value === 'personal'
                ? 'bg-action text-actionForeground'
                : 'bg-surface text-inkSoft border border-line hover:text-ink'
            } disabled:opacity-45`}
          >
            Your Connected Keys ({connections.length})
          </button>
        </div>
      )}
    </div>
  )
}
