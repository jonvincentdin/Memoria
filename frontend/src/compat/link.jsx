import { forwardRef } from 'react';
import { router } from './navigation';
export default forwardRef(function Link({ href, replace, scroll, prefetch: _prefetch, onNavigate, onClick, ...props }, ref) {
    const path = typeof href === 'string' ? href : `${href.pathname || ''}${href.query ? '?' + new URLSearchParams(href.query) : ''}`;
    function click(event) {
        onClick?.(event);
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || props.target || props.download || !path.startsWith('/') || path.startsWith('/api/'))
            return;
        const navigation = { prevented: false, preventDefault() { this.prevented = true; } };
        onNavigate?.(navigation);
        event.preventDefault();
        if (!navigation.prevented)
            router[replace ? 'replace' : 'push'](path, { scroll });
    }
    return <a {...props} href={path} ref={ref} onClick={click}/>;
});
