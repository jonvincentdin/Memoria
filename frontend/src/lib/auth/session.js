import { read } from '@/integration/spring';
import { redirect } from 'next/navigation';
export async function requireUser() { try {
    return await read('/api/auth/me');
}
catch (error) {
    if (error.status === 401)
        redirect('/login');
    throw error;
} }
export async function getUser() { try {
    return await read('/api/auth/me');
}
catch {
    return null;
} }
export const requireUserOrNull = getUser;
