import { AUTHORITIES, DEPARTMENTS, SUBJECTS, JOBS, DEMO_MCQS } from '@testhub/shared';
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

/** Server-side fetch with ISR; falls back to the bundled seed catalogue so public SEO pages
 *  still render (with honest demonstration content) if the API is briefly unavailable. */
export async function apiGet<T>(path: string, fallback: T): Promise<T> {
  try {
    const r = await fetch(`${API_URL}/api${path}`, { next: { revalidate: 300 } });
    if (!r.ok) return fallback;
    const json = await r.json();
    return (json.data ?? fallback) as T;
  } catch { return fallback; }
}
export const fallbackCatalog = {
  authorities: AUTHORITIES, departments: DEPARTMENTS, subjects: SUBJECTS, jobs: JOBS, mcqs: DEMO_MCQS,
};
export function token() { return typeof window !== 'undefined' ? localStorage.getItem('th_access') : null; }
export function currentUser(): any { try { return JSON.parse(localStorage.getItem('th_user') || 'null'); } catch { return null; } }
export async function apiClient(path: string, init: RequestInit = {}) {
  const r = await fetch(`${API_URL}/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token() ? { Authorization: `Bearer ${token()}` } : {}), ...(init.headers || {}) },
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json?.error?.message || `Request failed (${r.status}). Is the API running on ${API_URL}?`);
  return json.data;
}
export function saveAuth(data: any) {
  localStorage.setItem('th_access', data.accessToken);
  localStorage.setItem('th_refresh', data.refreshToken);
  localStorage.setItem('th_user', JSON.stringify(data.user));
}
export function clearAuth() { ['th_access', 'th_refresh', 'th_user'].forEach(k => localStorage.removeItem(k)); }
export const pageItems = (data: any): any[] => Array.isArray(data) ? data : (data?.items || []);
