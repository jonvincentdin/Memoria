/**
 * ============================================================================
 * FILE: src/components/notifications/notification-link.jsx
 * PURPOSE:
 *   Notifications React UI component: Notification Link (NotificationLink).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : useRouter() (via react-router-dom)
 *   - REST API / Data    : REST endpoints (/api/notifications)
 * ============================================================================
 */
"use client";
import { useRouter } from "@/components/layout/navigation-loading";
import { formatRelativeTime } from "@/lib/utils";
export function NotificationLink({ item }) {
    const router = useRouter();
    return <button type="button" onClick={() => {
            if (!item.readAt)
                void fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id }) }).then(() => router.refresh()).catch(() => { });
            const target = item.href ?? "/notifications";
            const separator = target.includes("?") ? "&" : "?";
            router.push(`${target}${separator}notification=${item.id}`);
        }} className={`card block w-full p-4 text-start [overflow-wrap:anywhere] transition-colors hover:border-accent/50 ${item.readAt ? "" : "border-accent/50 bg-accent-soft/20"}`}>
    <p className="text-sm font-medium text-ink">{item.title}</p>{item.message && <p className="mt-1 text-sm text-ink-soft">{item.message}</p>}<p className="mt-1 text-xs text-ink-faint">{formatRelativeTime(new Date(item.createdAt))}</p>
  </button>;
}
