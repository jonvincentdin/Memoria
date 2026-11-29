// Private data and keys live in the worker. Never put credentials in Web Storage.
export function forgetOfflineKey() {}
export async function offlineWorker(): Promise<ServiceWorker> { throw new Error("Offline access is not available in this installation."); }
export async function offlineCommand<T = unknown>(_type: string, _payload: Record<string, unknown> = {}): Promise<T> { throw new Error("Offline access is not available in this installation."); }

export type OfflineStatus = {
  configured: boolean; unlocked: boolean; pending: number; conflicts: number;
  preparation?: { state: "idle" | "preparing" | "complete" | "partial" | "error"; completed: number; total: number; downloaded?: number; unchanged?: number; current: string; failed: { path: string; error: string }[] };
  synchronization?: { state: "idle" | "syncing" | "complete" | "error"; completed: number; total: number; error: string };
  lastSyncedAt?: string | null; lastPreparedAt?: string | null;
};
export type OfflineDocument = { path: string; title: string; content: string; updatedAt: string; pending?: boolean; conflict?: boolean };

export async function lockOffline() {
  if (process.env.NODE_ENV !== "production") return;
  if (!("serviceWorker" in navigator) || !navigator.serviceWorker.controller) return;
  await offlineCommand("LOCK");
}
