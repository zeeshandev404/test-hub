import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, ArrowRight } from 'lucide-react';
import { apiGet, fallbackCatalog, pageItems } from '@/lib/api';
import { Card, Badge, Breadcrumbs, PageHeader, EmptyState, cardHover, wrap } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Subject-Wise MCQ Preparation',
  description: 'General Knowledge, Pakistan Studies, English, Mathematics, Computer Science, IT and more — topic-wise MCQs with explanations.',
  alternates: { canonical: '/subjects' },
};
export const revalidate = 300;

export default async function SubjectsPage() {
  const subjects = pageItems(await apiGet('/subjects?limit=50', { items: fallbackCatalog.subjects }));
  return (
    <>
      <Breadcrumbs items={[{ label: 'Subjects' }]} />
      <div className={`${wrap} py-8`}>
        <PageHeader eyebrow="Subject-wise MCQs" title="Subject-Wise Preparation"
          sub="Learn independently, without targeting a specific job. Every subject has topic navigation, practice MCQs with explanations and timed tests." />
        <div className="mt-8">
          {subjects.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map((s: any) => (
                <Link key={s.slug} href={`/subjects/${s.slug}`} className="group">
                  <Card className={cardHover}>
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand transition group-hover:bg-brand group-hover:text-white">
                      <BookOpen size={19} aria-hidden />
                    </span>
                    <h2 className="mt-3.5 text-lg font-bold text-navy">{s.name}</h2>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">{s.description}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(s.topics || []).slice(0, 4).map((t: string) => <Badge key={t} tone="grey">{t}</Badge>)}
                      {(s.topics || []).length > 4 && <Badge tone="grey">+{s.topics.length - 4} more</Badge>}
                    </div>
                    <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                      Practise {s.name} MCQs <ArrowRight size={15} className="transition group-hover:translate-x-0.5" aria-hidden />
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="Subjects are being added" body="Browse job preparation meanwhile — every post page links to its syllabus subjects." href="/jobs" cta="Browse Job Preparation" />
          )}
        </div>
      </div>
    </>
  );
}
