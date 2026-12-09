/**
 * ============================================================================
 * FILE: src/lib/svg/namespace.js
 * PURPOSE:
 *   Shared Svg utility/domain module for Namespace (namespaceSvgIds).
 * ============================================================================
 */
/** Isolates local SVG references so two figures cannot steal each other's gradients or markers. Call after sanitization. */
export function namespaceSvgIds(markup, prefix) {
    const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, "");
    const ids = new Map([...markup.matchAll(/\bid="([^"]+)"/g)].map(match => [match[1], `figure-${safePrefix}-${match[1]}`]));
    return markup
        .replace(/\bid="([^"]+)"/g, (_, id) => `id="${ids.get(id)}"`)
        .replace(/url\(\s*#([\w:.-]+)\s*\)/g, (value, id) => ids.has(id) ? `url(#${ids.get(id)})` : value)
        .replace(/\bhref="#([^"]+)"/g, (value, id) => ids.has(id) ? `href="#${ids.get(id)}"` : value)
        .replace(/\b(aria-labelledby|aria-describedby)="([^"]+)"/g, (_, attribute, values) => `${attribute}="${values.split(/\s+/).map(id => ids.get(id) || id).join(" ")}"`);
}
