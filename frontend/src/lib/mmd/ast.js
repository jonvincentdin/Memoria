/**
 * ============================================================================
 * FILE: src/lib/mmd/ast.js
 * PURPOSE:
 *   Shared Mmd utility/domain module for Ast (MMD_VERSION, isBlockNode, isErrorNode, isTextNode).
 * ============================================================================
 */
/**
 * Memoria Markdown (MMD) — Abstract Syntax Tree types.
 *
 * See .context/mmd-spec.md for the full specification these types
 * implement. This file is intentionally dependency-free (no Zod, no
 * React) so it can be imported by the parser, the renderer, and the
 * exporters without pulling in unrelated code.
 */
export const MMD_VERSION = 1;
export function isBlockNode(node) {
    return node.type === "block";
}
export function isErrorNode(node) {
    return node.type === "mmd-error";
}
export function isTextNode(node) {
    return node.type === "markdown";
}
