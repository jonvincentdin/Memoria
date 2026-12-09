/**
 * ============================================================================
 * FILE: src/lib/export/prepare-export.js
 * PURPOSE:
 *   Shared Export utility/domain module for Prepare Export (prepareMmdForExport).
 * ============================================================================
 */
const MAX_ASSET_WAIT_MS = 30_000;
const MAX_EMBEDDED_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_MIME_RE = /^image\/(?:avif|bmp|gif|jpeg|png|svg\+xml|webp)$/i;
function nextFrame() {
    if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
        return Promise.resolve();
    }
    return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
}
async function waitForFonts() {
    if (typeof document === "undefined" || !document.fonts?.ready)
        return;
    await document.fonts.ready;
}
async function waitForRenderState(root, assetRegistry) {
    await nextFrame();
    await assetRegistry?.waitUntilSettled();
    if (!root.querySelector('[data-mmd-asset-state="loading"]'))
        return;
    await new Promise((resolve, reject) => {
        let settled = false;
        const finish = (error) => {
            if (settled)
                return;
            settled = true;
            observer.disconnect();
            window.clearTimeout(timeout);
            if (error)
                reject(error);
            else
                resolve();
        };
        const check = () => {
            if (!root.querySelector('[data-mmd-asset-state="loading"]'))
                finish();
        };
        const observer = new MutationObserver(check);
        observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-mmd-asset-state"] });
        const timeout = window.setTimeout(() => {
            const pending = assetRegistry?.pendingKeys().join(", ");
            finish(new Error(`MMD export assets did not resolve before the timeout${pending ? `: ${pending}` : "."}`));
        }, MAX_ASSET_WAIT_MS);
        check();
    });
}
function isFetchableImageSource(source) {
    try {
        const url = new URL(source, document.baseURI);
        return url.protocol === "http:" || url.protocol === "https:";
    }
    catch {
        return false;
    }
}
function isSameOrigin(source) {
    try {
        return new URL(source, document.baseURI).origin === window.location.origin;
    }
    catch {
        return false;
    }
}
function blobAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error ?? new Error("Could not read image bytes."));
        reader.readAsDataURL(blob);
    });
}
async function fetchImageAsDataUrl(source, fetchImpl) {
    const url = new URL(source, document.baseURI);
    const sameOrigin = isSameOrigin(source);
    const response = await fetchImpl(url.href, {
        cache: "force-cache",
        credentials: sameOrigin ? "include" : "omit",
        mode: sameOrigin ? "same-origin" : "cors",
    });
    if (!response.ok)
        throw new Error(`Image request failed with HTTP ${response.status}.`);
    const contentType = response.headers.get("content-type")?.split(";", 1)[0]?.trim() || "";
    if (!IMAGE_MIME_RE.test(contentType))
        throw new Error("Image response had an unsupported MIME type.");
    const blob = await response.blob();
    if (blob.size > MAX_EMBEDDED_IMAGE_BYTES)
        throw new Error("Image exceeds the export size limit.");
    if (!IMAGE_MIME_RE.test(blob.type || contentType))
        throw new Error("Image bytes had an unsupported MIME type.");
    return blobAsDataUrl(blob);
}
function waitForImage(image) {
    if (image.complete) {
        return image.naturalWidth > 0 ? Promise.resolve() : Promise.reject(new Error("Image failed to load."));
    }
    return new Promise((resolve, reject) => {
        const onLoad = () => { cleanup(); resolve(); };
        const onError = () => { cleanup(); reject(new Error("Image failed to load.")); };
        const cleanup = () => {
            image.removeEventListener("load", onLoad);
            image.removeEventListener("error", onError);
        };
        image.addEventListener("load", onLoad, { once: true });
        image.addEventListener("error", onError, { once: true });
    });
}
async function prepareImages(root, fetchImpl) {
    const failedAssets = [];
    const restores = [];
    const images = [...root.querySelectorAll("img")];
    await Promise.all(images.map(async (image) => {
        const source = image.getAttribute("src") ?? "";
        if (!source)
            return;
        if (isFetchableImageSource(source)) {
            try {
                const embedded = await fetchImageAsDataUrl(source, fetchImpl);
                image.setAttribute("src", embedded);
                restores.push(() => image.setAttribute("src", source));
            }
            catch {
                failedAssets.push(source);
            }
        }
        try {
            await image.decode?.();
            await waitForImage(image);
        }
        catch {
            failedAssets.push(source);
        }
    }));
    return {
        failedAssets: [...new Set(failedAssets)],
        cleanup: () => restores.forEach((restore) => restore()),
    };
}
/**
 * Prepares an isolated MmdExportSurface for capture. This function never
 * changes the live preview: callers pass the detached/off-screen export root.
 */
export async function prepareMmdForExport(root, options = {}) {
    await waitForFonts();
    await waitForRenderState(root, options.assetRegistry);
    const prepared = await prepareImages(root, options.fetchImpl ?? window.fetch.bind(window));
    await nextFrame();
    // Inline SVG—including Lucide/component icons and sanitized :::svg
    // visuals—stays in the DOM. Marking it makes future page-capture backends
    // explicit about preserving the vector source instead of treating it as
    // disposable web UI.
    root.querySelectorAll("svg").forEach((svg) => svg.setAttribute("data-export-svg", "true"));
    return prepared;
}
