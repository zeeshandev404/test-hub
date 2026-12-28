import type { Metadata } from 'next';
import Link from 'next/link';
import { Briefcase, Landmark, Building2, ArrowRight, X } from 'lucide-react';
import { apiGet, fallbackCatalog, pageItems } from '@/lib/api';
import { Card, Badge, Breadcrumbs, SearchForm, EmptyState, PageHeader, ChipLink, cardHover, wrap } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Government Job Preparation — PPSC, FPSC, Police, NCCIA, FIA',
  description: 'Searchable directory of Pakistan government job preparation: testing agencies, departments, syllabus distribution, past papers and mock tests.',
  alternates: { canonical: '/jobs' },
};
export const revalidate = 300;

export default async function JobsPage({ searchParams }: { searchParams: Promise<any> }) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  if (params.authority) qs.set('authority', params.authority);
  if (params.department) qs.set('department', params.department);
  qs.set('limit', '50');
  const [jobsData, authData, deptData] = await Promise.all([
    apiGet(`/jobs?${qs}`, { items: fallbackCatalog.jobs }),
    apiGet('/testing-authorities?limit=20', { items: fallbackCatalog.authorities }),
    apiGet('/departments?limit=30', { items: fallbackCatalog.departments }),
  ]);
  const authorities = pageItems(authData), departments = pageItems(deptData);
  const jobs = pageItems(jobsData).filter((j: any) =>
    (!params.authority || j.authoritySlug === params.authority) &&
    (!params.department || j.departmentSlug === params.department));
  const activeAuthority = authorities.find((a: any) => a.slug === params.authority);
  const activeDepartment = departments.find((d: any) => d.slug === params.department);

  return (
    <>
      <Breadcrumbs items={[{ label: 'Job Preparation' }]} />
      <div className={`${wrap} py-8`}>
        <PageHeader eyebrow="Job preparation" title="Government Job Preparation"
          sub="Choose a testing agency, department or post. Every job page includes the syllabus distribution, subject-wise MCQs, mock tests, past papers and a guess-paper generator." />
        <div className="mt-6 max-w-2xl"><SearchForm /></div>

        <h2 className="mt-12 text-xl font-extrabold tracking-tight text-navy">Testing agencies</h2>
        <p className="mt-1 text-sm text-slate-500">PPSC, FPSC, SPSC, NTS, OTS, PTS, ETEA and more — preparation organised by who conducts the test.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {authorities.map((a: any) => (
            <Link key={a.slug} href={`/jobs/${a.slug}`} className="group">
              <Card className={`${cardHover} p-4 sm:p-5`}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-brand transition group-hover:bg-brand group-hover:text-white">
                  <Landmark size={18} aria-hidden />
                </span>
                <h3 className="mt-3 font-extrabold text-navy">{a.shortName}</h3>
                <p className="line-clamp-1 text-sm text-slate-500">{a.name}</p>
              </Card>
            </Link>
          ))}
        </div>

        <h2 className="mt-12 text-xl font-extrabold tracking-tight text-navy">Departments</h2>
        <p className="mt-1 text-sm text-slate-500">NCCIA, FIA, Police, FBR, NADRA and other departments students prepare for.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {departments.map((d: any) => (
            <ChipLink key={d.slug} href={`/jobs/${d.slug}`}>
              <Building2 size={15} className="text-brand" aria-hidden />{d.name}
            </ChipLink>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-extrabold tracking-tight text-navy">Posts</h2>
          <Badge tone="grey">{jobs.length} post{jobs.length === 1 ? '' : 's'}</Badge>
          {(activeAuthority || activeDepartment) && (
            <>
              <span className="text-sm text-slate-500">
                Filtered by {[activeAuthority?.shortName, activeDepartment?.name].filter(Boolean).join(' · ')}
              </span>
              <Link href="/jobs" className="inline-flex items-center gap-1 rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white hover:bg-navy-700">
                <X size={13} aria-hidden /> Clear filter
              </Link>
            </>
          )}
        </div>
        <div className="mt-4">
          {jobs.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {jobs.map((j: any) => (
                <Link key={j.slug} href={`/jobs/${j.slug}`} className="group">
                  <Card className={cardHover}>
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-brand"><Briefcase size={18} aria-hidden /></span>
                      <span className="flex flex-wrap justify-end gap-1.5">
                        <Badge>{String(j.authoritySlug).toUpperCase()}</Badge>
                        <Badge tone="grey">{String(j.departmentSlug).replace(/-/g, ' ')}</Badge>
                      </span>
                    </div>
                    <h3 className="mt-3.5 font-bold text-navy">{j.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">{j.overview}</p>
                    {(j.syllabus || []).length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {j.syllabus.slice(0, 3).map((s: any) => <Badge key={s.subject} tone="grey">{s.subject} {s.percentage}%</Badge>)}
                      </div>
                    )}
                    <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                      Syllabus, MCQs &amp; mock test <ArrowRight size={15} className="transition group-hover:translate-x-0.5" aria-hidden />
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No posts match this filter" body="Try another agency or department, or browse all posts." href="/jobs" cta="View all posts" />
          )}
        </div>
      </div>
    </>
  );
}
