/**
 * ============================================================================
 * FILE: src/lib/workspaces/http.js
 * PURPOSE:
 *   Shared Workspaces utility/domain module for Http (workspaceRoute).
 * ============================================================================
 */
import { NextResponse } from "next/server";
import { withApiErrorHandling } from "@/lib/api/handler";
import { WorkspaceError } from "./repository";
export function workspaceRoute(handler) {
    return withApiErrorHandling(async (request, ...args) => {
        try {
            const response = await handler(request, ...args);
            response.headers.set("Cache-Control", "private, no-store");
            return response;
        }
        catch (error) {
            if (error instanceof WorkspaceError)
                return NextResponse.json({ error: error.message, ...error.details }, { status: error.status, headers: { "Cache-Control": "private, no-store" } });
            throw error;
        }
    });
}
