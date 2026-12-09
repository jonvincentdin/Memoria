/**
 * ============================================================================
 * FILE: src/lib/media/repo.js
 * PURPOSE:
 *   Shared Media utility/domain module for Repo (createMedia, findMedia).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - REST API / Data    : data repository/model queries backed by Spring Boot API
 * ============================================================================
 */
import { prisma } from "@/lib/db";
export async function createMedia(input) {
    return prisma.media.create({ data: { ownerId: input.ownerId, data: input.bytes, mimeType: input.mimeType, kind: input.kind ?? "UPLOADED" } });
}
export async function findMedia(id, ownerId) {
    return prisma.media.findFirst({ where: { id, ownerId }, select: { data: true, mimeType: true } });
}
