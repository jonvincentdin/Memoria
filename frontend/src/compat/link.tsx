import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from 'react'
import { router } from './navigation'
type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string | { pathname?: string; query?: Record<string, string> }; replace?: boolean; scroll?: boolean; prefetch?: boolean; onNavigate?: (event: { preventDefault: () => void }) => void }
export default forwardRef<HTMLAnchorElement, Props>(function Link({ href, replace, scroll, prefetch: _prefetch, onNavigate, onClick, ...props }, ref) {
  const path = typeof href === 'string' ? href : `${href.pathname || ''}${href.query ? '?' + new URLSearchParams(href.query) : ''}`
  function click(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event)
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || props.target || props.download || !path.startsWith('/') || path.startsWith('/api/')) return
    const navigation = { prevented: false, preventDefault() { this.prevented = true } }
    onNavigate?.(navigation)
    event.preventDefault()
    if (!navigation.prevented) router[replace ? 'replace' : 'push'](path, { scroll })
  }
  return <a {...props} href={path} ref={ref} onClick={click} />
})
