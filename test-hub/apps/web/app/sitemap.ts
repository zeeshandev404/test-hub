import type { MetadataRoute } from 'next';
import { SITE_URL, apiGet, fallbackCatalog, pageItems } from '@/lib/api';
export const revalidate = 3600;
/**
 * Public, indexable routes only. Deliberately excluded: /admin, /account,
 * auth pages (login/register/forgot/reset/verify), /payment-result and
 * /search — those are private or transactional. /refund-policy IS included.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [jobs, subjects, papers] = await Promise.all([
    apiGet('/jobs?limit=100', { items: fallbackCatalog.jobs }),
    apiGet('/subjects?limit=100', { items: fallbackCatalog.subjects }),
    apiGet('/past-papers?limit=100', { items: [] as any[] }),
  ]);
  const staticRoutes = ['', '/jobs', '/past-papers', '/subjects', '/guess-paper-generator', '/typing-test', '/typing-test/english', '/typing-test/urdu', '/daily-quiz', '/exam', '/current-affairs', '/ai-assistant', '/about', '/contact', '/privacy', '/terms', '/refund-policy', '/editorial-policy', '/copyright', '/content-sources'];
  const now = new Date();
  const seen = new Set<string>();
  const entry = (path: string, priority: number, changeFrequency: 'weekly' | 'monthly' = 'weekly') => {
    const url = `${SITE_URL}${path}`;
    if (seen.has(url)) return null;
    seen.add(url);
    return { url, lastModified: now, changeFrequency, priority };
  };
  return [
    ...staticRoutes.map(r => entry(r, r === '' ? 1 : 0.8)),
    ...pageItems(jobs).map((j: any) => entry(`/jobs/${j.slug}`, 0.9)),
    ...fallbackCatalog.authorities.map(a => entry(`/jobs/${a.slug}`, 0.8)),
    ...fallbackCatalog.departments.map(d => entry(`/jobs/${d.slug}`, 0.7)),
    ...pageItems(subjects).map((s: any) => entry(`/subjects/${s.slug}`, 0.9)),
    ...pageItems(papers).map((p: any) => entry(`/past-papers/${p.slug || p.id}`, 0.8)),
  ].filter((e): e is NonNullable<typeof e> => e !== null);
}
