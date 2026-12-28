import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TYPING_PASSAGES } from '@testhub/shared';
import { Breadcrumbs, PageHeader, btnGhost } from '@/components/ui';
import { TypingLab } from '@/components/practice';

export function generateStaticParams() { return [{ lang: 'english' }, { lang: 'urdu' }]; }
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== 'english' && lang !== 'urdu') return { title: 'Typing test not found', robots: { index: false } };
  const name = lang === 'urdu' ? 'Urdu' : 'English';
  return {
    title: `${name} Typing Test — WPM & Accuracy`,
    description: `Free ${name} typing speed test with live WPM, accuracy, personal best and saved history.`,
    alternates: { canonical: `/typing-test/${lang}` },
  };
}

export default async function TypingPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (lang !== 'english' && lang !== 'urdu') notFound();
  const urdu = lang === 'urdu';
  return (
    <>
      <Breadcrumbs items={[{ label: 'Typing Test', href: '/typing-test' }, { label: urdu ? 'Urdu' : 'English' }]} />
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <PageHeader eyebrow="Typing test lab" title={urdu ? 'Urdu Typing Test' : 'English Typing Test'}
          sub="Choose a level and duration, then start typing — the timer starts on your first keystroke. Results save to your account when logged in." />
        <div className="mt-5">
          <Link href={urdu ? '/typing-test/english' : '/typing-test/urdu'} className={btnGhost}>
            Switch to {urdu ? 'English' : 'Urdu'} typing
          </Link>
        </div>
        <div className="mt-6"><TypingLab language={lang} passages={TYPING_PASSAGES[lang]} /></div>
      </div>
    </>
  );
}
