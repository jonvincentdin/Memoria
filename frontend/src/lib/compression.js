/**
 * ============================================================================
 * FILE: src/lib/compression.js
 * PURPOSE:
 *   Shared utility/domain module for Compression (compressText, decompressText).
 * ============================================================================
 */
// Spring stores and returns document content as text, so no browser compression layer is needed.
export const compressText = (text) => text;
export const decompressText = (text) => typeof text === 'string' ? text : '';
