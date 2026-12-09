/**
 * ============================================================================
 * FILE: src/lib/export/page-fragments.js
 * PURPOSE:
 *   Shared Export utility/domain module for Page Fragments (fragmentPlacement, measureLayoutTree, cloneLayoutWindow).
 * ============================================================================
 */
export function fragmentPlacement(box, parent, borderLeft = 0, borderTop = 0) {
    return { left: box.left - parent.left - borderLeft, top: box.top - parent.top - borderTop, width: box.width, height: box.height };
}
export function measureLayoutTree(element) {
    const rect = element.getBoundingClientRect(), style = getComputedStyle(element);
    const children = Array.from(element.children);
    const hasOwnText = Array.from(element.childNodes).some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
    const canPrune = children.length > 0 && !hasOwnText && !element.matches("table,svg,math,ul,ol") &&
        children.every(child => !getComputedStyle(child).display.startsWith("inline"));
    const typography = Object.fromEntries([
        "font-family", "font-size", "font-weight", "font-style", "line-height",
        "letter-spacing", "text-align", "text-indent", "color", "white-space",
    ].map(property => [property, style.getPropertyValue(property)]));
    return {
        element, box: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        borderLeft: parseFloat(style.borderLeftWidth) || 0, borderTop: parseFloat(style.borderTopWidth) || 0,
        typography, children: canPrune ? children.map(measureLayoutTree) : null,
    };
}
export function cloneLayoutWindow(tree, from, to, origin) {
    const clone = (item, parent) => {
        const copy = item.element.cloneNode(item.children === null);
        const placement = parent ? fragmentPlacement(item.box, parent.box, parent.borderLeft, parent.borderTop) : { ...item.box, left: 0, top: 0 };
        for (const [property, value] of Object.entries(item.typography))
            copy.style.setProperty(property, value);
        Object.assign(copy.style, {
            position: parent ? "absolute" : "relative", inset: "auto",
            left: `${placement.left}px`, top: `${placement.top}px`,
            width: `${placement.width}px`, height: `${placement.height}px`,
            minWidth: "0", minHeight: "0", maxWidth: "none", maxHeight: "none",
            boxSizing: "border-box", margin: "0", flex: "none",
        });
        for (const child of item.children ?? []) {
            if (child.box.top + child.box.height <= origin + from || child.box.top >= origin + to)
                continue;
            copy.append(clone(child, item));
        }
        return copy;
    };
    return clone(tree);
}
