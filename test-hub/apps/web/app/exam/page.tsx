import type { Metadata } from 'next';
import Link from 'next/link';
import { Timer, LayoutGrid, Flag, Save } from 'lucide-react';
import { Breadcrumbs, PageHeader, btnGhost } from '@/components/ui';
import { ExamEngine } from '@/components/practice';

export const metadata: Metadata = {
  title: 'Online Mock Test',
  description: 'Professional computer-based mock test with timer, question palette, negative marking and detailed results.',
  alternates: { canonical: '/exam' },
};

export default function ExamPage() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Mock Test' }]} />
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <PageHeader eyebrow="Mock test" title="Online Mock Test"
          sub="A full computer-based testing experience: countdown timer, question palette, mark-for-review, auto-save and server-scored results with explanations." />
        <div className="mt-5 flex flex-wrap gap-2 text-sm">
          {[
            { icon: Timer, text: 'Countdown timer' },
            { icon: LayoutGrid, text: 'Question palette' },
            { icon: Flag, text: 'Mark for review' },
            { icon: Save, text: 'Answers auto-save' },
          ].map(f => (
            <span key={f.text} className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3.5 py-1.5 font-semibold text-navy">
              <f.icon size={15} aria-hidden />{f.text}
            </span>
          ))}
          <Link href="/jobs" className={`${btnGhost} px-3.5 py-1.5`}>Post-wise mock tests</Link>
        </div>
        <div className="mt-7">
          <ExamEngine initial={{ title: 'Mixed Mock Test', totalQuestions: 25, durationMinutes: 30 }} />
        </div>
      </div>
    </>
  );
}
