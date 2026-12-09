/**
 * ============================================================================
 * FILE: src/lib/offline/client.js
 * PURPOSE:
 *   Shared Offline utility/domain module for Client (forgetOfflineKey, offlineWorker, offlineCommand, lockOffline).
 * ============================================================================
 */
// Private data and keys live in the worker. Never put credentials in Web Storage.
export function forgetOfflineKey() { }
const unavailable = "Offline access runs in the built app (npm run build, then npm run preview). It is off while developing.";
let registration = null;
/** Registers /offline-worker.js once and resolves with the active worker. */
export async function offlineWorker() {
    if (process.env.NODE_ENV !== "production")
        throw new Error(unavailable);
    if (!("serviceWorker" in navigator))
        throw new Error("This browser can't keep Memoria offline.");
    registration ??= navigator.serviceWorker.register("/offline-worker.js", { scope: "/" })
        .then(() => navigator.serviceWorker.ready)
        .then(ready => { if (!ready.active)
        throw new Error("The offline worker didn't start."); return ready.active; })
        .catch(error => { registration = null; throw error; });
    return registration;
}
export async function offlineCommand(type, payload = {}) {
    const worker = await offlineWorker();
    return new Promise((resolve, reject) => {
        const channel = new MessageChannel();
        const timer = window.setTimeout(() => reject(new Error("The offline worker didn't respond. Reload and try again.")), 30_000);
        channel.port1.onmessage = ({ data }) => { window.clearTimeout(timer); if (data?.ok)
            resolve(data.result);
        else
            reject(new Error(data?.error || "Offline request failed.")); };
        worker.postMessage({ type, payload }, [channel.port2]);
    });
}
export async function lockOffline() {
    if (process.env.NODE_ENV !== "production")
        return;
    if (!("serviceWorker" in navigator) || !navigator.serviceWorker.controller)
        return;
    await offlineCommand("LOCK");
}
