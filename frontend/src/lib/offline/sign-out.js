/**
 * ============================================================================
 * FILE: src/lib/offline/sign-out.js
 * PURPOSE:
 *   Shared Offline utility/domain module for Sign Out (signOut).
 * ============================================================================
 */
"use client";
import { signOut as nextAuthSignOut } from "next-auth/react";
import { lockOffline } from "@/lib/offline/client";
export async function signOut(options) {
    await lockOffline();
    if (navigator.onLine)
        await nextAuthSignOut(options);
    else
        window.location.replace("/login?offline=1");
}
