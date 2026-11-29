import { useEffect, useState } from 'react'
import { clearSession, spring, send } from '../integration/spring'
import { router } from './navigation'
export async function getSession() {
  try { const user = await spring('/api/auth/me'); return { user, expires: '' } } catch (error) { if ((error as { status?: number }).status === 401) return null; throw error }
}
export async function signIn(_provider: string, input: Record<string, any> = {}) {
  try { await send('/api/auth/login', { email: input.email, password: input.password }); clearSession(); return { ok: true, error: null, status: 200, url: '/dashboard' } }
  catch (error) { return { ok: false, error: (error as Error).message, status: (error as {status?:number}).status || 500, url: null } }
}
export async function signOut(options: { callbackUrl?: string; redirect?: boolean } = {}) { await send('/api/auth/logout', {}); clearSession(); if (options.redirect !== false) router.replace(options.callbackUrl || '/') }
export function useSession() { const [data, setData] = useState<any>(undefined); useEffect(() => { void getSession().then(setData); }, []); return { data, status: data === undefined ? 'loading' : data ? 'authenticated' : 'unauthenticated', update: getSession } }
