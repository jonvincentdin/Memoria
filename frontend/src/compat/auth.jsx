/**
 * ============================================================================
 * FILE: src/compat/auth.jsx
 * PURPOSE:
 *   Compatibility adapter module for Auth (getSession, signIn, signOut, useSession), bridging framework imports to React + Vite.
 *
 * REACT & ARCHITECTURE NOTES:
 *   - React Hooks        : useState, useEffect, useSession
 *   - State Management   : local component state (`useState`)
 *   - REST API / Data    : REST endpoints (/api/auth/me, /api/auth/login, /api/auth/logout)
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { clearSession, spring, send } from '../integration/spring';
import { router } from './navigation';
export async function getSession() {
    try {
        const user = await spring('/api/auth/me');
        return { user, expires: '' };
    }
    catch (error) {
        if (error.status === 401)
            return null;
        throw error;
    }
}
export async function signIn(_provider, input = {}) {
    try {
        await send('/api/auth/login', { email: input.email, password: input.password });
        clearSession();
        return { ok: true, error: null, status: 200, url: '/dashboard' };
    }
    catch (error) {
        return { ok: false, error: error.message, status: error.status || 500, url: null };
    }
}
export async function signOut(options = {}) { await send('/api/auth/logout', {}); clearSession(); if (options.redirect !== false)
    router.replace(options.callbackUrl || '/'); }
export function useSession() { const [data, setData] = useState(undefined); useEffect(() => { void getSession().then(setData); }, []); return { data, status: data === undefined ? 'loading' : data ? 'authenticated' : 'unauthenticated', update: getSession }; }
