/**
 * ============================================================================
 * FILE: src/lib/export/asset-registry.js
 * PURPOSE:
 *   Shared Export utility/domain module for Asset Registry (createMmdAssetRegistry).
 * ============================================================================
 */
export function createMmdAssetRegistry() {
    const pending = new Set();
    const waiters = new Set();
    function settleIfReady() {
        if (pending.size !== 0)
            return;
        for (const resolve of waiters)
            resolve();
        waiters.clear();
    }
    return {
        begin(key) {
            pending.add(key);
            let finished = false;
            return () => {
                if (finished)
                    return;
                finished = true;
                pending.delete(key);
                settleIfReady();
            };
        },
        waitUntilSettled() {
            if (pending.size === 0)
                return Promise.resolve();
            return new Promise((resolve) => waiters.add(resolve));
        },
        pendingKeys() {
            return [...pending];
        },
    };
}
