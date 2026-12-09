/**
 * ============================================================================
 * FILE: src/lib/books/notebooks.js
 * PURPOSE:
 *   Shared Books utility/domain module for Notebooks (subjectsSchema, readSubjects, bookmarksSchema, readBookmarks, subjectOrder).
 * ============================================================================
 */
import { z } from "zod";
export const subjectsSchema = z.array(z.object({ id: z.string().min(1).max(80), title: z.string().trim().min(1).max(120) }).strict()).max(50)
    .refine(rows => new Set(rows.map(row => row.id)).size === rows.length, "Subject IDs must be unique.");
export const readSubjects = (value) => subjectsSchema.safeParse(value).data ?? [];
export const bookmarksSchema = z.array(z.object({
    id: z.string().min(1).max(100), chapterId: z.string().max(100).nullable(),
    pageOffset: z.number().int().min(0).max(10000), label: z.string().trim().min(1).max(200),
}).strict()).max(100).refine(rows => new Set(rows.map(row => row.id)).size === rows.length, "Bookmark IDs must be unique.");
export const readBookmarks = (value) => bookmarksSchema.safeParse(value).data ?? [];
export function subjectOrder(items, subjects) {
    const rank = new Map(subjects.map((subject, index) => [subject.id, index]));
    return [...items].sort((a, b) => (rank.get(a.subjectId ?? "") ?? subjects.length) - (rank.get(b.subjectId ?? "") ?? subjects.length));
}
