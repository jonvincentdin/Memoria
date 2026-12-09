/**
 * ============================================================================
 * FILE: src/context/AuthContext.tsx
 * PURPOSE:
 *   Global Authentication State Management using React Context API.
 *   Shares the authenticated user (`user`), loading status (`loading`), and
 *   auth actions (`login`, `register`, `logout`) with every component in the tree.
 *
 * REACT CONCEPTS USED:
 *   - createContext / useContext : Shares global auth state without prop drilling.
 *   - useState                   : Stores `user` profile and initial `loading` flag.
 *   - useEffect                  : Runs once on mount to verify the server session
 *                                  (`GET /api/auth/me`) and listens for 401 events.
 *   - useCallback / useMemo      : Stabilizes action functions and context value.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET  /api/auth/me
 *   - POST /api/auth/login
 *   - POST /api/auth/register
 *   - POST /api/auth/logout
 * ============================================================================
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getCurrentUser, loginUser, logoutUser, registerUser } from '@/api/auth.api'
import type { LoginRequest, RegisterRequest, UserProfile } from '@/types/api'

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  login: (payload: LoginRequest) => Promise<UserProfile>
  register: (payload: RegisterRequest) => Promise<UserProfile>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * AuthProvider wraps the entire application in `App.tsx`.
 * On initial load, it queries `GET /api/auth/me` to restore an existing session cookie.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  /**
   * Checks the current Spring Boot HTTP session and updates `user` state.
   */
  const refreshUser = useCallback(async () => {
    try {
      const profile = await getCurrentUser()
      setUser(profile)
    } catch {
      // 401 Unauthorized means no active session; keep user as null
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  // Run once on app startup to check if the user already has a valid JSESSIONID cookie
  useEffect(() => {
    void refreshUser()
  }, [refreshUser])

  // Listen for 401 unauthorized events dispatched by `src/api/client.ts`
  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener('memoria:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('memoria:unauthorized', handleUnauthorized)
  }, [])

  /**
   * Sends login credentials to `POST /api/auth/login` and stores the returned profile.
   */
  const login = useCallback(async (payload: LoginRequest) => {
    const profile = await loginUser(payload)
    setUser(profile)
    return profile
  }, [])

  /**
   * Sends registration data to `POST /api/auth/register` and stores the returned profile.
   */
  const register = useCallback(async (payload: RegisterRequest) => {
    const profile = await registerUser(payload)
    setUser(profile)
    return profile
  }, [])

  /**
   * Calls `POST /api/auth/logout` to destroy the server session and clears local user state.
   */
  const logout = useCallback(async () => {
    try {
      await logoutUser()
    } finally {
      setUser(null)
    }
  }, [])

  // Memoize the context value so consumers only re-render when `user` or `loading` changes
  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, logout, refreshUser }),
    [user, loading, login, register, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/**
 * Custom hook to read authentication state and actions from any component.
 * Throws a helpful error if accidentally used outside `<AuthProvider>`.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an <AuthProvider>.')
  }
  return context
}
