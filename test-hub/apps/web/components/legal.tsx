import Link from 'next/link';
import { Breadcrumbs, Card, Eyebrow } from './ui';

const POLICY_LINKS: [string, string][] = [
  ['About Us', '/about'], ['Contact Us', '/contact'], ['Privacy Policy', '/privacy'],
  ['Terms and Conditions', '/terms'], ['Refund Policy', '/refund-policy'],
  ['Editorial Policy', '/editorial-policy'], ['Copyright Policy', '/copyright'],
  ['Content Sources', '/content-sources'],
];
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: [string, string][] }) {
  return (
    <>
      <Breadcrumbs items={[{ label: title }]} />
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_260px]">
        <article className="min-w-0">
          <Eyebrow>Test Hub</Eyebrow>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-3xl text-lg leading-8 text-slate-600">{intro}</p>
          {sections.length > 1 && (
            <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2">
              {sections.map(([h]) => (
                <a key={h} href={`#${slugify(h)}`}
                  className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm font-medium text-ink shadow-card transition hover:border-brand/40 hover:text-brand">
                  {h}
                </a>
              ))}
            </nav>
          )}
          <Card className="mt-6">
            {sections.map(([h, b], idx) => (
              <section key={h} id={slugify(h)} className={`scroll-mt-32 ${idx > 0 ? 'mt-8 border-t border-line pt-8' : ''}`}>
                <h2 className="text-xl font-bold tracking-tight text-navy">{h}</h2>
                {b.split('\n\n').map((p, i) => <p key={i} className="mt-2.5 leading-7 text-slate-600">{p}</p>)}
              </section>
            ))}
          </Card>
          <p className="mt-6 text-sm text-slate-400">
            Last updated: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.
            Questions about this page: use the <Link href="/contact" className="font-semibold text-brand hover:underline">Contact page</Link>.
          </p>
        </article>
        <aside className="h-fit lg:sticky lg:top-32">
          <Card className="p-4 sm:p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Company &amp; legal</h2>
            <ul className="mt-3 space-y-1 text-sm">
              {POLICY_LINKS.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} aria-current={label === title ? 'page' : undefined}
                    className={`block rounded-lg px-3 py-2 transition ${label === title ? 'bg-brand-50 font-semibold text-brand-700' : 'font-medium text-ink hover:bg-mist'}`}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </>
  );
}
