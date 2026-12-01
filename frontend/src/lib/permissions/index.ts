export type AccessLevel = 'OWNER' | 'EDIT' | 'VIEW' | 'NONE'
// Spring verifies ownership on every data request and write. This controls presentation only.
export async function getAccessLevelForOwner(userId: string, type: string, id: string, ownerId: string): Promise<AccessLevel> {
  if (userId === ownerId) return 'OWNER'
  if (!['NOTE','REVIEWER','QUIZ'].includes(type)) return 'NONE'
  const { spring } = await import('@/integration/spring')
  return (await spring<{ permission: AccessLevel }>(`/api/share/access?resourceType=${type}&resourceId=${encodeURIComponent(id)}`).catch(() => null))?.permission ?? 'NONE'
}
export async function getAccessLevel(userId: string, type: string, id: string): Promise<AccessLevel> { const { prisma } = await import('@/lib/db'); const item = await prisma[type.toLowerCase()].findUnique({ where: { id } }); return item?.ownerId === userId ? 'OWNER' : 'NONE' }
export const canView = async (userId: string, type: string, id: string) => await getAccessLevel(userId, type, id) !== 'NONE'
export const canEdit = async (userId: string, type: string, id: string) => await getAccessLevel(userId, type, id) === 'OWNER'
export const isOwner = canEdit
