import type { Metadata } from 'next';
import { Sparkles, ShieldAlert } from 'lucide-react';
import { Breadcrumbs, PageHeader, Alert } from '@/components/ui';
import { AiAssistant } from '@/components/tools';

export const metadata: Metadata = {
  title: 'AI Educational Assistant',
  description: 'Ask questions about MCQs, grammar, mathematics, computer science and general knowledge.',
  alternates: { canonical: '/ai-assistant' },
};

export default function AiPage() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'AI Assistant' }]} />
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
        <PageHeader eyebrow="Study help" title="AI Educational Assistant"
          sub="Get clear explanations for exam concepts — grammar, mathematics, computer science, general knowledge and more. Tap an example or write your own question." />
        <Alert tone="info" className="mt-6 flex gap-2.5">
          <ShieldAlert size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden />
          <span>AI output is educational guidance, not official information — always verify important facts, syllabus
            details and dates from official sources. Do not include sensitive personal information in your questions.</span>
        </Alert>
        <div className="mt-6"><AiAssistant /></div>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
          <Sparkles size={13} aria-hidden /> Explanations are generated on request; nothing here is presented as an official answer key.
        </p>
      </div>
    </>
  );
}
