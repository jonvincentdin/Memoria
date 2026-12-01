import { integrationStatus } from './repository'

export async function isProviderConfigured(provider: 'google' | 'notion') {
  return (await integrationStatus().catch(() => null))?.configured[provider] ?? false
}
