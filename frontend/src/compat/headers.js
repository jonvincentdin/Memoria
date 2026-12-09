/**
 * ============================================================================
 * FILE: src/compat/headers.js
 * PURPOSE:
 *   Compatibility adapter module for Headers (headers, cookies), bridging framework imports to React + Vite.
 * ============================================================================
 */
export async function headers() { return new Headers(); }
export async function cookies() { return { get: (_key) => undefined, getAll: () => [] }; }
