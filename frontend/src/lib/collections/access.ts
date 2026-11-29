// Public collection authorization must be supplied by the backend, never a browser-held secret.
export function collectionAccessCookieName(slug: string) { return `memora_collection_${slug}` }
export function validCollectionAccessToken(_slug: string, _value?: string) { return false }
