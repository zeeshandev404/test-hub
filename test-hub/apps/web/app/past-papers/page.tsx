import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText, Filter, X, ArrowRight } from 'lucide-react';
import { apiGet, fallbackCatalog, pageItems } from '@/lib/api';
import { Card, Badge, Breadcrumbs, EmptyState, PageHeader, input, label, btnPrimary, btnGhost, cardHover, wrap, AdSlot } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Past Papers Library — PPSC, FPSC, Police, NCCIA',
  description: 'Browse genuine, source-referenced past papers by testing authority, department, post and year. Solved papers, answer keys and PDF downloads.',
  alternates: { canonical: '/past-papers' },
};
export const revalidate = 300;

export default async function PastPapersPage({ searchParams }: { searchParams: Promise<any> }) {
  const params = await searchParams;
  const qs = new URLSearchParams({ limit: '50' });
  for (const k of ['authority', 'department', 'post', 'year', 'solved', 'verified', 'q']) if (params[k]) qs.set(k, params[k]);
  const [papersData, authData, deptData] = await Promise.all([
    apiGet(`/past-papers?${qs}`, { items: [] as any[] }),
    apiGet('/testing-authorities?limit=20', { items: fallbackCatalog.authorities }),
    apiGet('/departments?limit=30', { items: fallbackCatalog.departments }),
  ]);
  const papers = pageItems(papersData);
  const hasFilters = ['authority', 'department', 'post', 'year', 'solved', 'verified', 'q'].some(k => params[k]);

  return (
    <>
      <Breadcrumbs items={[{ label: 'Past Papers' }]} />
      <div className={`${wrap} py-8`}>
        <PageHeader eyebrow="Past papers library" title="Past Papers Library"
          sub="Navigate by testing authority → department → post → year. Every paper carries a source reference and verification status; we never publish fabricated historical papers." />

        <form method="get" className="mt-7 rounded-xl2 border border-line bg-white p-5 shadow-card" aria-label="Filter past papers">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={label} htmlFor="pp-q">Search</label>
              <input id="pp-q" name="q" type="search" defaultValue={params.q || ''} placeholder="Search papers…" className={input} />
            </div>
            <div>
              <label className={label} htmlFor="pp-authority">Testing authority</label>
              <select id="pp-authority" name="authority" defaultValue={params.authority || ''} className={input}>
                <option value="">All authorities</option>
                {pageItems(authData).map((a: any) => <option key={a.slug} value={a.slug}>{a.shortName}</option>)}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="pp-department">Department</label>
              <select id="pp-department" name="department" defaultValue={params.department || ''} className={input}>
                <option value="">All departments</option>
                {pageItems(deptData).map((d: any) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="pp-year">Year</label>
              <input id="pp-year" name="year" type="number" min={1990} max={2100} defaultValue={params.year || ''} placeholder="e.g. 2024" className={input} />
            </div>
            <div>
              <label className={label} htmlFor="pp-solved">Solved</label>
              <select id="pp-solved" name="solved" defaultValue={params.solved || ''} className={input}>
                <option value="">Solved &amp; unsolved</option><option value="true">Solved only</option><option value="false">Unsolved only</option>
              </select>
            </div>
            <div>
              <label className={label} htmlFor="pp-verified">Verification</label>
              <select id="pp-verified" name="verified" defaultValue={params.verified || ''} className={input}>
                <option value="">Verified &amp; pending</option><option value="true">Verified only</option><option value="false">Verification pending</option>
              </select>
            </div>
            <div className="flex items-end gap-2 sm:col-span-2">
              <button className={btnPrimary} type="submit"><Filter size={15} aria-hidden /> Apply filters</button>
              {hasFilters && <Link href="/past-papers" className={btnGhost}><X size={15} aria-hidden /> Clear</Link>}
            </div>
          </div>
          {params.post && <p className="mt-3 text-sm text-slate-500">Showing papers for post: <strong className="text-navy">{String(params.post).replace(/-/g, ' ')}</strong></p>}
        </form>
        <AdSlot placement="pastPapers" />

        <div className="mt-8 flex items-center gap-3">
          <h2 className="text-xl font-extrabold tracking-tight text-navy">{hasFilters ? 'Matching papers' : 'All past papers'}</h2>
          <Badge tone="grey">{papers.length}</Badge>
        </div>
        <div className="mt-4">
          {papers.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {papers.map((p: any) => (
                <Link key={p.id} href={`/past-papers/${p.slug || p.id}`} className="group">
                  <Card className={cardHover}>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand"><FileText size={18} aria-hidden /></span>
                    <h3 className="mt-3.5 font-bold leading-6 text-navy">{p.title}</h3>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {p.year && <Badge tone="grey">{p.year}</Badge>}
                      {p.authoritySlug && <Badge>{String(p.authoritySlug).toUpperCase()}</Badge>}
                      {p.solved && <Badge tone="green">Solved</Badge>}
                      {p.verified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Verification pending</Badge>}
                      <Badge tone="grey">PDF</Badge>
                    </div>
                    {p.description && <p className="mt-2.5 line-clamp-2 text-sm leading-6 text-slate-500">{p.description}</p>}
                    <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                      Open paper <ArrowRight size={15} className="transition group-hover:translate-x-0.5" aria-hidden />
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon={<FileText size={22} />}
              title={hasFilters ? 'No past papers match these filters' : 'No past papers published yet'}
              body="Our editors are adding genuine papers with source references. Meanwhile, practise with job mock tests and the guess paper generator."
              href={hasFilters ? '/past-papers' : '/jobs'} cta={hasFilters ? 'Clear filters' : 'Browse Job Preparation'} />
          )}
        </div>
      </div>
    </>
  );
}
