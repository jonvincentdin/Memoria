/**
 * ============================================================================
 * FILE: src/pages/offline/OfflinePage.jsx
 * PURPOSE:
 *   Route-level page component for the Offline section (OfflinePage).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : redirect() (via react-router-dom)
 * ============================================================================
 */
import { redirect } from "next/navigation";
export default function OfflinePage() {
    redirect("/login?offline=1");
}
