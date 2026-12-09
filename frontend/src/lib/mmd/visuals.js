/**
 * ============================================================================
 * FILE: src/lib/mmd/visuals.js
 * PURPOSE:
 *   Shared Mmd utility/domain module for Visuals (escapeMmdAttribute, buildMediaImageBlock).
 * ============================================================================
 */
export function escapeMmdAttribute(value) {
    return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
export function buildMediaImageBlock(input) {
    const caption = input.caption ? ` caption="${escapeMmdAttribute(input.caption)}"` : "";
    return `:::image{src="media://${escapeMmdAttribute(input.mediaId)}" alt="${escapeMmdAttribute(input.alt)}"${caption}}\n:::`;
}
