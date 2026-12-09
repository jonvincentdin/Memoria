import { WorkspaceDetail } from "@/components/workspaces/workspace-detail";
export const metadata = { title: "Shared workspace | Memoria", robots: { index: false, follow: false } };
export default async function WorkspacePage({ params }) { return <WorkspaceDetail id={(await params).id}/>; }
