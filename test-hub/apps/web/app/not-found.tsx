import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchX, Briefcase, BookOpen, FileText, Sparkles } from 'lucide-react';
import { Card, SearchForm, btnGhost } from '@/components/ui';

export const metadata: Metadata = { title: 'Page Not Found', robots: { index: false, follow: true } };

export default function NotFound() {
  const shortcuts = [
    { icon: Briefcase, label: 'Job Preparation', href: '/jobs' },
    { icon: BookOpen, label: 'Subjects', href: '/subjects' },
    { icon: FileText, label: 'Past Papers', href: '/past-papers' },
    { icon: Sparkles, label: 'Guess Paper Generator', href: '/guess-paper-generator' },
  ];
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <Card className="px-6 py-12 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-50 text-brand">
          <SearchX size={26} aria-hidden />
        </span>
        <p className="mt-4 text-sm font-bold uppercase tracking-widest text-brand">Error 404</p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-navy">Page not found</h1>
        <p className="mx-auto mt-2.5 max-w-md leading-7 text-slate-500">
          This page may have moved or never existed. Search for a job, department, subject or past paper instead.
        </p>
        <div className="mx-auto mt-6 max-w-xl text-left"><SearchForm large /></div>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          {shortcuts.map(s => (
            <Link key={s.href} href={s.href} className={btnGhost}><s.icon size={15} aria-hidden />{s.label}</Link>
          ))}
        </div>
        <p className="mt-6 text-sm"><Link href="/" className="font-semibold text-brand hover:underline">Back to home</Link></p>
      </Card>
    </div>
  );
}
