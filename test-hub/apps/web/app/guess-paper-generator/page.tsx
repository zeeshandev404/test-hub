import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import { apiGet, fallbackCatalog, pageItems } from '@/lib/api';
import { Breadcrumbs, Faq, PageHeader, wrap } from '@/components/ui';
import { GuessGenerator } from '@/components/tools';

export const metadata: Metadata = {
  title: 'AI Guess Paper Generator — Job & Custom Syllabus',
  description: 'Preview 5 questions free, then unlock a full PPSC/FPSC/NCCIA job guess paper for Rs. 100 with JazzCash — a syllabus and past-paper-pattern prediction with answers and explanations.',
  alternates: { canonical: '/guess-paper-generator' },
};
export const revalidate = 300;

export default async function GuessPage() {
  const [jobs, subjects] = await Promise.all([
    apiGet('/jobs?limit=50', { items: fallbackCatalog.jobs }),
    apiGet('/subjects?limit=50', { items: fallbackCatalog.subjects }),
  ]);
  return (
    <>
      <Breadcrumbs items={[{ label: 'Guess Paper Generator' }]} />
      <div className={`${wrap} py-8`}>
        <PageHeader eyebrow="Rs. 100 guess paper · 5 free preview" title="Guess Paper Generator"
          sub={<>Create a predicted practice paper in two ways: from a job&apos;s syllabus (5 questions free, full paper
            Rs. 100 with JazzCash), or from your own custom distribution for free — paste a syllabus or upload its PDF
            and review the extracted subjects before generating. Questions follow the syllabus and past-paper pattern;
            they are a prediction for practice, never leaked or guaranteed.</>} />
        <div className="mt-8"><GuessGenerator jobs={pageItems(jobs)} subjects={pageItems(subjects)} /></div>

        <div className="mx-auto mt-16 max-w-3xl">
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-navy">
            <BadgeCheck className="text-brand" aria-hidden /> How guess papers work
          </h2>
          <div className="mt-5">
            <Faq items={[
              { q: 'How are questions selected?', a: 'Questions are drawn from the published question bank in exact proportion to the syllabus percentages (largest-remainder allocation), without duplicates, respecting your difficulty setting.' },
              { q: 'What if the question bank is too small?', a: 'The generator tells you exactly which subjects are short and by how many questions. It never invents official past-paper questions or duplicates to fill the gap.' },
              { q: 'Does the AI know the real exam paper?', a: 'No. A guess paper is a practice prediction based on syllabus weightage, past-paper pattern and our question bank — not leaked or guaranteed questions.' },
              { q: 'What does Rs. 100 buy?', a: 'One unlocked guess paper for one job/post on your account, with the full question set, answers and explanations. You see a free 5-question preview before paying with JazzCash.' },
              { q: 'What if I pay but the paper does not unlock?', a: 'You get a full refund. The same applies if you are charged twice for the same paper. See the refund policy for how to claim and how quickly refunds are processed.' },
            ]} />
          </div>
          <p className="mt-5 text-center text-sm text-slate-500">
            Read our <Link href="/refund-policy" className="font-semibold text-brand hover:underline">refund policy</Link> before paying — it explains exactly when Rs. 100 is returned.
          </p>
        </div>
      </div>
    </>
  );
}
