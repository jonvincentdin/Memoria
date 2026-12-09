/**
 * ============================================================================
 * FILE: src/pages/NotificationsPage.jsx
 * PURPOSE:
 *   Displays in-app notifications (`/notifications`) from `GET /api/notifications`,
 *   supports marking individual or all items as read (`PATCH /api/notifications`),
 *   and opens linked quizzes/notes cleanly.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Loads notifications and unread count on mount.
 *   - useNavigate  : Navigates to notification target (`item.href`) after marking read.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET   /api/notifications -> NotificationController.list()
 *   - PATCH /api/notifications -> NotificationController.markRead()
 * ============================================================================
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { listNotifications, markNotificationRead } from '@/api/notifications.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { cn, formatDate } from '@/lib/format'

/**
 * Renders the Notifications inbox at `/notifications`.
 */
export function NotificationsPage() {
  const navigate = useNavigate()
  const { data, loading, error, setData, reload } = useAsyncData(
    (signal) => listNotifications(signal),
    [],
  )
  const [markingAll, setMarkingAll] = useState(false)

  const notifications = Array.isArray(data?.notifications) ? data.notifications : []
  const unreadCount = Number(data?.unreadCount || 0)

  async function handleMarkAllRead() {
    setMarkingAll(true)
    try {
      const updated = await markNotificationRead()
      setData(updated)
      window.dispatchEvent(new Event('memoria:notifications-updated'))
    } finally {
      setMarkingAll(false)
    }
  }

  async function handleOpen(item) {
    if (!item.readAt) {
      try {
        const updated = await markNotificationRead(item.id)
        setData(updated)
        window.dispatchEvent(new Event('memoria:notifications-updated'))
      } catch {
        // Non-fatal: still navigate
      }
    }
    if (item.href) {
      navigate(item.href)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-tight tracking-[-0.03em] text-ink">
            Notifications
          </h1>
          <p className="mt-1 text-[15px] text-inkSoft">
            Updates from note imports, completed quizzes, and timed exams.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={handleMarkAllRead} loading={markingAll}>
            <CheckCheck className="h-4 w-4" />
            <span>Mark all read ({unreadCount})</span>
          </Button>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={reload} />}

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-20 animate-pulse rounded-3xl bg-surfaceMuted" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="All caught up"
          description="You don't have any notifications yet."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => {
            const unread = !item.readAt
            return (
              <Card
                key={item.id}
                interactive={Boolean(item.href)}
                padding="sm"
                onClick={() => void handleOpen(item)}
                className={cn(
                  'flex items-start justify-between gap-4',
                  unread && 'border-accentDark/40 bg-accentSoft/25',
                )}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[15px] font-semibold text-ink">{item.title}</p>
                    {unread && <Badge tone="green">New</Badge>}
                  </div>
                  <p className="text-[14px] text-inkSoft">{item.message}</p>
                  <p className="text-[12px] text-inkFaint">{formatDate(item.createdAt)}</p>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
