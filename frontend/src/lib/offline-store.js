/**
 * ============================================================================
 * FILE: src/lib/offline-store.js
 * PURPOSE:
 *   Shared utility/domain module for Offline Store (activeOfflineAccount, setActiveOfflineAccount, readOfflineSnapshot, saveOfflineSnapshot, removeOfflineSnapshot).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - State Management   : browser storage persistence
 * ============================================================================
 */
const DATABASE = "memoria-offline-v1";
const STORE = "account-snapshots";
const ACTIVE_ACCOUNT = "memoria:offline-account";
function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DATABASE, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "account.id" });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("Could not open offline storage."));
    });
}
export function activeOfflineAccount() {
    try {
        return typeof localStorage === "undefined" ? null : localStorage.getItem(ACTIVE_ACCOUNT);
    }
    catch {
        return null;
    }
}
export function setActiveOfflineAccount(accountId) {
    try {
        localStorage.setItem(ACTIVE_ACCOUNT, accountId);
    }
    catch { /* The persistent database can still be read in this session. */ }
}
export async function readOfflineSnapshot(accountId = activeOfflineAccount()) {
    if (!accountId || typeof indexedDB === "undefined")
        return null;
    const db = await openDatabase();
    try {
        return await new Promise((resolve, reject) => {
            const request = db.transaction(STORE, "readonly").objectStore(STORE).get(accountId);
            request.onsuccess = () => resolve(request.result ?? null);
            request.onerror = () => reject(request.error ?? new Error("Could not read the offline copy."));
        });
    }
    finally {
        db.close();
    }
}
export async function saveOfflineSnapshot(snapshot) {
    if (typeof indexedDB === "undefined")
        throw new Error("Offline storage is unavailable in this browser.");
    const db = await openDatabase();
    try {
        await new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE, "readwrite");
            transaction.objectStore(STORE).put(snapshot);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error ?? new Error("Could not save the offline copy."));
            transaction.onabort = () => reject(transaction.error ?? new Error("Offline storage is full."));
        });
        setActiveOfflineAccount(snapshot.account.id);
    }
    finally {
        db.close();
    }
}
export async function removeOfflineSnapshot(accountId = activeOfflineAccount()) {
    if (!accountId || typeof indexedDB === "undefined")
        return;
    const db = await openDatabase();
    try {
        await new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE, "readwrite");
            transaction.objectStore(STORE).delete(accountId);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error ?? new Error("Could not remove the offline copy."));
        });
        if (activeOfflineAccount() === accountId) {
            try {
                localStorage.removeItem(ACTIVE_ACCOUNT);
            }
            catch { /* The deleted database record is no longer accessible. */ }
        }
    }
    finally {
        db.close();
    }
}
