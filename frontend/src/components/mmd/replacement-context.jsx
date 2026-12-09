"use client";
import { createContext, useContext } from "react";
const ReplacementContext = createContext(undefined);
export function MmdReplacementProvider({ onReplace, children }) {
    return <ReplacementContext.Provider value={onReplace}>{children}</ReplacementContext.Provider>;
}
export function useMmdReplacement() {
    return useContext(ReplacementContext);
}
