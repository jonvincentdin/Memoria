import { redirect } from "next/navigation";
export default async function LegacyCollectionDetailPage({ params }) {
    const { id } = await params;
    redirect(`/books/${id}`);
}
