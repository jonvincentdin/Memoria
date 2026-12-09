/**
 * ============================================================================
 * FILE: src/lib/books/resolve.js
 * PURPOSE:
 *   Shared Books utility/domain module for Resolve (resolveBookDocument).
 * ============================================================================
 */
import { resolveDiagramImages } from "@/lib/diagrams/images";
import { collectionBookDocument } from "@/lib/books/document";
import { parseMmd } from "@/lib/mmd/parser";
import { findDiagramById } from "@/lib/diagrams/repo";
import { diagramToSvg } from "@/lib/diagrams/svg";
import { findMedia } from "@/lib/media/repo";
const base64 = (text) => btoa(Array.from(new TextEncoder().encode(text), byte => String.fromCharCode(byte)).join(""));
/** Call only after book access checks. Share only assets owned by the book's
 * owner and explicitly embedded in its chapters; never resolve arbitrary IDs. */
export async function resolveBookDocument(collection, ownerId) {
    const book = collectionBookDocument(collection);
    const references = new Set();
    function visit(nodes) {
        for (const node of nodes)
            if (node.type === "block") {
                if (node.block === "diagram")
                    references.add(`diagram://${node.attrs.id}`);
                if (node.block === "image" && node.attrs.src.startsWith("media://"))
                    references.add(node.attrs.src);
                visit(node.children);
            }
    }
    book.chapters.forEach(chapter => visit(parseMmd(chapter.content).children));
    const assets = {};
    // Bounded batches prevent a large book from exhausting the database pool.
    const refs = [...references];
    for (let i = 0; i < refs.length; i += 8)
        await Promise.all(refs.slice(i, i + 8).map(async (ref) => {
            assets[ref] = null;
            try {
                if (ref.startsWith("diagram://")) {
                    const diagram = await findDiagramById(ref.slice(10));
                    if (diagram?.ownerId === ownerId)
                        assets[ref] = `data:image/svg+xml;base64,${base64(diagramToSvg(diagram.data, await resolveDiagramImages(diagram.data, diagram.ownerId)))}`;
                }
                else {
                    const media = await findMedia(ref.slice(8), ownerId);
                    if (media)
                        assets[ref] = `data:${media.mimeType};base64,${media.data.toString("base64")}`;
                }
            }
            catch {
                // shortcut: visitors can't load the owner's diagrams/media yet, so those embeds render empty.
            }
        }));
    return { ...book, assets };
}
