import { contractFetch } from './contracts';
import { downloadFromApi } from './download';
import { toast } from '@/components/ui/toast';
// Domain contract adaptation is installed before the copied screens mount.
window.fetch = contractFetch;
document.addEventListener('click', event => {
    const link = event.target.closest?.('a');
    if (link?.getAttribute('href')?.startsWith('/api/') && link.href.includes('/export')) {
        event.preventDefault();
        void downloadFromApi(link.getAttribute('href')).catch(error => toast(error.message, 'error'));
    }
});
