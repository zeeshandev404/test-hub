import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarCheck, Timer, ListChecks } from 'lucide-react';
import { Breadcrumbs, PageHeader, btnGhost } from '@/components/ui';
import { ExamEngine } from '@/components/practice';

export const metadata: Metadata = {
  title: 'Daily Quiz — 10 Mixed MCQs',
  description: 'A fresh 10-question mixed-subject quiz every day with instant explanations.',
  alternates: { canonical: '/daily-quiz' },
};

export default function DailyQuiz() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Daily Quiz' }]} />
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <PageHeader eyebrow="Daily practice" title="Daily Quiz"
          sub="Ten mixed MCQs, ten minutes, rotating daily. Small daily practice compounds — build the streak." />
        <div className="mt-5 flex flex-wrap gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3.5 py-1.5 font-semibold text-navy"><ListChecks size={15} aria-hidden /> 10 questions</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3.5 py-1.5 font-semibold text-navy"><Timer size={15} aria-hidden /> 10 minutes</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3.5 py-1.5 font-semibold text-navy"><CalendarCheck size={15} aria-hidden /> New set daily</span>
          <Link href="/exam" className={`${btnGhost} px-3.5 py-1.5`}>Want a longer mock test?</Link>
        </div>
        <div className="mt-7">
          <ExamEngine initial={{ source: 'daily', title: 'Daily Quiz', totalQuestions: 10, durationMinutes: 10 }} />
        </div>
      </div>
    </>
  );
}
