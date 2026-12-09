/**
 * ============================================================================
 * FILE: src/components/offline/use-offline-status.js
 * PURPOSE:
 *   Offline React UI component: Use Offline Status (useConnection, useOfflineStatus, refreshOfflineStatus).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useState, useEffect, useConnection, useOfflineStatus
 *   - State Management   : local component state (`useState`)
 * ============================================================================
 */
"use client";
import { useEffect, useState } from "react";
import { offlineCommand } from "@/lib/offline/client";
import { isLocalSession } from "@/lib/offline/local-session";
export function useConnection() {
    const [connection, setConnection] = useState({ online: true, localSession: false });
    useEffect(() => {
        const update = () => setConnection({ online: navigator.onLine, localSession: isLocalSession() });
        update();
        for (const event of ["online", "offline", "memoria:connection"])
            window.addEventListener(event, update);
        return () => { for (const event of ["online", "offline", "memoria:connection"])
            window.removeEventListener(event, update); };
    }, []);
    return connection;
}
/** Reads the worker's real state; polls quickly only while preparing or syncing. */
export function useOfflineStatus() {
    const connection = useConnection();
    const [status, setStatus] = useState();
    const [error, setError] = useState("");
    useEffect(() => {
        let alive = true;
        let timer = 0;
        const load = async () => {
            window.clearTimeout(timer);
            try {
                const next = await offlineCommand("STATUS");
                if (!alive)
                    return;
                setStatus(next);
                setError("");
                const busy = next.preparation?.state === "preparing" || next.synchronization?.state === "syncing";
                timer = window.setTimeout(() => void load(), busy ? 1000 : 15_000);
            }
            catch (caught) {
                if (alive) {
                    setStatus(undefined);
                    setError(caught instanceof Error ? caught.message : "Offline access is unavailable.");
                }
            }
        };
        void load();
        const refresh = () => void load();
        window.addEventListener("memoria:offline-refresh", refresh);
        return () => { alive = false; window.clearTimeout(timer); window.removeEventListener("memoria:offline-refresh", refresh); };
    }, []);
    return { ...connection, status, error };
}
export function refreshOfflineStatus() { window.dispatchEvent(new Event("memoria:offline-refresh")); }
