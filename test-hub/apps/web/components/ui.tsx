import Link from 'next/link';
import { ArrowRight, Search, ChevronRight, ChevronDown, Inbox, AlertTriangle, Loader2 } from 'lucide-react';
import React from 'react';
import { SITE_URL } from '@/lib/api';

/**
 * Test Hub design-system primitives (shadcn/ui-style, built on the tokens in
 * tailwind.config.ts). Navy = headings/trust, brand blue = primary action,
 * amber = price/highlight only. Keep new UI on these primitives.
 */
export const wrap = 'mx-auto w-full max-w-7xl px-4 sm:px-6';

export const btn = 'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
export const btnPrimary = `${btn} bg-brand text-white shadow-card hover:bg-brand-600`;
export const btnNavy = `${btn} bg-navy text-white shadow-card hover:bg-navy-700`;
export const btnAccent = `${btn} bg-accent-500 text-navy-950 shadow-card hover:bg-accent-400`;
export const btnGhost = `${btn} border border-line bg-white text-ink hover:border-brand/40 hover:bg-mist hover:text-navy`;
export const btnOnDark = `${btn} border border-white/30 bg-white/5 text-white hover:bg-white/15`;
export const input = 'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm placeholder:text-slate-400 transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:bg-mist disabled:text-slate-400';
export const label = 'mb-1.5 block text-sm font-semibold text-ink';
export const hint = 'mt-1.5 text-xs leading-5 text-slate-500';
export const fieldError = 'mt-1.5 text-xs font-medium text-red-700';

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl2 border border-line bg-white p-5 shadow-card sm:p-6 ${className}`}>{children}</div>;
}
/** Card that lifts on hover — wrap in a <Link> for clickable catalogue cards. */
export const cardHover = 'h-full transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lift';

export function Badge({ children, tone = 'blue' }: { children: React.ReactNode; tone?: 'blue' | 'green' | 'amber' | 'grey' | 'red' | 'navy' }) {
  const tones = {
    blue: 'bg-brand-50 text-brand-700 ring-brand-100',
    green: 'bg-green-50 text-green-800 ring-green-100',
    amber: 'bg-amber-50 text-amber-800 ring-amber-100',
    grey: 'bg-mist text-slate-600 ring-line',
    red: 'bg-red-50 text-red-700 ring-red-100',
    navy: 'bg-navy text-white ring-navy',
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}>{children}</span>;
}

export function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] ${dark ? 'text-accent-400' : 'text-brand'}`}>
      <span aria-hidden className={`h-px w-6 ${dark ? 'bg-accent-400' : 'bg-brand'}`} />{children}
    </p>
  );
}

export function Section({ title, sub, href, eyebrow, children, className = '' }: {
  title: string; sub?: string; href?: string; eyebrow?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={`${wrap} py-10 sm:py-12 ${className}`}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-navy sm:text-[1.7rem]">{title}</h2>
          {sub && <p className="mt-1.5 text-sm leading-6 text-slate-500">{sub}</p>}
        </div>
        {href && <Link href={href} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-brand hover:bg-brand-50">View all <ArrowRight size={16} /></Link>}
      </div>
      {children}
    </section>
  );
}

/** Standard inner-page header: eyebrow, H1, intro copy, optional actions. */
export function PageHeader({ eyebrow, title, sub, children }: {
  eyebrow?: string; title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <div className="animate-fade-up">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{title}</h1>
      {sub && <p className="mt-3 max-w-3xl leading-7 text-slate-500">{sub}</p>}
      {children}
    </div>
  );
}

export function EmptyState({ title, body, href, cta, icon }: {
  title: string; body: string; href?: string; cta?: string; icon?: React.ReactNode;
}) {
  return (
    <Card className="px-6 py-12 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-brand">{icon || <Inbox size={22} />}</span>
      <h3 className="mt-4 text-lg font-bold text-navy">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{body}</p>
      {href && cta && <Link href={href} className={`${btnPrimary} mt-5`}>{cta}</Link>}
    </Card>
  );
}

export function LoadingState({ label: text = 'Loading…' }: { label?: string }) {
  return (
    <Card className="px-6 py-12 text-center" >
      <Loader2 className="mx-auto animate-spin text-brand" size={26} aria-hidden />
      <p className="mt-3 text-sm font-medium text-slate-500" role="status">{text}</p>
    </Card>
  );
}

export function ErrorState({ title = 'Something went wrong', body, href, cta }: {
  title?: string; body: string; href?: string; cta?: string;
}) {
  return (
    <Card className="border-red-100 px-6 py-12 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600"><AlertTriangle size={22} /></span>
      <h3 className="mt-4 text-lg font-bold text-navy">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{body}</p>
      {href && cta && <Link href={href} className={`${btnPrimary} mt-5`}>{cta}</Link>}
    </Card>
  );
}

/** Inline form/page alert. Use role="alert" for errors, role="status" for success. */
export function Alert({ tone = 'error', children, className = '' }: {
  tone?: 'error' | 'success' | 'warning' | 'info'; children: React.ReactNode; className?: string;
}) {
  const tones = {
    error: 'border-red-200 bg-red-50 text-red-800',
    success: 'border-green-200 bg-green-50 text-green-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    info: 'border-brand-100 bg-brand-50 text-navy',
  };
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm leading-6 ${tones[tone]} ${className}`}>{children}</p>
  );
}

export function ProgressBar({ value, tone = 'brand', label: ariaLabel }: { value: number; tone?: 'brand' | 'amber' | 'green'; label?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  const tones = { brand: 'bg-brand', amber: 'bg-accent-500', green: 'bg-green-600' };
  return (
    <div className="h-2 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={Math.round(clamped)} aria-valuemin={0} aria-valuemax={100} aria-label={ariaLabel}>
      <div className={`h-full rounded-full ${tones[tone]} transition-all duration-500`} style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function StatCard({ value, label: text, sub }: { value: React.ReactNode; label: string; sub?: string }) {
  return (
    <Card className="text-center">
      <p className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{text}</p>
      {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
    </Card>
  );
}

/** Pill link used for agencies / departments / topics. */
export function ChipLink({ href, active = false, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={active ? 'page' : undefined}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm shadow-card transition ${active ? 'bg-navy font-semibold text-white' : 'border border-line bg-white font-medium text-ink hover:border-brand/40 hover:text-brand'}`}>
      {children}
    </Link>
  );
}

