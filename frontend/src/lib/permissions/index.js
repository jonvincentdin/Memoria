/**
 * ============================================================================
 * FILE: src/lib/permissions/index.js
 * PURPOSE:
 *   Shared Permissions utility/domain module for Index (getAccessLevelForOwner, getAccessLevel, canView, canEdit, isOwner).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - REST API / Data    : HTTP requests via `fetch` / Spring API client; data repository/model queries backed by Spring Boot API
 * ============================================================================
 */
// Spring verifies ownership on every data request and write. This controls presentation only.
export async function getAccessLevelForOwner(userId, type, id, ownerId) {
    if (userId === ownerId)
        return 'OWNER';
    if (!['NOTE', 'REVIEWER', 'QUIZ'].includes(type))
        return 'NONE';
    const { spring } = await import('@/integration/spring');
    return (await spring(`/api/share/access?resourceType=${type}&resourceId=${encodeURIComponent(id)}`).catch(() => null))?.permission ?? 'NONE';
}
export async function getAccessLevel(userId, type, id) { const { prisma } = await import('@/lib/db'); const item = await prisma[type.toLowerCase()].findUnique({ where: { id } }); return item?.ownerId === userId ? 'OWNER' : 'NONE'; }
export const canView = async (userId, type, id) => await getAccessLevel(userId, type, id) !== 'NONE';
export const canEdit = async (userId, type, id) => await getAccessLevel(userId, type, id) === 'OWNER';
export const isOwner = canEdit;
