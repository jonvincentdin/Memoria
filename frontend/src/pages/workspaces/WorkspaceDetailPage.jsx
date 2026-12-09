/**
 * ============================================================================
 * FILE: src/pages/workspaces/WorkspaceDetailPage.jsx
 * PURPOSE:
 *   Route-level page component for the Workspaces section (metadata, WorkspacePage).
 * ============================================================================
 */
import { WorkspaceDetail } from "@/components/workspaces/workspace-detail";
export const metadata = { title: "Shared workspace | Memoria", robots: { index: false, follow: false } };
export default async function WorkspacePage({ params }) { return <WorkspaceDetail id={(await params).id}/>; }