export function SearchForm({ large = false, defaultValue = '' }: { large?: boolean; defaultValue?: string }) {
  return (
    <form action="/search" method="get" role="search"
      className={`flex w-full items-center gap-2 rounded-2xl border border-line bg-white p-1.5 shadow-lift ${large ? 'max-w-2xl' : ''}`}>
      <Search className="ml-2.5 shrink-0 text-slate-400" size={20} aria-hidden />
      <input name="q" type="search" defaultValue={defaultValue} autoComplete="off"
        placeholder="Search any job, department, subject or past paper…"
        className="w-full min-w-0 bg-transparent py-2 text-sm text-ink placeholder:text-slate-400 focus:outline-none"
        aria-label="Search Test Hub" />
      <button className={`${btnPrimary} shrink-0`} type="submit">Search</button>
    </form>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  const trail = [{ label: 'Home', href: '/' }, ...items];
  return (
    <nav aria-label="Breadcrumb" className={`${wrap} pt-6 text-sm text-slate-500`}>
      <ol className="flex flex-wrap items-center gap-1">
        {trail.map((item, idx) => {
          const last = idx === trail.length - 1;
          return (
            <li key={idx} className="flex items-center gap-1">
              {idx > 0 && <ChevronRight size={14} className="text-slate-300" aria-hidden />}
              {item.href && !last
                ? <Link href={item.href} className="rounded px-1 py-0.5 hover:text-brand">{item.label}</Link>
                : <span aria-current="page" className="px-1 py-0.5 font-semibold text-navy">{item.label}</span>}
            </li>
          );
        })}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          '@context': 'https://schema.org', '@type': 'BreadcrumbList',
          itemListElement: trail.map((item, idx) => ({
            '@type': 'ListItem', position: idx + 1, name: item.label,
            item: `${SITE_URL}${item.href || ''}`,
          })),
        }),
      }} />
    </nav>
  );
}

/** AdSense slot. Renders nothing unless a publisher ID and slot are configured (env/admin),
 *  so no fake ads ever appear. Never place this inside an active exam or typing input. */
export function AdSlot({ slot, placement }: { slot?: string; placement: string }) {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  if (!client || !slot) return null;
  return (
    <div className={`${wrap} py-4`} aria-label={`Advertisement (${placement})`}>
      <ins className="adsbygoogle block" style={{ display: 'block' }} data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
    </div>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="space-y-3">
      {items.map(i => (
        <details key={i.q} className="group rounded-xl2 border border-line bg-white shadow-card transition hover:border-brand/30">
          <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 font-semibold text-navy">
            {i.q}
            <ChevronDown size={18} className="faq-chevron shrink-0 text-slate-400" aria-hidden />
          </summary>
          <p className="px-5 pb-5 text-sm leading-6 text-slate-600">{i.a}</p>
        </details>
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(i => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })) }) }} />
    </div>
  );
}
