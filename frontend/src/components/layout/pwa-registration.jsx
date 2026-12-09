/**
 * ============================================================================
 * FILE: src/components/layout/pwa-registration.jsx
 * PURPOSE:
 *   Layout React UI component: Pwa Registration (PwaRegistration).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useEffect
 * ============================================================================
 */
"use client";
import { useEffect } from "react";
export function PwaRegistration() {
    useEffect(() => {
        // OfflineProvider owns the root service worker. Keep installation events
        // here without replacing the encrypted worker with the legacy worker.
        const installAvailable = (event) => {
            event.preventDefault();
            window.memoriaInstallPrompt = event;
            window.dispatchEvent(new Event("memoria:install-available"));
        };
        const installed = () => { window.memoriaInstallPrompt = null; };
        window.addEventListener("beforeinstallprompt", installAvailable);
        window.addEventListener("appinstalled", installed);
        return () => { window.removeEventListener("beforeinstallprompt", installAvailable); window.removeEventListener("appinstalled", installed); };
    }, []);
    return null;
}
