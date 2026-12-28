import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Download, ExternalLink, FileText, Sparkles, Briefcase, KeyRound, Info } from 'lucide-react';
import { PrintButton } from '@/components/print-button';
import { apiGet, API_URL } from '@/lib/api';
import { Card, Badge, Breadcrumbs, btnPrimary, btnGhost, wrap } from '@/components/ui';

export const revalidate = 300;
async function load(slug: string) { return apiGet<any>(`/past-papers/${slug}`, null); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const p = await load(slug);
  if (!p) return { title: 'Past paper not found', robots: { index: false } };
  const title = `${p.title}${p.year ? ` (${p.year})` : ''} — Past Paper${p.solved ? ' with Solution' : ''}`;
  const description = p.description || 'Source-referenced past paper with exam details and answer key.';
  return { title, description, alternates: { canonical: `/past-papers/${slug}` }, openGraph: { title, description } };
}

export default async function PastPaperDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const p = await load(slug);
  if (!p) notFound();
  const pdfUrl = p.pdfUrl ? (p.pdfUrl.startsWith('http') ? p.pdfUrl : `${API_URL}${p.pdfUrl}`) : '';
  const details: [string, string][] = [
    ['Authority', String(p.authoritySlug || '—').toUpperCase()],
    ['Department', String(p.departmentSlug || '—').replace(/-/g, ' ')],
    ['Year', p.year ? String(p.year) : '—'],
    ['Format', p.format || 'PDF'],
    ['Solved', p.solved ? 'Yes — with solution' : 'No'],
    ['Verification', p.verified ? 'Verified against source' : 'Verification pending'],
  ];
  return (
    <>
      <Breadcrumbs items={[{ label: 'Past Papers', href: '/past-papers' }, { label: p.title }]} />
      <div className={`${wrap} py-8`}>
        <div className="flex flex-wrap gap-1.5">
          {p.year && <Badge tone="grey">{p.year}</Badge>}
          {p.authoritySlug && <Badge>{String(p.authoritySlug).toUpperCase()}</Badge>}
          {p.solved && <Badge tone="green">Solved</Badge>}
          {p.verified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Verification pending</Badge>}
        </div>
        <h1 className="mt-3 max-w-4xl text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{p.title}</h1>
        {p.description && <p className="mt-3 max-w-3xl leading-7 text-slate-600">{p.description}</p>}
        <div className="mt-6 flex flex-wrap gap-3 no-print">
          {pdfUrl && <a href={pdfUrl} download className={btnPrimary}><Download size={16} aria-hidden /> Download PDF</a>}
          <PrintButton />
          {p.jobSlug && <Link href={`/jobs/${p.jobSlug}`} className={btnGhost}><Briefcase size={15} aria-hidden /> Prepare for this post</Link>}
          <Link href="/guess-paper-generator" className={btnGhost}><Sparkles size={15} aria-hidden /> Generate a guess paper</Link>
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-3">
          <Card>
            <h2 className="flex items-center gap-2 font-bold text-navy"><Info size={17} className="text-brand" aria-hidden /> Exam details</h2>
            <dl className="mt-4 divide-y divide-line text-sm">
              {details.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="text-right font-semibold capitalize text-navy">{v}</dd>
                </div>
              ))}
            </dl>
            {p.sourceUrl && (
              <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                Source reference <ExternalLink size={14} aria-hidden />
              </a>
            )}
            <p className="mt-4 border-t border-line pt-4 text-xs leading-5 text-slate-400">
              Historical papers belong to their respective authorities and are shared for education with attribution.
            </p>
          </Card>
          <Card className="lg:col-span-2">
            <h2 className="flex items-center gap-2 font-bold text-navy"><KeyRound size={17} className="text-brand" aria-hidden /> Answer key</h2>
            {p.answerKey
              ? <p className="mt-3 whitespace-pre-wrap rounded-xl bg-mist p-4 font-mono text-sm leading-7 text-slate-700">{p.answerKey}</p>
              : <p className="mt-3 text-sm leading-6 text-slate-500">Answer key not published for this paper yet. Try the questions first, then check explanations in the related subject MCQs.</p>}
          </Card>
        </div>

        {pdfUrl ? (
          <section aria-label="Paper preview" className="mt-8">
            <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-navy">
              <FileText size={19} className="text-brand" aria-hidden /> Paper preview
            </h2>
            <div className="mt-4 overflow-hidden rounded-xl2 border border-line bg-mist shadow-card">
              <iframe src={pdfUrl} title={`${p.title} PDF preview`} className="h-[80vh] w-full" />
            </div>
            <p className="mt-3 text-sm text-slate-500 no-print">
              Preview not loading? <a href={pdfUrl} download className="font-semibold text-brand hover:underline">Download the PDF</a> instead.
            </p>
          </section>
        ) : (
          <Card className="mt-8 text-center">
            <FileText className="mx-auto text-slate-300" size={30} aria-hidden />
            <p className="mt-3 font-semibold text-navy">PDF preview unavailable</p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">The file for this paper is not attached yet. Use the exam details and answer key above, or generate a guess paper for this post.</p>
          </Card>
        )}
      </div>
    </>
  );
}
