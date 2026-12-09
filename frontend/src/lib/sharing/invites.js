/**
 * ============================================================================
 * FILE: src/lib/sharing/invites.js
 * PURPOSE:
 *   Shared Sharing utility/domain module for Invites (acceptPendingInvites).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - REST API / Data    : data repository/model queries backed by Spring Boot API
 * ============================================================================
 */
import { prisma } from "@/lib/db";
export async function acceptPendingInvites(userId, email) {
    const normalizedEmail = email.toLowerCase().trim();
    const invites = await prisma.resourceInvite.findMany({ where: { email: normalizedEmail, expiresAt: { gt: new Date() } } });
    if (!invites.length)
        return 0;
    await prisma.$transaction([
        ...invites.map((invite) => prisma.resourceShare.upsert({
            where: { resourceId_resourceType_userId: { resourceId: invite.resourceId, resourceType: invite.resourceType, userId } },
            create: { resourceId: invite.resourceId, resourceType: invite.resourceType, ownerId: invite.ownerId, userId, permission: invite.permission },
            update: { permission: invite.permission },
        })),
        prisma.resourceInvite.deleteMany({ where: { id: { in: invites.map((invite) => invite.id) } } }),
    ]);
    return invites.length;
}
