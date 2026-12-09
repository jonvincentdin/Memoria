/**
 * ============================================================================
 * FILE: src/App.jsx
 * PURPOSE:
 *   Root React component that configures global providers, client-side routing
 *   via `react-router-dom`, lazy-loaded page resolution, error boundaries, and
 *   authenticated workspace shell hydration.
 *
 * HOW IT WORKS:
 *   1. Wraps the entire app in `<BrowserRouter>` and global context providers
 *      (theme, code syntax theme, table view, navigation loading, offline/PWA).
 *   2. Declares explicit `<Route>` definitions for all 45 public and protected
 *      pages using dynamic `import()` loaders for code splitting.
 *   3. `<RouteView>` resolves each page (supporting both standard and async
 *      page components), sets `document.title`, and wraps private routes in
 *      `<WorkspaceShell>` with live user, settings, streak, and notification data.
 *   4. `<ScreenBoundary>` and `<Problem>` catch render/route errors and handle
 *      redirects (`RouteError`) or expired sessions (`401` -> `/login`).
 *
 * REACT CONCEPTS APPLIED:
 *   - React Hooks:
 *       * `useState`   : Tracks the active resolved view or error per route key.
 *       * `useEffect`  : Loads the route module, fetches shell metadata, and
 *                        subscribes to session expiration (`memoria:expired`).
 *   - State Management : Global UI state is provided via React Context
 *                        (`ThemeProvider`, `CodeThemeProvider`,
 *                        `TableViewProvider`, `NavigationLoadingProvider`).
 *   - Routing & Navigation (`react-router-dom`):
 *       * `BrowserRouter`, `Routes`, `Route`, `Link`
 *       * `useLocation`, `useNavigate`, `useParams`
 *   - REST API Integration:
 *       * Calls `GET /api/auth/me`, `GET /api/flashcards/reviews`,
 *         `GET /api/notifications`, and `userSettings` via `integration/spring.js`
 *         to hydrate the authenticated `<WorkspaceShell>`.
 * ============================================================================
 */

