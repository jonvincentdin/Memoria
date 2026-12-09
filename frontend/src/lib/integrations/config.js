import { integrationStatus } from './repository';
export async function isProviderConfigured(provider) {
    return (await integrationStatus().catch(() => null))?.configured[provider] ?? false;
}
