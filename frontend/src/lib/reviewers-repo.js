/**
 * ============================================================================
 * FILE: src/lib/reviewers-repo.js
 * PURPOSE:
 *   Shared utility/domain module for Reviewers Repo (createReviewer, updateReviewer, findReviewerById, findReviewersByIds, findReviewersByOwner).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - REST API / Data    : data repository/model queries backed by Spring Boot API
 * ============================================================================
 */
import { prisma } from "@/lib/db";
import { compressText, decompressText } from "@/lib/compression";
function hydrate(reviewer) {
    return { ...reviewer, content: decompressText(reviewer.content) };
}
export async function createReviewer(data) {
    const created = await prisma.reviewer.create({
        data: {
            ownerId: data.ownerId,
            title: data.title,
            description: data.description,
            style: data.style,
            content: compressText(data.content),
            noteLinks: { create: data.noteIds.map((noteId) => ({ noteId })) },
        },
    });
    return hydrate(created);
}
export async function updateReviewer(id, data) {
    const updated = await prisma.reviewer.update({
        where: { id },
        data: { ...data, content: data.content !== undefined ? compressText(data.content) : undefined },
    });
    return hydrate(updated);
}
export async function findReviewerById(id, include) {
    const reviewer = await prisma.reviewer.findUnique({ where: { id }, include });
    return reviewer ? hydrate(reviewer) : null;
}
export async function findReviewersByIds(ids) {
    if (ids.length === 0)
        return [];
    const reviewers = await prisma.reviewer.findMany({ where: { id: { in: ids } } });
    return reviewers.map(hydrate);
}
export async function findReviewersByOwner(ownerId) {
    const reviewers = await prisma.reviewer.findMany({ where: { ownerId }, orderBy: { updatedAt: "desc" } });
    return reviewers.map(hydrate);
}
