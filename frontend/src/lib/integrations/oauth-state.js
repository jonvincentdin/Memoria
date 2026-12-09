/**
 * ============================================================================
 * FILE: src/lib/integrations/oauth-state.js
 * PURPOSE:
 *   Shared Integrations utility/domain module for Oauth State (oauthCookieName, createOAuthState, verifyOAuthState).
 * ============================================================================
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
export const oauthCookieName = (provider) => `memoria-oauth-${provider}`;
function signingSecret() {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!secret)
        throw new Error("Missing AUTH_SECRET.");
    return secret;
}
export function createOAuthState(userId, provider) {
    const payload = { userId, provider, expiresAt: Date.now() + 10 * 60_000, nonce: randomBytes(16).toString("hex") };
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = createHmac("sha256", signingSecret()).update(encoded).digest("base64url");
    return `${encoded}.${signature}`;
}
export function verifyOAuthState(state, userId, provider) {
    const [encoded, supplied, extra] = state.split(".");
    if (extra !== undefined)
        return false;
    if (!encoded || !supplied)
        return false;
    const expected = createHmac("sha256", signingSecret()).update(encoded).digest();
    const suppliedBuffer = Buffer.from(supplied, "base64url");
    if (expected.length !== suppliedBuffer.length || !timingSafeEqual(expected, suppliedBuffer))
        return false;
    try {
        const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
        return payload.userId === userId && payload.provider === provider && payload.expiresAt > Date.now();
    }
    catch {
        return false;
    }
}
