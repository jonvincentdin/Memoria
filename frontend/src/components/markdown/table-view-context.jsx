/**
 * ============================================================================
 * FILE: src/components/markdown/table-view-context.jsx
 * PURPOSE:
 *   Markdown React UI component: Table View Context (TableViewContext, TableViewProvider, useDefaultTableView).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useState, useEffect, useMemo, useCallback, useContext, useDefaultTableView
 *   - State Management   : local component state (`useState`), shared React Context, browser storage persistence
 * ============================================================================
 */
"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { readDefaultTableView, saveDefaultTableView, TABLE_VIEW_STORAGE_KEY } from "@/lib/table-view";
export const TableViewContext = createContext({
    defaultTableView: "scroll",
    setDefaultTableView: () => false,
});
export function TableViewProvider({ children }) {
    const [defaultTableView, setView] = useState("scroll");
    useEffect(() => {
        setView(readDefaultTableView());
        const sync = (event) => {
            if (event.storageArea === window.localStorage && (event.key === TABLE_VIEW_STORAGE_KEY || event.key === null))
                setView(readDefaultTableView());
        };
        window.addEventListener("storage", sync);
        return () => window.removeEventListener("storage", sync);
    }, []);
    const setDefaultTableView = useCallback((view) => {
        setView(view);
        return saveDefaultTableView(view);
    }, []);
    const value = useMemo(() => ({ defaultTableView, setDefaultTableView }), [defaultTableView, setDefaultTableView]);
    return <TableViewContext.Provider value={value}>{children}</TableViewContext.Provider>;
}
export function useDefaultTableView() {
    return useContext(TableViewContext);
}
