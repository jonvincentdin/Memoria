/**
 * ============================================================================
 * FILE: src/lib/mmd/export-helpers.js
 * PURPOSE:
 *   Shared Mmd utility/domain module for Export Helpers (isCalloutBlock, getBlockLabel, getSectionHeading, getDiagramPlaceholderText, getImageRequestPlaceholderText, getSvgPlaceholderText).
 * ============================================================================
 */
/**
 * Compatibility helpers for the legacy synchronous build functions in
 * lib/pdf-export.ts and lib/word-export.ts.
 *
 * User-facing downloads now use the canonical browser-rendered export
 * surface. These helpers remain for backwards-compatible callers and only
 * decide what text to show; they do not control PDF or DOCX layout.
 */
const CALLOUT_LABELS = {
    note: "Note",
    tip: "Tip",
    warning: "Warning",
    danger: "Danger",
    info: "Info",
    success: "Success",
};
const CALLOUT_NAMES = new Set(Object.keys(CALLOUT_LABELS));
export function isCalloutBlock(name) {
    return CALLOUT_NAMES.has(name);
}
/** The bold label line shown above a block's body in both exporters.
 * Empty string means "no label line" (e.g. section, columns/column,
 * which are purely structural). */
export function getBlockLabel(node) {
    switch (node.block) {
        case "note":
        case "tip":
        case "warning":
        case "danger":
        case "info":
        case "success":
            return node.attrs.title || CALLOUT_LABELS[node.block];
        case "definition":
            return `Definition: ${node.attrs.term}`;
        case "key-concept":
            return "Key Concept";
        case "example":
            return node.attrs.title || "Example";
        case "important":
            return "Important";
        case "summary":
            return "Summary";
        case "math":
            return `Math: ${node.attrs.formula}`;
        case "card":
            return node.attrs.title || "";
        case "details":
            return `${node.attrs.title || "Details"}  (expandable in-app)`;
        default:
            return "";
    }
}
export function getSectionHeading(node) {
    return { title: node.attrs.title, subtitle: node.attrs.subtitle };
}
export function getDiagramPlaceholderText(node) {
    const caption = node.attrs.caption ? ` — ${node.attrs.caption}` : "";
    return `[Diagram not available in export: ${node.attrs.id}${caption}]`;
}
export function getImageRequestPlaceholderText(node) {
    return `[Image pending — ${node.attrs.purpose}]`;
}
export function getSvgPlaceholderText(node) {
    const caption = node.attrs.caption ? ` (${node.attrs.caption})` : "";
    return `[SVG visual not included in export: ${node.attrs.alt}${caption}]`;
}
export function getImagePlaceholderText(node) {
    const caption = node.attrs.caption ? ` (${node.attrs.caption})` : "";
    return `[Image not included in export: ${node.attrs.alt}${caption}]`;
}
export function getUnsupportedBlockText(reason) {
    return `[Unsupported content: ${reason}]`;
}
