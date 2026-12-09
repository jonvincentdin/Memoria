/**
 * ============================================================================
 * FILE: src/lib/mmd/source-map.js
 * PURPOSE:
 *   Shared Mmd utility/domain module for Source Map (rehypeSourceLines).
 * ============================================================================
 */
const landmarks = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "p", "li", "pre", "table", "tr", "blockquote", "hr"]);
/** Preserve Markdown's original line numbers through the rendered HTML tree. */
export function rehypeSourceLines({ startLine = 1 } = {}) {
    return (tree) => {
        function visit(node) {
            if (node.type === "element" && landmarks.has(node.tagName ?? "") && node.position) {
                node.properties = { ...node.properties,
                    "data-source-line": startLine + node.position.start.line - 1,
                    "data-source-end": startLine + node.position.end.line - 1,
                };
            }
            node.children?.forEach(visit);
        }
        visit(tree);
    };
}
