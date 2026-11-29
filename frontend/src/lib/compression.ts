// Spring stores and returns document content as text, so no browser compression layer is needed.
export const compressText = (text: string) => text
export const decompressText = (text: unknown): string => typeof text === 'string' ? text : ''
