/**
 * ============================================================================
 * FILE: src/lib/integrations/config.js
 * PURPOSE:
 *   Shared Integrations utility/domain module for Config (isProviderConfigured).
 * ============================================================================
 */
import { integrationStatus } from './repository';
export async function isProviderConfigured(provider) {
    return (await integrationStatus().catch(() => null))?.configured[provider] ?? false;
}
