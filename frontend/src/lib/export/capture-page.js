/**
 * ============================================================================
 * FILE: src/lib/export/capture-page.js
 * PURPOSE:
 *   Shared Export utility/domain module for Capture Page (captureCanonicalPage, captureCanonicalPages).
 * ============================================================================
 */
import { toPng } from "html-to-image";
import { EXPORT_COLORS, EXPORT_PIXEL_RATIO } from "@/lib/export/constants";
export async function captureCanonicalPage(page) {
    const dataUrl = await toPng(page.element, {
        backgroundColor: window.getComputedStyle(page.element).backgroundColor || EXPORT_COLORS.paper,
        cacheBust: false,
        pixelRatio: EXPORT_PIXEL_RATIO,
        skipAutoScale: true,
    });
    return { ...page, dataUrl };
}
export async function captureCanonicalPages(pages, onPage) {
    const captured = [];
    for (const [index, page] of pages.entries()) {
        onPage?.(index + 1, pages.length);
        captured.push(await captureCanonicalPage(page));
    }
    return captured;
}
