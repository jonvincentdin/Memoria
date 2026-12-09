/**
 * ============================================================================
 * FILE: src/components/mmd/replacement-context.jsx
 * PURPOSE:
 *   Mmd React UI component: Replacement Context (MmdReplacementProvider, useMmdReplacement).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useContext, useMmdReplacement
 *   - State Management   : shared React Context
 * ============================================================================
 */
"use client";
import { createContext, useContext } from "react";
const ReplacementContext = createContext(undefined);
export function MmdReplacementProvider({ onReplace, children }) {
    return <ReplacementContext.Provider value={onReplace}>{children}</ReplacementContext.Provider>;
}
export function useMmdReplacement() {
    return useContext(ReplacementContext);
}
