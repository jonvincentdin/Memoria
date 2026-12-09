/**
 * ============================================================================
 * FILE: src/components/layout/navigation-loading.jsx
 * PURPOSE:
 *   Layout React UI component: Navigation Loading (NavigationContext, NavigationLoadingProvider, useRouter).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useState, useMemo, useCallback, useContext, useTransition, useNextRouter
 *   - State Management   : local component state (`useState`), shared React Context
 *   - Routing/Navigation : useRouter() (via react-router-dom)
 * ============================================================================
 */
"use client";
import { createContext, useCallback, useContext, useMemo, useState, useTransition } from "react";
import { useRouter as useNextRouter } from "next/navigation";
import { LoadingState } from "@/components/ui/loading-state";
export const NavigationContext = createContext(null);
export function NavigationLoadingProvider({ children }) {
    const router = useNextRouter();
    const [pending, startTransition] = useTransition();
    const [destination, setDestination] = useState("");
    const navigate = useCallback((href, replace = false, options) => {
        setDestination(href);
        startTransition(() => { if (replace)
            router.replace(href, options);
        else
            router.push(href, options); });
    }, [router]);
    return <NavigationContext.Provider value={navigate}>
    <div aria-hidden={pending || undefined} ref={node => { if (node)
        node.inert = pending; }}>{children}</div>
    {pending && <div className="fixed inset-0 z-[250] overflow-y-auto bg-paper px-page" data-navigation-loading="true">
      <div className="mx-auto max-w-5xl py-8 sm:py-12"><p className="font-display text-2xl text-ink">memoria.</p><LoadingState variant="page" label={navigationLabel(destination)}/></div>
    </div>}
  </NavigationContext.Provider>;
}
function navigationLabel(href) {
    const section = href.split(/[?#]/)[0].split("/").filter(Boolean)[0];
    const names = { dashboard: "your desk", notes: "your notes", reviewers: "your reviewer", quizzes: "your quiz", books: "your book", notebooks: "your notebook", study: "your study session", workspaces: "your workspace", search: "search results", settings: "settings", notifications: "notifications", library: "your library" };
    return `Opening ${names[section] ?? "your page"}…`;
}
/** Programmatic navigation participates in the same immediate loading transition as links. */
export function useRouter() {
    const router = useNextRouter();
    const navigate = useContext(NavigationContext);
    return useMemo(() => navigate ? { ...router, push: (href, options) => navigate(href, false, options), replace: (href, options) => navigate(href, true, options) } : router, [router, navigate]);
}
