export async function connectionStatuses(_userId: string): Promise<Array<{ provider: 'google' | 'notion'; metadata: { email?: string; workspaceName?: string } | null }>> { return [] }
