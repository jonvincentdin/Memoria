import { Component, useEffect, useState, useSyncExternalStore, type ReactNode, type ComponentType } from 'react'
import { ThemeProvider, THEME_INIT_SCRIPT } from './components/layout/theme-provider'
import { CodeThemeProvider } from './components/mmd/code-theme-context'
import { TableViewProvider } from './components/markdown/table-view-context'
import { NavigationLoadingProvider } from './components/layout/navigation-loading'
import { ToastViewport } from './components/ui/toast'
import { OfflineProvider } from './components/offline/offline-provider'
import { PwaRegistration } from './components/layout/pwa-registration'
import { WorkspaceShell } from './components/layout/workspace-shell'
import { Brand } from './components/layout/brand'
import { ThemeToggle } from './components/layout/theme-toggle'
import { LoadingState } from './components/ui/loading-state'
import { Button } from './components/ui/button'
import { router, RouteError, setRouteParams, snapshot, subscribe } from './compat/navigation'
import { read, resetReads, utc } from './integration/spring'
import { calculateStudyStreak } from './lib/study-streak'
import { defaultSettings, modelRows } from './lib/db'
import './pages/globals.css'
import './integration/install'

const pages = import.meta.glob<{ default: ComponentType<any>; metadata?: { title?: string } }>('./pages/**/page.tsx')
const routeTable = Object.entries(pages).map(([path, load]) => {
  const pathname = path.replace('./pages','').replace('/(app)','').replace(/\/page\.tsx$/,'') || '/'
  const names: string[] = []
  const expression = pathname.replace(/\[([^\]]+)\]/g, (_whole,name) => { names.push(name); return '([^/]+)' })
  return { pathname, expression: new RegExp(`^${expression}/?$`), names, load, private: path.includes('/(app)/') }
}).sort((left,right) => Number(left.pathname.includes('[')) - Number(right.pathname.includes('[')))

class ScreenBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() { if (this.state.error) return <Problem error={this.state.error} />; return this.props.children }
}
function Problem({ error }: { error: Error }) {
  useEffect(() => { if (error instanceof RouteError && error.href) router.replace(error.href) }, [error])
  if (error instanceof RouteError && error.href) return <LoadingState label="Opening your page…" />
  return <div className="mx-auto max-w-2xl px-page py-16"><Brand /><h1 className="mt-10 font-display text-3xl">{error instanceof RouteError ? 'This page is unavailable.' : 'This page could not load.'}</h1><p className="mt-5 text-sm text-ink-soft" role="alert">{error.message}</p><div className="mt-7 flex gap-3"><Button onClick={() => router.refresh()}>Try again</Button><Button variant="outline" onClick={() => router.push('/dashboard')}>Go to your desk</Button></div></div>
}
function CurrentPage() {
  const key = useSyncExternalStore(subscribe,snapshot)
  const routeKey = location.pathname + location.search
  const [state,setState] = useState<{ key: string; view?: ReactNode; error?: Error }>({ key: '' })
  useEffect(() => {
    let active = true
    const route = routeTable.find(item => item.expression.test(location.pathname))
    const match = route?.expression.exec(location.pathname)
    const params = Object.fromEntries((route?.names || []).map((name,index) => [name, decodeURIComponent(match![index + 1])]))
    setRouteParams(params); resetReads()
    const query = Object.fromEntries(new URLSearchParams(location.search))
    async function open() {
      if (!route) throw new RouteError()
      const module = await route.load()
      const View = module.default
      const props = { params: Promise.resolve(params), searchParams: Promise.resolve(query) }
      const view = View.constructor.name === 'AsyncFunction' ? await (View as any)(props) : <View {...props} />
      document.title = `${route.pathname === '/' ? 'A home for what you learn' : route.pathname.split('/').filter(Boolean)[0] || 'Memoria'} · Memoria`
      if (!route.private) return route.pathname === '/guest' || route.pathname.startsWith('/walkthrough') ? <><header className="mx-auto flex max-w-7xl items-center justify-between px-page py-6"><Brand /><div className="flex gap-5"><ThemeToggle /><a href="/register" className="journal-link">Create an account</a></div></header><main className="mx-auto max-w-7xl px-page py-8">{view}</main></> : view
      const user = await read('/api/auth/me')
      const [settingsRows, reviews, notifData] = await Promise.all([
        modelRows('userSettings'),
        read('/api/flashcards/reviews'),
        read('/api/notifications').catch(() => ({ notifications: [], unreadCount: 0 })),
      ])
      const settings = settingsRows[0] || defaultSettings
      const streak = calculateStudyStreak(reviews.map((review:any) => utc(review.reviewedAt)!))
      return <WorkspaceShell userId={user.id} userName={user.name || user.email} unreadNotifications={Number(notifData?.unreadCount || 0)} studyStreak={streak} compact={settings.compactLayout} reduceMotion={settings.reduceMotion} indexCollapsed={settings.sidebarCollapsed} indexMode={settings.sidebarMode}>{view}</WorkspaceShell>
    }
    void open().then(view => { if (active) setState({ key: routeKey, view }) }).catch(error => {
      if (!active) return
      if ((error as { status?: number }).status === 401) { router.replace('/login'); return }
      if (error instanceof RouteError && error.href) { router.replace(error.href); return }
      setState({ key: routeKey,error })
    })
    return () => { active = false }
  },[key,routeKey])
  if (state.key !== routeKey) return <div className="mx-auto max-w-5xl px-page py-12"><LoadingState label="Opening your page…" variant="page" /></div>
  return state.error ? <Problem error={state.error} /> : <ScreenBoundary key={routeKey}>{state.view}</ScreenBoundary>
}
export default function App() {
  useEffect(() => { const expired = () => router.replace('/login'); window.addEventListener('memoria:expired',expired); return () => window.removeEventListener('memoria:expired',expired) },[])
  return <ThemeProvider><CodeThemeProvider><TableViewProvider><NavigationLoadingProvider><CurrentPage /><ToastViewport /><OfflineProvider /><PwaRegistration /></NavigationLoadingProvider></TableViewProvider></CodeThemeProvider></ThemeProvider>
}
// Match the source's blocking appearance script before React's first paint.
new Function(THEME_INIT_SCRIPT)()
