import { Component, useEffect, useState, useSyncExternalStore } from 'react';
import { ThemeProvider, THEME_INIT_SCRIPT } from './components/layout/theme-provider';
import { CodeThemeProvider } from './components/mmd/code-theme-context';
import { TableViewProvider } from './components/markdown/table-view-context';
import { NavigationLoadingProvider } from './components/layout/navigation-loading';
import { ToastViewport } from './components/ui/toast';
import { OfflineProvider } from './components/offline/offline-provider';
import { PwaRegistration } from './components/layout/pwa-registration';
import { WorkspaceShell } from './components/layout/workspace-shell';
import { Brand } from './components/layout/brand';
import { ThemeToggle } from './components/layout/theme-toggle';
import { LoadingState } from './components/ui/loading-state';
import { Button } from './components/ui/button';
import { router, RouteError, setRouteParams, snapshot, subscribe } from './compat/navigation';
import { read, resetReads, utc } from './integration/spring';
import { calculateStudyStreak } from './lib/study-streak';
import { defaultSettings, modelRows } from './lib/db';
import './pages/globals.css';
import './integration/install';
const pageRoutes = [
    { pathname: '/', load: () => import('./pages/LandingPage.jsx'), private: false },
    { pathname: '/c/[slug]', load: () => import('./pages/PublicCollectionPage.jsx'), private: false },
    { pathname: '/forgot-password', load: () => import('./pages/ForgotPasswordPage.jsx'), private: false },
    { pathname: '/guest', load: () => import('./pages/GuestPage.jsx'), private: false },
    { pathname: '/login', load: () => import('./pages/LoginPage.jsx'), private: false },
    { pathname: '/offline', load: () => import('./pages/OfflinePage.jsx'), private: false },
    { pathname: '/onboarding', load: () => import('./pages/OnboardingPage.jsx'), private: false },
    { pathname: '/privacy-policy', load: () => import('./pages/PrivacyPolicyPage.jsx'), private: false },
    { pathname: '/register', load: () => import('./pages/RegisterPage.jsx'), private: false },
    { pathname: '/reset-password', load: () => import('./pages/ResetPasswordPage.jsx'), private: false },
    { pathname: '/s/[token]', load: () => import('./pages/PublicSharePage.jsx'), private: false },
    { pathname: '/terms-of-service', load: () => import('./pages/TermsOfServicePage.jsx'), private: false },
    { pathname: '/verify-email', load: () => import('./pages/VerifyEmailPage.jsx'), private: false },
    { pathname: '/walkthrough', load: () => import('./pages/WalkthroughPage.jsx'), private: false },
    { pathname: '/walkthrough/[slug]', load: () => import('./pages/WalkthroughDetailPage.jsx'), private: false },
    { pathname: '/archive', load: () => import('./pages/ArchivePage.jsx'), private: true },
    { pathname: '/books', load: () => import('./pages/BooksPage.jsx'), private: true },
    { pathname: '/books/[id]', load: () => import('./pages/BookDetailPage.jsx'), private: true },
    { pathname: '/dashboard', load: () => import('./pages/DashboardPage.jsx'), private: true },
    { pathname: '/diagrams', load: () => import('./pages/DiagramsPage.jsx'), private: true },
    { pathname: '/favorites', load: () => import('./pages/FavoritesPage.jsx'), private: true },
    { pathname: '/library', load: () => import('./pages/LibraryPage.jsx'), private: true },
    { pathname: '/notebooks', load: () => import('./pages/NotebooksPage.jsx'), private: true },
    { pathname: '/notebooks/[id]', load: () => import('./pages/NotebookDetailPage.jsx'), private: true },
    { pathname: '/notes', load: () => import('./pages/NotesPage.jsx'), private: true },
    { pathname: '/notes/import', load: () => import('./pages/NotesImportPage.jsx'), private: true },
    { pathname: '/notes/[id]', load: () => import('./pages/NoteDetailPage.jsx'), private: true },
    { pathname: '/notifications', load: () => import('./pages/NotificationsPage.jsx'), private: true },
    { pathname: '/progress', load: () => import('./pages/ProgressPage.jsx'), private: true },
    { pathname: '/quizzes', load: () => import('./pages/QuizzesPage.jsx'), private: true },
    { pathname: '/quizzes/[id]', load: () => import('./pages/QuizDetailPage.jsx'), private: true },
    { pathname: '/quizzes/[id]/play', load: () => import('./pages/QuizPlayPage.jsx'), private: true },
    { pathname: '/quizzes/[id]/results', load: () => import('./pages/QuizResultsPage.jsx'), private: true },
    { pathname: '/reviewers', load: () => import('./pages/ReviewersPage.jsx'), private: true },
    { pathname: '/reviewers/[id]', load: () => import('./pages/ReviewerDetailPage.jsx'), private: true },
    { pathname: '/search', load: () => import('./pages/SearchPage.jsx'), private: true },
    { pathname: '/settings', load: () => import('./pages/SettingsPage.jsx'), private: true },
    { pathname: '/shared', load: () => import('./pages/SharedPage.jsx'), private: true },
    { pathname: '/shared/collections', load: () => import('./pages/SharedCollectionsPage.jsx'), private: true },
    { pathname: '/shared/collections/[id]', load: () => import('./pages/SharedCollectionDetailPage.jsx'), private: true },
    { pathname: '/study', load: () => import('./pages/StudyPage.jsx'), private: true },
    { pathname: '/study/flashcards/[reviewerId]', load: () => import('./pages/StudyFlashcardsPage.jsx'), private: true },
    { pathname: '/study/review', load: () => import('./pages/StudyReviewPage.jsx'), private: true },
    { pathname: '/workspaces', load: () => import('./pages/WorkspacesPage.jsx'), private: true },
    { pathname: '/workspaces/[id]', load: () => import('./pages/WorkspaceDetailPage.jsx'), private: true },
];
const routeTable = pageRoutes.map(({ pathname, load, private: isPrivate }) => {
    const names = [];
    const expression = pathname.replace(/\[([^\]]+)\]/g, (_whole, name) => { names.push(name); return '([^/]+)'; });
    return { pathname, expression: new RegExp(`^${expression}/?$`), names, load, private: isPrivate };
}).sort((left, right) => Number(left.pathname.includes('[')) - Number(right.pathname.includes('[')));
class ScreenBoundary extends Component {
    state = { error: null };
    static getDerivedStateFromError(error) { return { error }; }
    render() { if (this.state.error)
        return <Problem error={this.state.error}/>; return this.props.children; }
}
function Problem({ error }) {
    useEffect(() => { if (error instanceof RouteError && error.href)
        router.replace(error.href); }, [error]);
    if (error instanceof RouteError && error.href)
        return <LoadingState label="Opening your page…"/>;
    return <div className="mx-auto max-w-2xl px-page py-16"><Brand /><h1 className="mt-10 font-display text-3xl">{error instanceof RouteError ? 'This page is unavailable.' : 'This page could not load.'}</h1><p className="mt-5 text-sm text-ink-soft" role="alert">{error.message}</p><div className="mt-7 flex gap-3"><Button onClick={() => router.refresh()}>Try again</Button><Button variant="outline" onClick={() => router.push('/dashboard')}>Go to your desk</Button></div></div>;
}
function CurrentPage() {
    const key = useSyncExternalStore(subscribe, snapshot);
    const routeKey = location.pathname + location.search;
    const [state, setState] = useState({ key: '' });
    useEffect(() => {
        let active = true;
        const route = routeTable.find(item => item.expression.test(location.pathname));
        const match = route?.expression.exec(location.pathname);
        const params = Object.fromEntries((route?.names || []).map((name, index) => [name, decodeURIComponent(match[index + 1])]));
        setRouteParams(params);
        resetReads();
        const query = Object.fromEntries(new URLSearchParams(location.search));
        async function open() {
            if (!route)
                throw new RouteError();
            const module = await route.load();
            const View = module.default;
            const props = { params: Promise.resolve(params), searchParams: Promise.resolve(query) };
            const view = View.constructor.name === 'AsyncFunction' ? await View(props) : <View {...props}/>;
            document.title = `${route.pathname === '/' ? 'A home for what you learn' : route.pathname.split('/').filter(Boolean)[0] || 'Memoria'} · Memoria`;
            if (!route.private)
                return route.pathname === '/guest' || route.pathname.startsWith('/walkthrough') ? <><header className="mx-auto flex max-w-7xl items-center justify-between px-page py-6"><Brand /><div className="flex gap-5"><ThemeToggle /><a href="/register" className="journal-link">Create an account</a></div></header><main className="mx-auto max-w-7xl px-page py-8">{view}</main></> : view;
            const user = await read('/api/auth/me');
            const [settingsRows, reviews, notifData] = await Promise.all([
                modelRows('userSettings'),
                read('/api/flashcards/reviews'),
                read('/api/notifications').catch(() => ({ notifications: [], unreadCount: 0 })),
            ]);
            const settings = settingsRows[0] || defaultSettings;
            const streak = calculateStudyStreak(reviews.map((review) => utc(review.reviewedAt)));
            return <WorkspaceShell userId={user.id} userName={user.name || user.email} unreadNotifications={Number(notifData?.unreadCount || 0)} studyStreak={streak} compact={settings.compactLayout} reduceMotion={settings.reduceMotion} indexCollapsed={settings.sidebarCollapsed} indexMode={settings.sidebarMode}>{view}</WorkspaceShell>;
        }
        void open().then(view => { if (active)
            setState({ key: routeKey, view }); }).catch(error => {
            if (!active)
                return;
            if (error.status === 401) {
                router.replace('/login');
                return;
            }
            if (error instanceof RouteError && error.href) {
                router.replace(error.href);
                return;
            }
            setState({ key: routeKey, error });
        });
        return () => { active = false; };
    }, [key, routeKey]);
    if (state.key !== routeKey)
        return <div className="mx-auto max-w-5xl px-page py-12"><LoadingState label="Opening your page…" variant="page"/></div>;
    return state.error ? <Problem error={state.error}/> : <ScreenBoundary key={routeKey}>{state.view}</ScreenBoundary>;
}
export default function App() {
    useEffect(() => { const expired = () => router.replace('/login'); window.addEventListener('memoria:expired', expired); return () => window.removeEventListener('memoria:expired', expired); }, []);
    return <ThemeProvider><CodeThemeProvider><TableViewProvider><NavigationLoadingProvider><CurrentPage /><ToastViewport /><OfflineProvider /><PwaRegistration /></NavigationLoadingProvider></TableViewProvider></CodeThemeProvider></ThemeProvider>;
}
// Match the source's blocking appearance script before React's first paint.
new Function(THEME_INIT_SCRIPT)();
