import type { Metadata } from 'next';
import Link from 'next/link';
import { Keyboard, ArrowRight, Gauge, Target, History } from 'lucide-react';
import { Breadcrumbs, Card, PageHeader, cardHover, wrap } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Typing Test Lab — English & Urdu WPM',
  description: 'Free English and Urdu typing tests with live words-per-minute and accuracy, personal bests and history.',
  alternates: { canonical: '/typing-test' },
};

export default function TypingHub() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Typing Test' }]} />
      <div className={`${wrap} py-8`}>
        <PageHeader eyebrow="Typing test lab" title="Typing Test Lab"
          sub="Typing speed decides many clerk, data-entry and computer-operator posts. Practise in English or Urdu with live WPM and accuracy. WPM = (correct characters ÷ 5) ÷ minutes." />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Link href="/typing-test/english" className="group">
            <Card className={cardHover}>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-brand transition group-hover:bg-brand group-hover:text-white">
                <Keyboard size={22} aria-hidden />
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-navy">English Typing Test</h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">1, 2, 5 and 10-minute tests at beginner, intermediate and advanced levels, with live WPM and accuracy.</p>
              <p className="mt-4 inline-flex items-center gap-1 font-semibold text-brand">Start English test <ArrowRight size={16} className="transition group-hover:translate-x-0.5" aria-hidden /></p>
            </Card>
          </Link>
          <Link href="/typing-test/urdu" className="group">
            <Card className={cardHover}>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-brand transition group-hover:bg-brand group-hover:text-white">
                <Keyboard size={22} aria-hidden />
              </span>
              <h2 className="mt-4 text-xl font-extrabold text-navy">Urdu Typing Test — اردو</h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">Right-to-left Urdu Unicode passages with character accuracy and WPM, for posts that test Urdu typing.</p>
              <p className="mt-4 inline-flex items-center gap-1 font-semibold text-brand">Start Urdu test <ArrowRight size={16} className="transition group-hover:translate-x-0.5" aria-hidden /></p>
            </Card>
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { icon: Gauge, title: 'Live WPM', body: 'Speed and accuracy update as you type — no waiting for the result screen.' },
            { icon: Target, title: 'Character accuracy', body: 'Every character is checked against the passage, in English and Urdu alike.' },
            { icon: History, title: 'Saved history', body: 'Log in to keep your attempts and personal best on your dashboard.' },
          ].map(f => (
            <Card key={f.title} className="p-5">
              <f.icon size={20} className="text-brand" aria-hidden />
              <h3 className="mt-2.5 font-bold text-navy">{f.title}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-500">{f.body}</p>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
