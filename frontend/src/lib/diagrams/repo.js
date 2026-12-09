/**
 * ============================================================================
 * FILE: src/lib/diagrams/repo.js
 * PURPOSE:
 *   Shared Diagrams utility/domain module for Repo (createDiagram, updateDiagram, findDiagramById, findDiagramSummariesByOwner, duplicateDiagram, deleteDiagram).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - REST API / Data    : data repository/model queries backed by Spring Boot API
 * ============================================================================
 */
import { prisma } from "@/lib/db";
import { diagramDataSchema, upgradeDiagram, emptyDiagramV2 } from "@/lib/diagrams/schema";
function hydrate(diagram) {
    const parsed = diagramDataSchema.safeParse(diagram.data);
    // A row that fails to parse (e.g. hand-edited in the DB, or written by
    // a future schema version this build doesn't know about yet) must never
    // crash the caller — fall back to an empty, valid diagram rather than
    // throwing, consistent with the MMD parser's own fail-safe philosophy
    // (mmd-spec.md §7). The raw bytes in the DB are untouched either way;
    // this only affects what this read returns.
    const { previewImage: _previewImage, ...rest } = diagram;
    return { ...rest, data: parsed.success ? upgradeDiagram(parsed.data) : emptyDiagramV2(), loadError: !parsed.success };
}
export async function createDiagram(params) {
    const created = await prisma.diagram.create({
        data: {
            ownerId: params.ownerId,
            title: params.title,
            data: params.data ? upgradeDiagram(params.data) : emptyDiagramV2(),
            schemaVersion: 2,
        },
    });
    return hydrate(created);
}
export async function updateDiagram(id, data) {
    const updated = await prisma.diagram.update({
        where: { id },
        data: { title: data.title, data: data.data ? upgradeDiagram(data.data) : undefined, schemaVersion: data.data ? 2 : undefined },
    });
    return hydrate(updated);
}
export async function findDiagramById(id) {
    const diagram = await prisma.diagram.findUnique({ where: { id } });
    return diagram ? hydrate(diagram) : null;
}
export async function findDiagramSummariesByOwner(ownerId) {
    return prisma.diagram.findMany({
        where: { ownerId },
        orderBy: { updatedAt: "desc" },
        select: { id: true, ownerId: true, title: true, createdAt: true, updatedAt: true },
    });
}
/**
 * Creates a new, independent copy with a fresh id — per the project
 * brief's explicit diagram-duplication requirement ("create a new
 * diagram ID, preserve the original, allow the copy to be edited
 * independently, do not accidentally modify the original"). The preview
 * image is intentionally NOT copied — it'll be regenerated the first
 * time the duplicate is saved from the editor, since copying stale bytes
 * forward risks the preview silently drifting from `data` if the
 * duplicate is edited before ever being re-rendered.
 */
export async function duplicateDiagram(id, ownerId) {
    const original = await prisma.diagram.findUnique({ where: { id } });
    if (!original || original.ownerId !== ownerId)
        return null;
    const copy = await prisma.diagram.create({
        data: {
            ownerId,
            title: `${original.title} (copy)`,
            data: original.data,
            schemaVersion: original.schemaVersion,
        },
    });
    return hydrate(copy);
}
export async function deleteDiagram(id) {
    await prisma.diagram.delete({ where: { id } });
}
/** Stores a rendered PNG/SVG snapshot for export embedding and fast
 * inline preview — see .context/diagram-system.md "Export". Separate
 * from updateDiagram() because the snapshot is produced client-side from
 * the live canvas (a re-render step), not part of the structural data. */
export async function updateDiagramPreview(id, image, mimeType) {
    await prisma.diagram.update({ where: { id }, data: { previewImage: image, previewMimeType: mimeType } });
}
export async function findDiagramPreview(id) {
    const diagram = await prisma.diagram.findUnique({ where: { id }, select: { previewImage: true, previewMimeType: true } });
    if (!diagram?.previewImage || !diagram.previewMimeType)
        return null;
    return { image: Buffer.from(diagram.previewImage), mimeType: diagram.previewMimeType };
}
