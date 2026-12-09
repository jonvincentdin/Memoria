/**
 * ============================================================================
 * FILE: src/integration/install.js
 * PURPOSE:
 *   Installs the frontend REST API contract interceptor (`contractFetch`) on
 *   `window.fetch` and intercepts `/api/.../export` anchor clicks so file
 *   downloads authenticate with session cookies and surface errors via toasts.
 *
 * REST API INTEGRATION:
 *   - Routes `fetch('/api/...')` calls through `integration/contracts.js`
 *     which adapts frontend requests to the Spring Boot REST endpoints.
 * ============================================================================
 */

import { contractFetch } from './contracts';
import { downloadFromApi } from './download';
import { toast } from '@/components/ui/toast';

// Install API contract adaptation before any page or component mounts.
window.fetch = contractFetch;

document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a');
    if (link?.getAttribute('href')?.startsWith('/api/') && link.href.includes('/export')) {
        event.preventDefault();
        void downloadFromApi(link.getAttribute('href')).catch((error) => toast(error.message, 'error'));
    }
});
