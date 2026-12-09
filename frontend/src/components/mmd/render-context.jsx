/**
 * ============================================================================
 * FILE: src/components/mmd/render-context.jsx
 * PURPOSE:
 *   Mmd React UI component: Render Context (MmdRenderProvider, useMmdRenderContext).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useContext, useMmdRenderContext
 *   - State Management   : shared React Context
 * ============================================================================
 */
"use client";
import { createContext, useContext } from "react";
const MmdRenderContext = createContext({ mode: "screen" });
export function MmdRenderProvider({ mode, onSourceLine, assetRegistry, resolvedAssets, children, }) {
    return <MmdRenderContext.Provider value={{ mode, onSourceLine, assetRegistry, resolvedAssets }}>{children}</MmdRenderContext.Provider>;
}
export function useMmdRenderContext() {
    return useContext(MmdRenderContext);
}
