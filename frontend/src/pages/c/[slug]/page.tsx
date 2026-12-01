import { resolveBookDocument } from "@/lib/books/resolve";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PublicCollectionView } from "@/components/collections/public-collection-view";
import { CollectionPasswordGate } from "@/components/collections/collection-password-gate";
import { readSubjects } from "@/lib/books/notebooks";
import { questionView } from "@/lib/db";
import type { PublicCollection } from "@/lib/share-collections-repo";

/** Spring checks publishing, expiry, password and membership; this page only renders the answer. */
async function loadBook(slug: string) {
  const response = await fetch(`/api/public/books/${encodeURIComponent(slug)}`, { cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (response.status === 403 && data?.passwordRequired) return { locked: true as const, title: String(data.title) };
  if (!response.ok || !data) return null;
  return { locked: false as const, data };
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const book = await loadBook((await props.params).slug).catch(() => null);
  if (!book || book.locked) return { title: "Private Book — Memoria" };
  return { title: `${book.data.title} — Memoria`, description: book.data.description ?? "A Book shared on Memoria." };
}

// Public page — no (app) layout, no session required.
export default async function PublicCollectionPage(props: { params: Promise<{ slug: string }>; searchParams: Promise<{ view?: string }> }) {
  const params = await props.params;
  const guestPreview = (await props.searchParams).view === "guest";
  const book = await loadBook(params.slug);
  if (!book) notFound();
  if (book.locked) return <CollectionPasswordGate slug={params.slug} title={book.title} />;
  const { data } = book;
  const collection = { ...data, subjects: readSubjects(data.subjects), quizzes: data.quizzes.map((quiz: any) => ({ ...quiz, questions: quiz.questions.map(questionView) })), viewerUserId: guestPreview ? null : data.viewerUserId } as PublicCollection;
  return <PublicCollectionView guestPreview={guestPreview} collection={collection} book={await resolveBookDocument(collection, data.ownerId)} />;
}
