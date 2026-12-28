import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { Header, Footer } from '@/components/chrome';
import { SITE_URL } from '@/lib/api';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Test Hub — PPSC, FPSC, Police & Competitive Exam Preparation', template: '%s | Test Hub' },
  description: "Pakistan's complete platform for competitive exams, past papers, subject-wise MCQs, AI guess papers, mock tests and typing practice.",
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website', siteName: 'Test Hub', locale: 'en_PK', url: SITE_URL,
    title: 'Test Hub — Competitive Exam Preparation for Pakistan',
    description: 'Prepare Smarter. Practice Better. Achieve More. Job preparation, past papers, subject MCQs, guess papers and typing tests.',
  },
  twitter: { card: 'summary_large_image', title: 'Test Hub', description: 'Competitive exam preparation for Pakistan.' },
  robots: { index: true, follow: true },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : undefined,
};
export const viewport: Viewport = { themeColor: '#0B1F4A', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ga = process.env.NEXT_PUBLIC_GA_ID;
  const adsense = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col bg-white font-sans text-ink">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
        {ga && <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}</Script>
        </>}
        {adsense && <Script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsense}`} crossOrigin="anonymous" strategy="afterInteractive" />}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Test Hub', url: SITE_URL, potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/search?q={query}`, 'query-input': 'required name=query' } }) }} />
      </body>
    </html>
  );
}
