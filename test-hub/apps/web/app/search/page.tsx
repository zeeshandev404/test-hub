import type { Metadata } from 'next';
import Link from 'next/link';
import { Briefcase, Landmark, Building2, BookOpen, ListTree, FileText, FileQuestion, Newspaper, ArrowRight, SearchX } from 'lucide-react';
import { apiGet, fallbackCatalog } from '@/lib/api';
import { Breadcrumbs, Card, SearchForm, EmptyState, PageHeader, Badge, cardHover } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search jobs, testing agencies, departments, subjects, topics, past papers and MCQs on Test Hub.',
  robots: { index: false, follow: true },
};

function localSearch(q: string) {
  const needle = q.toLowerCase();
  const match = (items: any[], fields: string[]) =>
    items.filter(i => fields.some(f => String(i[f] || '').toLowerCase().includes(needle))).slice(0, 10);
  return {
    query: q, results: {
      jobs: match(fallbackCatalog.jobs, ['title', 'overview']),
      departments: match(fallbackCatalog.departments, ['name']),
      authorities: match(fallbackCatalog.authorities, ['name', 'shortName']),
      subjects: match(fallbackCatalog.subjects, ['name', 'description']),
      topics: [], pastPapers: [],
      mcqs: match(fallbackCatalog.mcqs, ['question', 'topic']),
      articles: [],
    },
  };
}

const SECTIONS: [string, string, any, (i: any) => string, (i: any) => string][] = [
  ['jobs', 'Jobs', Briefcase, i => i.title, i => `/jobs/${i.slug}`],
  ['authorities', 'Testing Agencies', Landmark, i => `${i.shortName} — ${i.name}`, i => `/jobs/${i.slug}`],
  ['departments', 'Departments', Building2, i => i.name, i => `/jobs/${i.slug}`],
  ['subjects', 'Subjects', BookOpen, i => i.name, i => `/subjects/${i.slug}`],
  ['topics', 'Topics', ListTree, i => i.name, i => `/subjects/${i.subjectSlug}?topic=${encodeURIComponent(i.name)}`],
  ['pastPapers', 'Past Papers', FileText, i => i.title, i => `/past-papers/${i.slug || i.id}`],
  ['mcqs', 'MCQs', FileQuestion, i => i.question, i => `/subjects/${i.subjectSlug}`],
  ['articles', 'Articles', Newspaper, i => i.title, () => '/current-affairs'],
];
const SUGGESTIONS = ['NCCIA Inspector', 'Punjab Police SI MCQs', 'Computer Science DBMS', 'English synonyms', 'PPSC past papers', 'General Knowledge test'];

export default async function SearchPage({ searchParams }: { searchParams: Promise<any> }) {
  const params = await searchParams;
  const q = String(params.q || '').trim();
  const data = q ? await apiGet<any>(`/search?q=${encodeURIComponent(q)}`, localSearch(q)) : { results: {} };
  const results = data.results || {};
  const total = Object.values<any>(results).reduce((s, a) => s + (a?.length || 0), 0);
  return (
    <>
      <Breadcrumbs items={[{ label: 'Search' }]} />
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <PageHeader eyebrow="Search" title="Search Test Hub"
          sub="Find a job, testing agency, department, subject, topic, past paper or MCQ." />
        <div className="mt-6"><SearchForm large defaultValue={q} /></div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium text-slate-400">Try:</span>
          {SUGGESTIONS.map(s => (
            <Link key={s} href={`/search?q=${encodeURIComponent(s)}`}
              className="rounded-full border border-line bg-white px-3.5 py-1.5 font-medium text-slate-600 shadow-card transition hover:border-brand/40 hover:text-brand">{s}</Link>
          ))}
        </div>

        {q && (
          <p className="mt-8 flex items-center gap-2 text-sm text-slate-500" role="status">
            <Badge tone={total ? 'blue' : 'amber'}>{total} result{total === 1 ? '' : 's'}</Badge> for “{q}”
          </p>
        )}
        {q && total === 0 && (
          <div className="mt-5">
            <EmptyState icon={<SearchX size={22} />} title="No results found"
              body="Try a job title (Sub Inspector), an agency (PPSC), a department (NCCIA) or a subject (English) — or browse the categories below."
              href="/jobs" cta="Browse Job Preparation" />
          </div>
        )}
        {!q && (
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              { icon: Briefcase, title: 'Job Preparation', body: 'By agency, department and post.', href: '/jobs' },
              { icon: BookOpen, title: 'Subjects', body: 'Topic-wise MCQs with explanations.', href: '/subjects' },
              { icon: FileText, title: 'Past Papers', body: 'Source-referenced, verified papers.', href: '/past-papers' },
            ].map(c => (
              <Link key={c.href} href={c.href} className="group">
                <Card className={cardHover}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-brand"><c.icon size={18} aria-hidden /></span>
                  <h2 className="mt-3 font-bold text-navy">{c.title}</h2>
                  <p className="mt-1 text-sm text-slate-500">{c.body}</p>
                </Card>
              </Link>
            ))}
          </div>
        )}
        {SECTIONS.map(([key, title, Icon, label, href]) => results[key]?.length ? (
          <section key={key} className="mt-10" aria-label={title}>
            <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-navy">
              <Icon size={19} className="text-brand" aria-hidden />{title}
              <Badge tone="grey">{results[key].length}</Badge>
            </h2>
            <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
              {results[key].map((item: any) => (
                <Link key={item.id || item.slug} href={href(item)} className="group">
                  <Card className={`${cardHover} flex items-center gap-3 p-4 sm:p-4`}>
                    <p className="min-w-0 flex-1 font-medium leading-6 text-ink">{label(item)}</p>
                    <ArrowRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        ) : null)}
      </div>
    </>
  );
}
