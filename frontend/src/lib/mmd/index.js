/**
 * ============================================================================
 * FILE: src/lib/mmd/index.js
 * PURPOSE:
 *   Shared Mmd utility/domain module for Index.
 * ============================================================================
 */
export { MMD_VERSION } from "@/lib/mmd/ast";
export { isBlockNode, isErrorNode, isTextNode } from "@/lib/mmd/ast";
export { BLOCK_DEFS, getBlockDefinition, getSupportedBlockNames } from "@/lib/mmd/spec-blocks";
export { parseMmd, collectMmdErrors, isPlainMarkdown } from "@/lib/mmd/parser";
