/**
 * ============================================================================
 * FILE: src/integration/download.js
 * PURPOSE:
 *   Backend integration module for Download (downloadFromApi), coordinating Spring Boot REST API requests.
 *
 * REACT & ARCHITECTURE NOTES:
 *   - REST API / Data    : HTTP requests via `fetch` / Spring API client
 * ============================================================================
 */
export async function downloadFromApi(path) {
    const response = await fetch(path);
    if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || 'This export could not be prepared.');
    }
    const blob = await response.blob(), url = URL.createObjectURL(blob);
    const filename = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] || 'memoria-export.json';
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
