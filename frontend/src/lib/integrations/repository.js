/**
 * ============================================================================
 * FILE: src/lib/integrations/repository.js
 * PURPOSE:
 *   Shared Integrations utility/domain module for Repository (integrationStatus, connectionStatuses).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - REST API / Data    : REST endpoints (/api/integrations)
 * ============================================================================
 */
import { read } from '@/integration/spring';
/** OAuth tokens stay on the Spring server; this only reads which accounts are connected. */
export const integrationStatus = () => read('/api/integrations');
export async function connectionStatuses(_userId) { return (await integrationStatus()).connections; }
