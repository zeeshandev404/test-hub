import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Briefcase, FileText, Sparkles, ArrowRight, BadgeCheck, ClipboardList, Landmark, Building2 } from 'lucide-react';
import { apiGet, fallbackCatalog } from '@/lib/api';
import {
  Card, Badge, Breadcrumbs, PageHeader, ProgressBar, EmptyState,
  btnPrimary, btnAccent, btnGhost, cardHover, wrap, AdSlot,
} from '@/components/ui';
import { ExamEngine } from '@/components/practice';

export const revalidate = 300;
export function generateStaticParams() {
  return [...fallbackCatalog.jobs, ...fallbackCatalog.authorities, ...fallbackCatalog.departments].map((x: any) => ({ slug: x.slug }));
}
async function load(slug: string) {
  const job = fallbackCatalog.jobs.find(j => j.slug === slug);
  const authority = fallbackCatalog.authorities.find(a => a.slug === slug);
  const department = fallbackCatalog.departments.find(d => d.slug === slug);
  const fallback = job ? { type: 'job', ...job, pastPapers: [], relatedJobs: fallbackCatalog.jobs.filter(j => j.departmentSlug === job.departmentSlug && j.slug !== slug) }
    : authority ? { type: 'authority', ...authority, jobs: fallbackCatalog.jobs.filter(j => j.authoritySlug === slug) }
    : department ? { type: 'department', ...department, jobs: fallbackCatalog.jobs.filter(j => j.departmentSlug === slug) } : null;
  return apiGet<any>(`/jobs/${slug}`, fallback);
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const data = await load(slug);
  if (!data) return { title: 'Not found', robots: { index: false } };
  const title = data.type === 'job'
    ? `${data.title} Preparation — Syllabus, MCQs, Past Papers & Mock Test`
    : `${data.name || data.shortName} Jobs Preparation`;
  const description = (data.overview || data.description || '').slice(0, 160);
  return { title, description, alternates: { canonical: `/jobs/${slug}` }, openGraph: { title, description } };
}

