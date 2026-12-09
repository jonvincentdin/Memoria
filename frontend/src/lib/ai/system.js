/**
 * ============================================================================
 * FILE: src/lib/ai/system.js
 * PURPOSE:
 *   Shared Ai utility/domain module for System (aiStatus, hasSystemAiConnection).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - REST API / Data    : REST endpoints (/api/ai/status)
 * ============================================================================
 */
// AI keys stay on the Spring server; the bundle only learns which sources are usable.
import { read } from '@/integration/spring';
export const aiStatus = () => read('/api/ai/status');
export async function hasSystemAiConnection() { return (await aiStatus().catch(() => null))?.systemAvailable ?? false; }
