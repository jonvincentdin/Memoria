/**
 * ============================================================================
 * FILE: src/components/layout/navigation-link.jsx
 * PURPOSE:
 *   Layout React UI component: Navigation Link.
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useContext
 *   - State Management   : shared React Context
 *   - Routing/Navigation : <Link> (via react-router-dom)
 * ============================================================================
 */
"use client";
import NextLink from "next/link";
import { forwardRef, useContext } from "react";
import { NavigationContext } from "./navigation-loading";
/** Next Link still owns prefetching, modified clicks, downloads and external URLs. */
const NavigationLink = forwardRef(function NavigationLink({ onNavigate, href, replace, scroll, ...props }, ref) {
    const navigate = useContext(NavigationContext);
    return <NextLink {...props} href={href} replace={replace} scroll={scroll} ref={ref} onNavigate={event => {
            let cancelled = false;
            onNavigate?.({ preventDefault: () => { cancelled = true; event.preventDefault(); } });
            if (cancelled || !navigate || typeof href !== "string")
                return;
            const target = new URL(href, window.location.href);
            // Keep anchors and same-page clicks native; do not flash a page skeleton.
            if (target.pathname === window.location.pathname && target.search === window.location.search)
                return;
            event.preventDefault();
            navigate(href, replace, { scroll });
        }}/>;
});
export default NavigationLink;
