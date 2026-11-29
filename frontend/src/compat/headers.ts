export async function headers() { return new Headers() }
export async function cookies() { return { get: (_key: string): { value: string } | undefined => undefined, getAll: () => [] } }
