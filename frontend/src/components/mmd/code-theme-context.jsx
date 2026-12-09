/**
 * ============================================================================
 * FILE: src/components/mmd/code-theme-context.jsx
 * PURPOSE:
 *   Mmd React UI component: Code Theme Context (CodeThemeProvider, useCodeTheme).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useState, useEffect, useMemo, useCallback, useContext, useCodeTheme
 *   - State Management   : local component state (`useState`), shared React Context, browser storage persistence
 * ============================================================================
 */
"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getStoredCodeTheme } from "@/lib/mmd/code-themes";
const STORAGE_KEY = "memora-code-theme";
const CodeThemeContext = createContext(null);
function readStoredCodeTheme() {
    return getStoredCodeTheme();
}
export function CodeThemeProvider({ children }) {
    const [codeTheme, setCodeThemeState] = useState("memoria-dark");
    useEffect(() => setCodeThemeState(readStoredCodeTheme()), []);
    const setCodeTheme = useCallback((next) => {
        setCodeThemeState(next);
        window.localStorage.setItem(STORAGE_KEY, next);
    }, []);
    const value = useMemo(() => ({ codeTheme, setCodeTheme }), [codeTheme, setCodeTheme]);
    return <CodeThemeContext.Provider value={value}>{children}</CodeThemeContext.Provider>;
}
export function useCodeTheme() {
    const value = useContext(CodeThemeContext);
    if (!value)
        throw new Error("useCodeTheme must be used within CodeThemeProvider");
    return value;
}
