import type { Metadata } from 'next';
import Link from 'next/link';
import { ExternalLink, Newspaper } from 'lucide-react';
import { apiGet, pageItems } from '@/lib/api';
import { Breadcrumbs, Card, Badge, EmptyState, PageHeader, btnGhost, wrap, AdSlot } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Current Affairs for Competitive Exams',
  description: 'Source-referenced Pakistan and international current affairs for PPSC, FPSC and other competitive examinations.',
  alternates: { canonical: '/current-affairs' },
};
export const revalidate = 300;

export default async function CurrentAffairsPage() {
  const [affairs, articles] = await Promise.all([
    apiGet('/current-affairs?limit=30', { items: [] as any[] }),
    apiGet('/articles?limit=30', { items: [] as any[] }),
  ]);
  const items = [...pageItems(affairs), ...pageItems(articles)];
  return (
    <>
      <Breadcrumbs items={[{ label: 'Current Affairs' }]} />
      <div className={`${wrap} py-8`}>
        <PageHeader eyebrow="Stay updated" title="Current Affairs"
          sub="Daily, weekly and monthly current affairs for competitive exams. Every item is published by an editor with its source — we do not auto-generate news." />
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/subjects/current-affairs" className={btnGhost}>Current Affairs MCQs</Link>
          <Link href="/subjects/pakistan-studies" className={btnGhost}>Pakistan Studies MCQs</Link>
          <Link href="/daily-quiz" className={btnGhost}>Daily Quiz</Link>
        </div>
        <AdSlot placement="articles" />
        <div className="mt-8">
          {items.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {items.map((a: any) => (
                <Card key={a.id} className="flex h-full flex-col">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge>{a.category || 'Current Affairs'}</Badge>
                    {a.publishedAt && <Badge tone="grey">{String(a.publishedAt).slice(0, 10)}</Badge>}
                  </div>
                  <h2 className="mt-3 text-lg font-bold leading-7 text-navy">{a.title}</h2>
                  <p className="mt-2 flex-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">{a.body || a.description}</p>
                  {a.sourceUrl && (
                    <a href={a.sourceUrl} target="_blank" rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand hover:underline">
                      Source <ExternalLink size={14} aria-hidden />
                    </a>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState icon={<Newspaper size={22} />} title="Current affairs updates are being prepared"
              body="Editors publish source-referenced updates here. Meanwhile, strengthen Pakistan Studies and General Knowledge."
              href="/subjects/pakistan-studies" cta="Pakistan Studies MCQs" />
          )}
        </div>
      </div>
    </>
  );
}