import { Component, useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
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
import { registerNavigator, router, RouteError, useRefreshRevision } from './compat/navigation';
import { read, resetReads, utc } from './integration/spring';
import { calculateStudyStreak } from './lib/study-streak';
import { defaultSettings, modelRows } from './lib/db';
import './styles/globals.css';
import './integration/install';

/** Lazy dynamic importers for each feature-grouped page component. */
const pageLoaders = {
    landing: () => import('./pages/landing/LandingPage.jsx'),
    publicCollection: () => import('./pages/sharing/PublicCollectionPage.jsx'),
    forgotPassword: () => import('./pages/auth/ForgotPasswordPage.jsx'),
    guest: () => import('./pages/guest/GuestPage.jsx'),
    login: () => import('./pages/auth/LoginPage.jsx'),
    offline: () => import('./pages/offline/OfflinePage.jsx'),
    onboarding: () => import('./pages/onboarding/OnboardingPage.jsx'),
    privacyPolicy: () => import('./pages/legal/PrivacyPolicyPage.jsx'),
    register: () => import('./pages/auth/RegisterPage.jsx'),
    resetPassword: () => import('./pages/auth/ResetPasswordPage.jsx'),
    publicShare: () => import('./pages/sharing/PublicSharePage.jsx'),
    termsOfService: () => import('./pages/legal/TermsOfServicePage.jsx'),
    verifyEmail: () => import('./pages/auth/VerifyEmailPage.jsx'),
    walkthrough: () => import('./pages/walkthrough/WalkthroughPage.jsx'),
    walkthroughDetail: () => import('./pages/walkthrough/WalkthroughDetailPage.jsx'),
    archive: () => import('./pages/library/ArchivePage.jsx'),
    books: () => import('./pages/books/BooksPage.jsx'),
    bookDetail: () => import('./pages/books/BookDetailPage.jsx'),
    dashboard: () => import('./pages/dashboard/DashboardPage.jsx'),
    diagrams: () => import('./pages/diagrams/DiagramsPage.jsx'),
    favorites: () => import('./pages/library/FavoritesPage.jsx'),
    library: () => import('./pages/library/LibraryPage.jsx'),
    notebooks: () => import('./pages/notebooks/NotebooksPage.jsx'),
    notebookDetail: () => import('./pages/notebooks/NotebookDetailPage.jsx'),
    notes: () => import('./pages/notes/NotesPage.jsx'),
    notesImport: () => import('./pages/notes/NotesImportPage.jsx'),
    noteDetail: () => import('./pages/notes/NoteDetailPage.jsx'),
    notifications: () => import('./pages/notifications/NotificationsPage.jsx'),
    progress: () => import('./pages/progress/ProgressPage.jsx'),
    quizzes: () => import('./pages/quizzes/QuizzesPage.jsx'),
    quizDetail: () => import('./pages/quizzes/QuizDetailPage.jsx'),
    quizPlay: () => import('./pages/quizzes/QuizPlayPage.jsx'),
    quizResults: () => import('./pages/quizzes/QuizResultsPage.jsx'),
    reviewers: () => import('./pages/reviewers/ReviewersPage.jsx'),
    reviewerDetail: () => import('./pages/reviewers/ReviewerDetailPage.jsx'),
    search: () => import('./pages/library/SearchPage.jsx'),
    settings: () => import('./pages/settings/SettingsPage.jsx'),
    shared: () => import('./pages/sharing/SharedPage.jsx'),
    sharedCollections: () => import('./pages/sharing/SharedCollectionsPage.jsx'),
    sharedCollectionDetail: () => import('./pages/sharing/SharedCollectionDetailPage.jsx'),
    study: () => import('./pages/study/StudyPage.jsx'),
    studyFlashcards: () => import('./pages/study/StudyFlashcardsPage.jsx'),
    studyReview: () => import('./pages/study/StudyReviewPage.jsx'),
    workspaces: () => import('./pages/workspaces/WorkspacesPage.jsx'),
    workspaceDetail: () => import('./pages/workspaces/WorkspaceDetailPage.jsx'),
};

/** React Error Boundary that catches unexpected runtime errors inside any page. */
class ScreenBoundary extends Component {
    state = { error: null };
    static getDerivedStateFromError(error) {
        return { error };
    }
    render() {
        if (this.state.error) return <Problem error={this.state.error} />;
        return this.props.children;
    }
}

/** Fallback UI for missing routes, redirect errors, or unexpected load failures. */
function Problem({ error }) {
    const navigate = useNavigate();

    useEffect(() => {
        if (error instanceof RouteError && error.href) {
            navigate(error.href, { replace: true });
        }
    }, [error, navigate]);

    if (error instanceof RouteError && error.href) {
        return <LoadingState label="Opening your page…" />;
    }

    return (
        <div className="mx-auto max-w-2xl px-page py-16">
            <Brand />
            <h1 className="mt-10 font-display text-3xl">
                {error instanceof RouteError ? 'This page is unavailable.' : 'This page could not load.'}
            </h1>
            <p className="mt-5 text-sm text-ink-soft" role="alert">{error.message}</p>
            <div className="mt-7 flex gap-3">
                <Button onClick={() => router.refresh()}>Try again</Button>
                <Button variant="outline" onClick={() => navigate('/dashboard')}>Go to your desk</Button>
            </div>
        </div>
    );
}

/**
 * Loads and renders a route's page component, optionally wrapping private pages
 * in `<WorkspaceShell>` with live authenticated user data from Spring Boot.
 */
function RouteView({ load, isPrivate = false }) {
    const location = useLocation();
    const navigate = useNavigate();
    const params = useParams();
    const revision = useRefreshRevision();
    const routeKey = `${location.pathname}${location.search}:${revision}`;
    const [state, setState] = useState({ key: '' });

    useEffect(() => {
        let active = true;
        resetReads();
        const query = Object.fromEntries(new URLSearchParams(location.search));

        async function open() {
            const module = await load();
            const View = module.default;
            const props = { params: Promise.resolve(params), searchParams: Promise.resolve(query) };
            const view = View.constructor.name === 'AsyncFunction' ? await View(props) : <View {...props} />;
            const section = location.pathname === '/'
                ? 'A home for what you learn'
                : location.pathname.split('/').filter(Boolean)[0] || 'Memoria';
            document.title = `${section} · Memoria`;

            if (!isPrivate) {
                if (location.pathname === '/guest' || location.pathname.startsWith('/walkthrough')) {
                    return (
                        <>
                            <header className="mx-auto flex max-w-7xl items-center justify-between px-page py-6">
                                <Brand />
                                <div className="flex gap-5">
                                    <ThemeToggle />
                                    <Link to="/register" className="journal-link">Create an account</Link>
                                </div>
                            </header>
                            <main className="mx-auto max-w-7xl px-page py-8">{view}</main>
                        </>
                    );
                }
                return view;
            }

            // Hydrate signed-in shell metadata in parallel from the REST API.
            const user = await read('/api/auth/me');
            const [settingsRows, reviews, notifData] = await Promise.all([
                modelRows('userSettings'),
                read('/api/flashcards/reviews'),
                read('/api/notifications').catch(() => ({ notifications: [], unreadCount: 0 })),
            ]);
            const settings = settingsRows[0] || defaultSettings;
            const streak = calculateStudyStreak(reviews.map((review) => utc(review.reviewedAt)));

            return (
                <WorkspaceShell
                    userId={user.id}
                    userName={user.name || user.email}
                    unreadNotifications={Number(notifData?.unreadCount || 0)}
                    studyStreak={streak}
                    compact={settings.compactLayout}
                    reduceMotion={settings.reduceMotion}
                    indexCollapsed={settings.sidebarCollapsed}
                    indexMode={settings.sidebarMode}
                >
                    {view}
                </WorkspaceShell>
            );
        }

        void open().then((view) => {
            if (active) setState({ key: routeKey, view });
        }).catch((error) => {
            if (!active) return;
            if (error.status === 401) {
                navigate('/login', { replace: true });
                return;
            }
            if (error instanceof RouteError && error.href) {
                navigate(error.href, { replace: true });
                return;
            }
            setState({ key: routeKey, error });
        });

        return () => { active = false; };
    }, [isPrivate, load, location.pathname, location.search, navigate, params, routeKey]);

    if (state.key !== routeKey) {
        return (
            <div className="mx-auto max-w-5xl px-page py-12">
                <LoadingState label="Opening your page…" variant="page" />
            </div>
        );
    }

    return state.error
        ? <Problem error={state.error} />
        : <ScreenBoundary key={routeKey}>{state.view}</ScreenBoundary>;
}

function NotFoundRoute() {
    return <Problem error={new RouteError()} />;
}

/** Connects imperative navigation and global session-expiry events to React Router. */
function RouterBridge() {
    const navigate = useNavigate();

    useEffect(() => registerNavigator(navigate), [navigate]);
    useEffect(() => {
        const expired = () => navigate('/login', { replace: true });
        window.addEventListener('memoria:expired', expired);
        return () => window.removeEventListener('memoria:expired', expired);
    }, [navigate]);

    return null;
}

/** Central React Router `<Routes>` table for all public and private pages. */
function AppRoutes() {
    return (
        <>
            <RouterBridge />
            <Routes>
                {/* Public routes */}
                <Route path="/" element={<RouteView load={pageLoaders.landing} />} />
                <Route path="/c/:slug" element={<RouteView load={pageLoaders.publicCollection} />} />
                <Route path="/forgot-password" element={<RouteView load={pageLoaders.forgotPassword} />} />
                <Route path="/guest" element={<RouteView load={pageLoaders.guest} />} />
                <Route path="/login" element={<RouteView load={pageLoaders.login} />} />
                <Route path="/offline" element={<RouteView load={pageLoaders.offline} />} />
                <Route path="/onboarding" element={<RouteView load={pageLoaders.onboarding} />} />
                <Route path="/privacy-policy" element={<RouteView load={pageLoaders.privacyPolicy} />} />
                <Route path="/register" element={<RouteView load={pageLoaders.register} />} />
                <Route path="/reset-password" element={<RouteView load={pageLoaders.resetPassword} />} />
                <Route path="/s/:token" element={<RouteView load={pageLoaders.publicShare} />} />
                <Route path="/terms-of-service" element={<RouteView load={pageLoaders.termsOfService} />} />
                <Route path="/verify-email" element={<RouteView load={pageLoaders.verifyEmail} />} />
                <Route path="/walkthrough" element={<RouteView load={pageLoaders.walkthrough} />} />
                <Route path="/walkthrough/:slug" element={<RouteView load={pageLoaders.walkthroughDetail} />} />

                {/* Authenticated app routes */}
                <Route path="/archive" element={<RouteView load={pageLoaders.archive} isPrivate />} />
                <Route path="/books" element={<RouteView load={pageLoaders.books} isPrivate />} />
                <Route path="/books/:id" element={<RouteView load={pageLoaders.bookDetail} isPrivate />} />
                <Route path="/dashboard" element={<RouteView load={pageLoaders.dashboard} isPrivate />} />
                <Route path="/diagrams" element={<RouteView load={pageLoaders.diagrams} isPrivate />} />
                <Route path="/favorites" element={<RouteView load={pageLoaders.favorites} isPrivate />} />
                <Route path="/library" element={<RouteView load={pageLoaders.library} isPrivate />} />
                <Route path="/notebooks" element={<RouteView load={pageLoaders.notebooks} isPrivate />} />
                <Route path="/notebooks/:id" element={<RouteView load={pageLoaders.notebookDetail} isPrivate />} />
                <Route path="/notes" element={<RouteView load={pageLoaders.notes} isPrivate />} />
                <Route path="/notes/import" element={<RouteView load={pageLoaders.notesImport} isPrivate />} />
                <Route path="/notes/:id" element={<RouteView load={pageLoaders.noteDetail} isPrivate />} />
                <Route path="/notifications" element={<RouteView load={pageLoaders.notifications} isPrivate />} />
                <Route path="/progress" element={<RouteView load={pageLoaders.progress} isPrivate />} />
                <Route path="/quizzes" element={<RouteView load={pageLoaders.quizzes} isPrivate />} />
                <Route path="/quizzes/:id" element={<RouteView load={pageLoaders.quizDetail} isPrivate />} />
                <Route path="/quizzes/:id/play" element={<RouteView load={pageLoaders.quizPlay} isPrivate />} />
                <Route path="/quizzes/:id/results" element={<RouteView load={pageLoaders.quizResults} isPrivate />} />
                <Route path="/reviewers" element={<RouteView load={pageLoaders.reviewers} isPrivate />} />
                <Route path="/reviewers/:id" element={<RouteView load={pageLoaders.reviewerDetail} isPrivate />} />
                <Route path="/search" element={<RouteView load={pageLoaders.search} isPrivate />} />
                <Route path="/settings" element={<RouteView load={pageLoaders.settings} isPrivate />} />
                <Route path="/shared" element={<RouteView load={pageLoaders.shared} isPrivate />} />
                <Route path="/shared/collections" element={<RouteView load={pageLoaders.sharedCollections} isPrivate />} />
                <Route path="/shared/collections/:id" element={<RouteView load={pageLoaders.sharedCollectionDetail} isPrivate />} />
                <Route path="/study" element={<RouteView load={pageLoaders.study} isPrivate />} />
                <Route path="/study/flashcards/:reviewerId" element={<RouteView load={pageLoaders.studyFlashcards} isPrivate />} />
                <Route path="/study/review" element={<RouteView load={pageLoaders.studyReview} isPrivate />} />
                <Route path="/workspaces" element={<RouteView load={pageLoaders.workspaces} isPrivate />} />
                <Route path="/workspaces/:id" element={<RouteView load={pageLoaders.workspaceDetail} isPrivate />} />

                {/* Fallback */}
                <Route path="*" element={<NotFoundRoute />} />
            </Routes>
        </>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <ThemeProvider>
                <CodeThemeProvider>
                    <TableViewProvider>
                        <NavigationLoadingProvider>
                            <AppRoutes />
                            <ToastViewport />
                            <OfflineProvider />
                            <PwaRegistration />
                        </NavigationLoadingProvider>
                    </TableViewProvider>
                </CodeThemeProvider>
            </ThemeProvider>
        </BrowserRouter>
    );
}

// Apply saved light/dark appearance class before React's first paint to avoid theme flash.
new Function(THEME_INIT_SCRIPT)();
