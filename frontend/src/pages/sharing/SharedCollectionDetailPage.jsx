/**
 * ============================================================================
 * FILE: src/pages/sharing/SharedCollectionDetailPage.jsx
 * PURPOSE:
 *   Route-level page component for the Sharing section (LegacyCollectionDetailPage).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : redirect() (via react-router-dom)
 * ============================================================================
 */
import { redirect } from "next/navigation";
export default async function LegacyCollectionDetailPage({ params }) {
    const { id } = await params;
    redirect(`/books/${id}`);
}
