/**
 * ============================================================================
 * FILE: src/compat/link.jsx
 * PURPOSE:
 *   Shared `<Link>` component wrapping `react-router-dom`'s `<Link>` for
 *   client-side SPA transitions while falling back to a native `<a>` element
 *   for external URLs, downloads, new-tab targets, and `/api/` endpoints.
 *
 * REACT CONCEPTS APPLIED:
 *   - `forwardRef` : Forwards DOM anchor refs cleanly to the underlying link.
 *   - Routing & Navigation (`react-router-dom`): Uses `<Link to={...} />`
 *     to perform client-side navigation without full page reloads.
 * ============================================================================
 */

import { forwardRef } from 'react';
import { Link as RouterLink } from 'react-router-dom';

export default forwardRef(function Link({ href, replace, scroll, prefetch: _prefetch, onNavigate, onClick, ...props }, ref) {
    const path = typeof href === 'string'
        ? href
        : `${href.pathname || ''}${href.query ? '?' + new URLSearchParams(href.query) : ''}`;
    const isInternal = path.startsWith('/') && !path.startsWith('/api/') && !props.target && !props.download;

    function handleClick(event) {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (onNavigate) {
            const navigation = { prevented: false, preventDefault() { this.prevented = true; } };
            onNavigate(navigation);
            if (navigation.prevented) {
                event.preventDefault();
                return;
            }
        }
        if (isInternal && scroll !== false) {
            window.scrollTo(0, 0);
        }
    }

    if (!isInternal) {
        return <a {...props} href={path} ref={ref} onClick={handleClick} />;
    }

    return <RouterLink {...props} to={path} replace={replace} ref={ref} onClick={handleClick} />;
});