function JobCard({ j }: { j: any }) {
  return (
    <Link href={`/jobs/${j.slug}`} className="group">
      <Card className={cardHover}>
        <div className="flex items-start justify-between gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-brand"><Briefcase size={18} aria-hidden /></span>
          <Badge>{String(j.authoritySlug).toUpperCase()}</Badge>
        </div>
        <h3 className="mt-3.5 font-bold text-navy">{j.title}</h3>
        {j.overview && <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">{j.overview}</p>}
        <p className="mt-3.5 inline-flex items-center gap-1 text-sm font-semibold text-brand">
          Prepare for this post <ArrowRight size={15} className="transition group-hover:translate-x-0.5" aria-hidden />
        </p>
      </Card>
    </Link>
  );
}

export default async function JobDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const data = await load(slug);
  if (!data) notFound();

  /* ----- Agency / department landing ----- */
  if (data.type !== 'job') {
    const isAuthority = data.type === 'authority';
    return (
      <>
        <Breadcrumbs items={[{ label: 'Job Preparation', href: '/jobs' }, { label: data.name || data.shortName }]} />
        <div className={`${wrap} py-8`}>
          <PageHeader
            eyebrow={isAuthority ? 'Testing agency' : 'Department'}
            title={`${data.name || data.shortName} Preparation`}
            sub={data.description} />
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/guess-paper-generator" className={btnAccent}><Sparkles size={16} aria-hidden /> Guess Paper Generator</Link>
            <Link href="/past-papers" className={btnGhost}><FileText size={16} aria-hidden /> Past Papers</Link>
            <Link href="/subjects" className={btnGhost}>Subject MCQs</Link>
          </div>
          <h2 className="mt-12 flex items-center gap-2 text-2xl font-extrabold tracking-tight text-navy">
            {isAuthority ? <Landmark size={20} className="text-brand" aria-hidden /> : <Building2 size={20} className="text-brand" aria-hidden />}
            Posts
            {data.jobs?.length > 0 && <Badge tone="grey">{data.jobs.length}</Badge>}
          </h2>
          <div className="mt-5">
            {data.jobs?.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.jobs.map((j: any) => <JobCard key={j.slug} j={j} />)}
              </div>
            ) : (
              <EmptyState title="Posts are being added" body="Browse all job preparation meanwhile." href="/jobs" cta="All posts" />
            )}
          </div>
        </div>
      </>
    );
  }

  /* ----- Single post ----- */
  const papers = data.pastPapers || [];
  return (
    <>
      <Breadcrumbs items={[
        { label: 'Job Preparation', href: '/jobs' },
        { label: String(data.authoritySlug).toUpperCase(), href: `/jobs/${data.authoritySlug}` },
        { label: data.title },
      ]} />
      <div className={`${wrap} py-8`}>
        <div className="flex flex-wrap gap-2">
          <Badge>{String(data.authoritySlug).toUpperCase()}</Badge>
          <Badge tone="grey">{data.department?.name || String(data.departmentSlug).replace(/-/g, ' ')}</Badge>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{data.title} Preparation</h1>
        <p className="mt-3 max-w-3xl leading-7 text-slate-600">{data.overview}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/guess-paper-generator" className={btnAccent}><Sparkles size={16} aria-hidden /> Generate Guess Paper — 5 Free</Link>
          <Link href={`/past-papers?post=${data.slug}`} className={btnGhost}><FileText size={16} aria-hidden /> Past Papers</Link>
          <Link href="/subjects" className={btnGhost}>Subject MCQs</Link>
        </div>
        <AdSlot placement="jobs" />

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          <Card>
            <h2 className="flex items-center gap-2 font-bold text-navy"><BadgeCheck size={17} className="text-brand" aria-hidden /> Eligibility</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{data.eligibility}</p>
          </Card>
          <Card>
            <h2 className="flex items-center gap-2 font-bold text-navy"><ClipboardList size={17} className="text-brand" aria-hidden /> Exam pattern</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{data.examPattern}</p>
          </Card>
          <Card>
            <h2 className="flex items-center gap-2 font-bold text-navy"><Landmark size={17} className="text-brand" aria-hidden /> Testing authority</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{data.authority?.name || String(data.authoritySlug).toUpperCase()}</p>
            <Link href={`/jobs/${data.authoritySlug}`} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
              All {String(data.authoritySlug).toUpperCase()} posts <ArrowRight size={14} aria-hidden />
            </Link>
          </Card>
        </div>

        <h2 className="mt-12 text-2xl font-extrabold tracking-tight text-navy">Official syllabus distribution</h2>
        <p className="mt-1.5 text-sm text-slate-500">Used by the mock test and guess-paper generator. Verify against the official advertisement.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(data.syllabus || []).map((s: any) => (
            <Link key={s.subject} href={`/subjects/${s.subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="group">
              <Card className={`${cardHover} p-4 sm:p-5`}>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-navy">{s.subject}</span><Badge>{s.percentage}%</Badge>
                </div>
                <div className="mt-3"><ProgressBar value={s.percentage} label={`${s.subject} share of syllabus`} /></div>
                <p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                  Practise {s.subject} MCQs <ArrowRight size={14} className="transition group-hover:translate-x-0.5" aria-hidden />
                </p>
              </Card>
            </Link>
          ))}
        </div>

        <h2 className="mt-14 text-2xl font-extrabold tracking-tight text-navy">Full mock test</h2>
        <p className="mt-1.5 text-sm text-slate-500">Timed, syllabus-weighted and scored instantly with explanations.</p>
        <div className="mt-5">
          <ExamEngine initial={{ jobSlug: data.slug, source: 'job', title: `${data.title} Mock Test`, totalQuestions: 25, durationMinutes: 30 }} />
        </div>

        <h2 className="mt-14 text-2xl font-extrabold tracking-tight text-navy">Relevant past papers</h2>
        <div className="mt-5">
          {papers.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {papers.map((p: any) => (
                <Link key={p.id} href={`/past-papers/${p.slug || p.id}`} className="group">
                  <Card className={cardHover}>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand"><FileText size={18} aria-hidden /></span>
                    <h3 className="mt-3.5 font-bold text-navy">{p.title}</h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.year && <Badge tone="grey">{p.year}</Badge>}
                      {p.solved && <Badge tone="green">Solved</Badge>}
                      {p.verified && <Badge tone="green">Verified</Badge>}
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon={<FileText size={22} />} title="No past papers published for this post yet"
              body="We publish only genuine, source-referenced papers. Use the mock test and guess paper generator meanwhile."
              href="/guess-paper-generator" cta="Generate a Guess Paper" />
          )}
        </div>

        {data.relatedJobs?.length > 0 && (
          <>
            <h2 className="mt-14 text-2xl font-extrabold tracking-tight text-navy">Related jobs</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.relatedJobs.map((j: any) => <JobCard key={j.slug} j={j} />)}
            </div>
          </>
        )}
      </div>
    </>
  );
}
