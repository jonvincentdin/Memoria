/**
 * ============================================================================
 * FILE: src/lib/collections/access.js
 * PURPOSE:
 *   Shared Collections utility/domain module for Access (collectionAccessCookieName, validCollectionAccessToken).
 * ============================================================================
 */
// Public collection authorization must be supplied by the backend, never a browser-held secret.
export function collectionAccessCookieName(slug) { return `memora_collection_${slug}`; }
export function validCollectionAccessToken(_slug, _value) { return false; }
