import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookOpen, Timer, ArrowRight } from 'lucide-react';
import { apiGet, fallbackCatalog, pageItems } from '@/lib/api';
import { Card, Badge, Breadcrumbs, PageHeader, ChipLink, cardHover, wrap, AdSlot } from '@/components/ui';
import { PracticeMcqs, ExamEngine } from '@/components/practice';

export const revalidate = 300;
export function generateStaticParams() { return fallbackCatalog.subjects.map(s => ({ slug: s.slug })); }
async function load(slug: string) {
  const subject = fallbackCatalog.subjects.find(s => s.slug === slug);
  const fallback = subject
    ? { ...subject, mcqCount: fallbackCatalog.mcqs.filter(m => m.subjectSlug === slug).length, related: fallbackCatalog.subjects.filter(s => s.slug !== slug).slice(0, 4) }
    : null;
  return apiGet<any>(`/subjects/${slug}`, fallback);
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const s = await load(slug);
  if (!s) return { title: 'Subject not found', robots: { index: false } };
  return {
    title: `${s.name} MCQs with Answers & Explanations`,
    description: s.description,
    alternates: { canonical: `/subjects/${slug}` },
    openGraph: { title: `${s.name} MCQs | Test Hub`, description: s.description },
  };
}

export default async function SubjectDetail({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<any> }) {
  const { slug } = await params; const query = await searchParams;
  const subject = await load(slug);
  if (!subject) notFound();
  const fallbackMcqs = fallbackCatalog.mcqs.filter(m => m.subjectSlug === slug && (!query.topic || m.topic === query.topic));
  const mcqs = pageItems(await apiGet(
    `/mcqs?subject=${slug}&limit=50${query.topic ? `&topic=${encodeURIComponent(query.topic)}` : ''}`,
    { items: fallbackMcqs },
  ));
  return (
    <>
      <Breadcrumbs items={[{ label: 'Subjects', href: '/subjects' }, { label: subject.name }]} />
      <div className={`${wrap} py-8`}>
        <PageHeader eyebrow="Subject-wise MCQs" title={`${subject.name} MCQs`} sub={subject.description} />
        {(subject.topics || []).length > 0 && (
          <nav aria-label={`${subject.name} topics`} className="mt-6">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Topics</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <ChipLink href={`/subjects/${slug}`} active={!query.topic}>All topics</ChipLink>
              {(subject.topics || []).map((t: string) => (
                <ChipLink key={t} href={`/subjects/${slug}?topic=${encodeURIComponent(t)}`} active={query.topic === t}>{t}</ChipLink>
              ))}
            </div>
          </nav>
        )}
        <AdSlot placement="subjects" />

        <h2 className="mt-12 flex flex-wrap items-center gap-2.5 text-2xl font-extrabold tracking-tight text-navy">
          <BookOpen size={21} className="text-brand" aria-hidden />
          Practice MCQs{query.topic ? ` — ${query.topic}` : ''}
          {mcqs.length > 0 && <Badge tone="grey">{mcqs.length} questions</Badge>}
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Tap an option to reveal the answer and explanation. Bookmark questions to revise later.
          Demonstration questions are labelled as such until replaced by a verified bank.
        </p>
        <div className="mt-5"><PracticeMcqs mcqs={mcqs} /></div>

        <h2 className="mt-14 flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-navy">
          <Timer size={21} className="text-brand" aria-hidden /> Timed {subject.name} test
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">Exam conditions: countdown timer, question palette and instant scoring.</p>
        <div className="mt-5">
          <ExamEngine initial={{ subjectSlug: slug, source: 'subject', title: `${subject.name} Timed Test`, totalQuestions: 10, durationMinutes: 10 }} />
        </div>

        {subject.related?.length > 0 && (
          <>
            <h2 className="mt-14 text-2xl font-extrabold tracking-tight text-navy">Related subjects</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {subject.related.map((s: any) => (
                <Link key={s.slug} href={`/subjects/${s.slug}`} className="group">
                  <Card className={cardHover}>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand"><BookOpen size={18} aria-hidden /></span>
                    <h3 className="mt-3 font-bold text-navy">{s.name}</h3>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">{s.description}</p>
                    <p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                      Practise <ArrowRight size={14} className="transition group-hover:translate-x-0.5" aria-hidden />
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
