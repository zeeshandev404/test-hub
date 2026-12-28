import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/api';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Private / transactional / utility routes stay out of search indexes.
      disallow: [
        '/admin', '/account', '/login', '/register', '/forgot-password',
        '/reset-password', '/verify-email', '/payment-result', '/search', '/api/',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
