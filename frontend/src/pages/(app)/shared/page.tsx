import { Share2 } from "lucide-react";
import { spring } from "@/integration/spring";
import { requireUser } from "@/lib/auth/session";
import { EmptyState } from "@/components/ui/empty-state";
import { PageDescription, PageHeader, PageHeaderContent, PageShell, PageTitle } from "@/components/ui/page";
import { ResourceCard, type ResourceKind } from "@/components/library/resource-card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils";

const resourceRoutes: Record<string, string> = { NOTE: "/notes", REVIEWER: "/reviewers", QUIZ: "/quizzes", DIAGRAM: "/diagrams" };
const resourceKinds: Record<string, ResourceKind> = { NOTE: "note", REVIEWER: "reviewer", QUIZ: "quiz", DIAGRAM: "diagram" };

export default async function SharedWithMePage() {
  await requireUser();
  const incoming = await spring<{ shares: Array<{ id: string; resourceType: string; resourceId: string; title: string; permission: string; createdAt: string; owner: { name: string; email: string } }>; books: Array<{ id: string; permission: string; createdAt: string; collection: { id: string; slug: string; title: string; owner: { name: string; email: string }; _count: { items: number } } }> }>("/api/share/incoming");
  const shares = incoming.shares.map((share) => ({ ...share, createdAt: new Date(share.createdAt) }));
  const bookMemberships = incoming.books.map((book) => ({ ...book, createdAt: new Date(book.createdAt) }));
  const titleMap = new Map(shares.map((share) => [share.resourceId, share.title]));

  return (
    <PageShell className="max-w-5xl">
      <PageHeader><PageHeaderContent><PageTitle>Shared with me</PageTitle><PageDescription>Books, notes, and study resources other people have invited you to use.</PageDescription></PageHeaderContent></PageHeader>

      {shares.length === 0 && bookMemberships.length === 0 ? (
        <EmptyState icon={Share2} title="Nothing shared with you yet" description="When someone shares a Book or study resource with your account, it will appear here." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {bookMemberships.map(({ collection, id, createdAt, permission }) => (
            <ResourceCard key={id} href={permission === "EDIT" ? `/books/${collection.id}` : `/c/${collection.slug}`} kind="book" title={collection.title} badge={`${collection._count.items} items`} meta={formatRelativeTime(createdAt)} description={`Shared by ${collection.owner.name || collection.owner.email}`}>
              <Badge tone={permission === "EDIT" ? "accent" : "neutral"}>{permission}</Badge>
            </ResourceCard>
          ))}
          {shares.map((share) => {
            const route = resourceRoutes[share.resourceType] ?? "/shared";
            const href = share.resourceType === "DIAGRAM" ? route : `${route}/${share.resourceId}`;
            return (
              <ResourceCard key={share.id} href={href} kind={resourceKinds[share.resourceType] ?? "note"} title={titleMap.get(share.resourceId) ?? "Unavailable resource"} badge={share.resourceType === "NOTE" ? "Note" : share.resourceType} meta={formatRelativeTime(share.createdAt)} description={`Shared by ${share.owner.name || share.owner.email}`}>
                <Badge tone={share.permission === "EDIT" ? "accent" : "neutral"}>{share.permission}</Badge>
              </ResourceCard>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
