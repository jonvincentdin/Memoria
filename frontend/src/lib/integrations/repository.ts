import { read } from '@/integration/spring'

type Provider = 'google' | 'notion'
export type IntegrationStatus = { connections: Array<{ provider: Provider; metadata: { email?: string; workspaceName?: string } | null }>; configured: Record<Provider, boolean> }

/** OAuth tokens stay on the Spring server; this only reads which accounts are connected. */
export const integrationStatus = () => read<IntegrationStatus>('/api/integrations')
export async function connectionStatuses(_userId: string) { return (await integrationStatus()).connections }
