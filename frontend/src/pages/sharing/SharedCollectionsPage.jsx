/**
 * ============================================================================
 * FILE: src/pages/sharing/SharedCollectionsPage.jsx
 * PURPOSE:
 *   Route-level page component for the Sharing section (LegacyCollectionsPage).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : redirect() (via react-router-dom)
 * ============================================================================
 */
import { redirect } from "next/navigation";
export default function LegacyCollectionsPage() {
    redirect("/books");
}
