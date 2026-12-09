/**
 * ============================================================================
 * FILE: src/pages/sharing/PublicCollectionPage.jsx
 * PURPOSE:
 *   Route-level page component for the Sharing section (generateMetadata, PublicCollectionPage).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - Routing/Navigation : notFound() (via react-router-dom)
 *   - REST API / Data    : HTTP requests via `fetch` / Spring API client
 * ============================================================================
 */
import { resolveBookDocument } from "@/lib/books/resolve";
import { notFound } from "next/navigation";
import { PublicCollectionView } from "@/components/collections/public-collection-view";
import { CollectionPasswordGate } from "@/components/collections/collection-password-gate";
import { readSubjects } from "@/lib/books/notebooks";
import { questionView } from "@/lib/db";
/** Spring checks publishing, expiry, password and membership; this page only renders the answer. */
async function loadBook(slug) {
    const response = await fetch(`/api/public/books/${encodeURIComponent(slug)}`, { cache: "no-store" });
    const data = await response.json().catch(() => null);
    if (response.status === 403 && data?.passwordRequired)
        return { locked: true, title: String(data.title) };
    if (!response.ok || !data)
        return null;
    return { locked: false, data };
}
export async function generateMetadata(props) {
    const book = await loadBook((await props.params).slug).catch(() => null);
    if (!book || book.locked)
        return { title: "Private Book — Memoria" };
    return { title: `${book.data.title} — Memoria`, description: book.data.description ?? "A Book shared on Memoria." };
}
// Public page — no (app) layout, no session required.
export default async function PublicCollectionPage(props) {
    const params = await props.params;
    const guestPreview = (await props.searchParams).view === "guest";
    const book = await loadBook(params.slug);
    if (!book)
        notFound();
    if (book.locked)
        return <CollectionPasswordGate slug={params.slug} title={book.title}/>;
    const { data } = book;
    const collection = { ...data, subjects: readSubjects(data.subjects), quizzes: data.quizzes.map((quiz) => ({ ...quiz, questions: quiz.questions.map(questionView) })), viewerUserId: guestPreview ? null : data.viewerUserId };
    return <PublicCollectionView guestPreview={guestPreview} collection={collection} book={await resolveBookDocument(collection, data.ownerId)}/>;
}
