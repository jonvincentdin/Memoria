/**
 * ============================================================================
 * FILE: src/pages/workspaces/WorkspacesPage.jsx
 * PURPOSE:
 *   Route-level page component for the Workspaces section (metadata, WorkspacesPage).
 * ============================================================================
 */
import { WorkspaceList } from "@/components/workspaces/workspace-list";
export const metadata = { title: "Workspaces | Memoria", robots: { index: false, follow: false } };
export default function WorkspacesPage() { return <WorkspaceList />; }
