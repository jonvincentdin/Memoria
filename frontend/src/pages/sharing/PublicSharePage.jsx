/**
 * ============================================================================
 * FILE: src/pages/sharing/PublicSharePage.jsx
 * PURPOSE:
 *   Route-level page component for the Sharing section (generateMetadata, SharedMemoryPage).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : notFound(), <Link> (via react-router-dom)
 *   - REST API / Data    : HTTP requests via `fetch` / Spring API client
 * ============================================================================
 */
import { MemoryMark } from "@/components/layout/brand";
import { notFound } from "next/navigation";
import Link from "@/components/layout/navigation-link";
import { Users } from "lucide-react";
import { questionView } from "@/lib/db";
import { MarkdownRenderer } from "@/components/markdown/renderer";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { quizChapterMarkdown } from "@/lib/books/document";
async function getSharedMemory(token) {
    const response = await fetch(`/api/public/s/${encodeURIComponent(token)}`);
    if (!response.ok)
        return null;
    const shared = await response.json();
    const kind = { NOTE: "Note", REVIEWER: "Study guide", QUIZ: "Quiz" }[shared.kind];
    if (!kind)
        return null;
    const content = shared.kind === "QUIZ" ? quizChapterMarkdown(shared.questions.map(questionView)) : shared.content;
    return { title: shared.title, description: null, content, kind, ownerName: shared.ownerName };
}
export async function generateMetadata(props) {
    const { token } = await props.params;
    const shared = await getSharedMemory(token);
    if (!shared)
        return { title: "Shared Memory — Memoria" };
    return { title: shared.title + " — Memoria", description: shared.description ?? "Shared for viewing on Memoria." };
}
export default async function SharedMemoryPage(props) {
    const { token } = await props.params;
    const shared = await getSharedMemory(token);
    if (!shared)
        notFound();
    return (<div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-4">
          <Link href="/" className="inline-flex items-center gap-2 font-display text-lg text-ink">
            <MemoryMark className="h-5 w-5 text-accent-dark"/> Memoria
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-10">
        <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-accent-dark"><Users className="h-4 w-4" aria-hidden="true"/>Shared {shared.kind} · View only</p>
        <h1 className="mt-2 break-words font-display text-3xl text-ink">{shared.title}</h1>
        {shared.description && <p className="mt-2 text-sm text-ink-soft">{shared.description}</p>}
        <p className="mt-2 text-xs text-ink-faint">Shared by {shared.ownerName}</p>
        <article className="mt-8 rounded-card border border-line bg-surface p-6 sm:p-8">
          <MarkdownRenderer content={shared.content}/>
        </article>
      </main>
    </div>);
}
