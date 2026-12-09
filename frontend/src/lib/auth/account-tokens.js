/**
 * ============================================================================
 * FILE: src/lib/auth/account-tokens.js
 * PURPOSE:
 *   Shared Auth utility/domain module for Account Tokens (issueAccountToken, issueAccountCode, consumeAccountToken, consumeAccountCode, deleteExpiredAccountTokens).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - REST API / Data    : data repository/model queries backed by Spring Boot API
 * ============================================================================
 */
import { createHash, randomBytes, randomInt } from "crypto";
import { prisma } from "@/lib/db";
function hashToken(token) {
    return createHash("sha256").update(token).digest("hex");
}
export async function issueAccountToken(userId, type, lifetimeMinutes) {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + lifetimeMinutes * 60_000);
    await prisma.$transaction([
        prisma.accountToken.deleteMany({ where: { userId, type, usedAt: null } }),
        prisma.accountToken.create({ data: { userId, type, tokenHash: hashToken(token), expiresAt } }),
    ]);
    return { token, expiresAt };
}
export async function issueAccountCode(userId, type, lifetimeMinutes) {
    const code = randomInt(100_000, 1_000_000).toString();
    const expiresAt = new Date(Date.now() + lifetimeMinutes * 60_000);
    await prisma.$transaction([
        // Only the newest verification code should ever work. Removing older
        // records also prevents a rare unique-hash collision if a code repeats.
        prisma.accountToken.deleteMany({ where: { userId, type } }),
        prisma.accountToken.create({ data: { userId, type, tokenHash: hashToken(`${userId}:${code}`), expiresAt } }),
    ]);
    return { code, expiresAt };
}
export async function consumeAccountToken(token, type) {
    const record = await prisma.accountToken.findUnique({
        where: { tokenHash: hashToken(token) },
        include: { user: { select: { id: true, email: true, name: true } } },
    });
    if (!record || record.type !== type || record.usedAt || record.expiresAt <= new Date())
        return null;
    const claimed = await prisma.accountToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
    });
    return claimed.count === 1 ? record.user : null;
}
export async function consumeAccountCode(email, code, type) {
    const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase().trim() },
        select: { id: true, email: true, name: true },
    });
    if (!user)
        return null;
    const record = await prisma.accountToken.findUnique({
        where: { tokenHash: hashToken(`${user.id}:${code}`) },
    });
    if (!record || record.userId !== user.id || record.type !== type || record.usedAt || record.expiresAt <= new Date())
        return null;
    const claimed = await prisma.accountToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
    });
    return claimed.count === 1 ? user : null;
}
export async function deleteExpiredAccountTokens() {
    return prisma.accountToken.deleteMany({ where: { OR: [{ expiresAt: { lt: new Date() } }, { usedAt: { not: null } }] } });
}
