import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BookOpen, Briefcase, FileText, Sparkles, Keyboard, CalendarCheck, Building2, Landmark,
  ArrowRight, Target, ListChecks, Trophy, Timer, CheckCircle2, Eye, Wallet, Unlock,
} from 'lucide-react';
import { apiGet, fallbackCatalog, pageItems } from '@/lib/api';
import {
  Card, Section, SearchForm, Badge, EmptyState, Faq, Eyebrow,
  btnPrimary, btnAccent, btnOnDark, cardHover, AdSlot,
} from '@/components/ui';

export const metadata: Metadata = {
  title: 'Test Hub — PPSC, FPSC, Police & Competitive Exam Preparation',
  description: "Pakistan's complete platform for competitive exams: job preparation by agency and department, past papers, subject-wise MCQs, Rs. 100 guess papers, mock tests and typing practice.",
  alternates: { canonical: '/' },
};
export const revalidate = 300;

const QUICK_SEARCHES = ['NCCIA Inspector', 'Punjab Police SI', 'PPSC', 'Computer Science MCQs', 'English synonyms'];

export default async function Home() {
  const [jobsData, authData, deptData, subjData, papersData] = await Promise.all([
    apiGet('/jobs?limit=6', { items: fallbackCatalog.jobs.slice(0, 6) }),
    apiGet('/testing-authorities?limit=12', { items: fallbackCatalog.authorities }),
    apiGet('/departments?limit=14', { items: fallbackCatalog.departments }),
    apiGet('/subjects?limit=9', { items: fallbackCatalog.subjects }),
    apiGet('/past-papers?limit=6', { items: [] as any[] }),
  ]);
  const jobs = pageItems(jobsData), authorities = pageItems(authData),
    departments = pageItems(deptData), subjects = pageItems(subjData), papers = pageItems(papersData);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="bg-hero-navy">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-slate-100">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-400" aria-hidden />
              For PPSC · FPSC · SPSC · Police · NCCIA · FIA · NTS aspirants
            </span>
            <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              Prepare Smarter. Practice Better. <span className="text-accent-400">Achieve More.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-8 text-slate-300">
              Pakistan&apos;s complete platform for competitive exams — syllabus-based job preparation,
              past papers, subject-wise MCQs and intelligent mock tests, organised so everything is easy to find.
            </p>
            <div className="mt-8"><SearchForm large /></div>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-slate-400">Popular:</span>
              {QUICK_SEARCHES.map(q => (
                <Link key={q} href={`/search?q=${encodeURIComponent(q)}`}
                  className="rounded-full border border-white/20 px-3 py-1 font-medium text-slate-200 transition hover:border-accent-400/60 hover:text-white">{q}</Link>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/jobs" className={btnAccent}>Start Preparing <ArrowRight size={16} /></Link>
              <Link href="/past-papers" className={btnOnDark}>Explore Past Papers</Link>
            </div>
          </div>

          {/* Guess-paper highlight card (real offer, no invented stats) */}
          <div className="animate-fade-up rounded-2xl2 border border-white/15 bg-white/[0.07] p-6 shadow-pop backdrop-blur sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Eyebrow dark>Guess Paper Generator</Eyebrow>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white">Your post&apos;s predicted paper, before the exam</h2>
              </div>
              <span className="shrink-0 rounded-2xl bg-accent-500 px-3.5 py-2 text-center leading-tight text-navy-950">
                <span className="block text-lg font-extrabold">Rs. 100</span>
                <span className="block text-[11px] font-bold uppercase tracking-wide">per post</span>
              </span>
            </div>
            <ol className="mt-6 space-y-4 text-sm leading-6 text-slate-200">
              <li className="flex gap-3"><Eye className="mt-0.5 shrink-0 text-accent-400" size={18} aria-hidden />
                <span><strong className="text-white">Preview 5 questions free</strong> — see the style and syllabus mix before you pay anything.</span></li>
              <li className="flex gap-3"><Wallet className="mt-0.5 shrink-0 text-accent-400" size={18} aria-hidden />
                <span><strong className="text-white">Pay once with JazzCash</strong> — no subscription, the paper stays unlocked on your account.</span></li>
              <li className="flex gap-3"><Unlock className="mt-0.5 shrink-0 text-accent-400" size={18} aria-hidden />
                <span><strong className="text-white">Full paper with answers</strong> — every question explained, printable as PDF.</span></li>
            </ol>
            <Link href="/guess-paper-generator" className={`${btnAccent} mt-7 w-full`}>
              <Sparkles size={16} /> Preview My Guess Paper — Free
            </Link>
            <p className="mt-3 text-center text-xs leading-5 text-slate-400">
              A syllabus &amp; past-paper-pattern prediction for practice — never a leaked or guaranteed paper.{' '}
              <Link href="/refund-policy" className="font-semibold text-slate-200 underline underline-offset-2 hover:text-white">Refund policy</Link>
            </p>
          </div>
        </div>
      </section>
      <AdSlot placement="homepage" />

      {/* ---------- By agency ---------- */}
      <Section eyebrow="Testing agencies" title="Browse by Testing Agency"
        sub="Start from the commission or testing service conducting your exam." href="/jobs">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {authorities.map((a: any) => (
            <Link key={a.slug} href={`/jobs/${a.slug}`} className="group">
              <Card className={cardHover}>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-brand transition group-hover:bg-brand group-hover:text-white">
                  <Landmark size={20} aria-hidden />
                </span>
                <h3 className="mt-3.5 text-lg font-extrabold tracking-tight text-navy">{a.shortName}</h3>
                <p className="text-sm font-medium text-slate-600">{a.name}</p>
                <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-slate-500">{a.description}</p>
                <p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand">View {a.shortName} preparation <ArrowRight size={15} className="transition group-hover:translate-x-0.5" /></p>
              </Card>
            </Link>
          ))}
        </div>
      </Section>

      {/* ---------- By department / post ---------- */}
      <section className="bg-mist">
        <Section eyebrow="Departments & posts" title="Browse by Department"
          sub="NCCIA, FIA, Police, FBR, NADRA and more — each with syllabus distribution, MCQs and mock tests." href="/jobs">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {departments.map((d: any) => (
              <Link key={d.slug} href={`/jobs/${d.slug}`}
                className="group flex items-center gap-3 rounded-xl2 border border-line bg-white px-4 py-3.5 shadow-card transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lift">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand"><Building2 size={17} aria-hidden /></span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-navy">{d.name}</span>
                  <span className="block text-xs text-slate-500">Syllabus · MCQs · Mock test</span>
                </span>
                <ArrowRight size={16} className="ml-auto shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
              </Link>
            ))}
          </div>
        </Section>
      </section>

      {/* ---------- Popular posts ---------- */}
      <Section eyebrow="Job preparation" title="Popular Government Exams"
        sub="Syllabus-based preparation for the posts students search for most." href="/jobs">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((j: any) => (
            <Link key={j.slug} href={`/jobs/${j.slug}`} className="group">
              <Card className={cardHover}>
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-brand"><Briefcase size={18} aria-hidden /></span>
                  <Badge>{String(j.authoritySlug || '').toUpperCase()}</Badge>
                </div>
                <h3 className="mt-3.5 font-bold text-navy">{j.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">{j.overview}</p>
                {(j.syllabus || []).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {j.syllabus.slice(0, 3).map((s: any) => <Badge key={s.subject} tone="grey">{s.subject} {s.percentage}%</Badge>)}
                  </div>
                )}
                <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">Prepare for this post <ArrowRight size={15} className="transition group-hover:translate-x-0.5" /></p>
              </Card>
            </Link>
          ))}
        </div>
      </Section>

      {/* ---------- Subjects ---------- */}
      <section className="bg-mist">
        <Section eyebrow="Subject-wise MCQs" title="Popular Subjects"
          sub="Learn subject by subject — no specific job required. Topic-wise MCQs with explanations." href="/subjects">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((s: any) => (
              <Link key={s.slug} href={`/subjects/${s.slug}`} className="group">
                <Card className={cardHover}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand"><BookOpen size={18} aria-hidden /></span>
                  <h3 className="mt-3.5 font-bold text-navy">{s.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">{s.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(s.topics || []).slice(0, 3).map((t: string) => <Badge key={t} tone="grey">{t}</Badge>)}
                    {(s.topics || []).length > 3 && <Badge tone="grey">+{s.topics.length - 3} topics</Badge>}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </Section>
      </section>

      {/* ---------- Rs. 100 guess paper band ---------- */}
      <section className="bg-band-navy">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <Eyebrow dark>Rs. 100 Guess Paper</Eyebrow>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white">Know the pattern before you sit the paper</h2>
            <p className="mt-3 max-w-2xl leading-7 text-slate-300">
              Pick your post and we build a predicted practice paper in exact proportion to its syllabus
              distribution, drawn from our question bank. Preview 5 questions free, then unlock the full
              paper with answers and explanations for Rs. 100 via JazzCash. Prefer your own mix? The
              custom-syllabus generator — paste a syllabus or upload its PDF — stays completely free.
            </p>
            <ul className="mt-5 grid gap-2.5 text-sm text-slate-200 sm:grid-cols-2">
              {['5-question free preview, no card needed', 'One JazzCash payment per post — no subscription',
                'Answers & explanations for every question', 'Print or save the paper as PDF',
                'Honest shortfall notice if the bank is thin', 'Refund if charged but not unlocked'].map(t => (
                <li key={t} className="flex gap-2"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-accent-400" aria-hidden />{t}</li>
              ))}
            </ul>
            <p className="mt-5 text-xs leading-5 text-slate-400">
              A guess paper is a prediction based on syllabus weightage and past-paper pattern. It is not a
              leaked paper and no question is guaranteed to appear in your exam.
            </p>
          </div>
          <div className="rounded-2xl2 bg-white p-6 shadow-pop sm:p-7">
            <p className="text-sm font-semibold text-slate-500">Full job guess paper</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="text-5xl font-extrabold tracking-tight text-navy">Rs. 100</span>
              <span className="text-sm font-medium text-slate-500">/ post, once</span>
            </p>
            <ul className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm text-slate-600">
              <li className="flex justify-between"><span>5-question preview</span><strong className="text-green-700">Free</strong></li>
              <li className="flex justify-between"><span>Custom syllabus paper</span><strong className="text-green-700">Free</strong></li>
              <li className="flex justify-between"><span>Payment method</span><strong className="text-navy">JazzCash</strong></li>
              <li className="flex justify-between"><span>Access</span><strong className="text-navy">Your account, unlocked</strong></li>
            </ul>
            <Link href="/guess-paper-generator" className={`${btnPrimary} mt-6 w-full`}><Sparkles size={16} /> Generate My Guess Paper</Link>
            <Link href="/refund-policy" className="mt-3 block text-center text-sm font-semibold text-brand hover:underline">Read the refund policy</Link>
          </div>
        </div>
      </section>

      {/* ---------- Tools trio ---------- */}
      <Section eyebrow="Daily practice" title="Mock Tests, Daily Quiz & Typing">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: Timer, title: 'Online Mock Test', body: 'A full computer-based test: countdown timer, question palette, mark-for-review, negative marking and server-scored results with explanations.', href: '/exam', cta: 'Start a Mock Test' },
            { icon: CalendarCheck, title: 'Daily Quiz', body: 'Ten mixed MCQs that rotate every day. Ten minutes, instant explanations — a small daily habit that compounds.', href: '/daily-quiz', cta: "Take Today's Quiz" },
            { icon: Keyboard, title: 'Typing Practice', body: 'English and Urdu typing tests with live WPM and accuracy — essential for clerk, data-entry and computer-operator posts.', href: '/typing-test', cta: 'Start Typing' },
          ].map(t => (
            <Card key={t.title} className="flex h-full flex-col">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-brand"><t.icon size={20} aria-hidden /></span>
              <h3 className="mt-3.5 text-lg font-bold text-navy">{t.title}</h3>
              <p className="mt-1.5 flex-1 text-sm leading-6 text-slate-500">{t.body}</p>
              <Link href={t.href} className={`${btnPrimary} mt-5 self-start`}>{t.cta}</Link>
            </Card>
          ))}
        </div>
      </Section>

      {/* ---------- Past papers ---------- */}
      <section className="bg-mist">
        <Section eyebrow="Past papers library" title="Latest Past Papers"
          sub="Genuine, source-referenced papers uploaded by our editors — never fabricated." href="/past-papers">
          {papers.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {papers.map((p: any) => (
                <Link key={p.id} href={`/past-papers/${p.slug || p.id}`} className="group">
                  <Card className={cardHover}>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand"><FileText size={18} aria-hidden /></span>
                    <h3 className="mt-3.5 font-bold text-navy">{p.title}</h3>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {p.year && <Badge tone="grey">{p.year}</Badge>}
                      {p.solved && <Badge tone="green">Solved</Badge>}
                      {p.verified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Verification pending</Badge>}
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon={<FileText size={22} />} title="Past papers are being added"
              body="We only publish genuine papers with a source reference — never fabricated ones. Browse job preparation and subject MCQs meanwhile."
              href="/jobs" cta="Browse Job Preparation" />
          )}
        </Section>
      </section>

      {/* ---------- How it works ---------- */}
      <Section eyebrow="Getting started" title="How It Works">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [Target, '1. Pick your target', 'Choose a job, testing agency, department or a single subject. See the syllabus distribution before you start.'],
            [ListChecks, '2. Practice with feedback', 'Topic-wise MCQs, timed mock tests, daily quizzes and guess papers — every answer explained.'],
            [Trophy, '3. Track and improve', 'Your dashboard highlights weak subjects and recommends what to practise next.'],
          ].map(([Icon, t, b]: any) => (
            <Card key={t} className="h-full">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-accent-400"><Icon size={20} aria-hidden /></span>
              <h3 className="mt-3.5 font-bold text-navy">{t}</h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">{b}</p>
            </Card>
          ))}
        </div>
      </Section>

      {/* ---------- FAQ + CTA ---------- */}
      <section className="bg-mist">
        <Section eyebrow="Questions" title="Frequently Asked Questions">
          <div className="mx-auto max-w-3xl">
            <Faq items={[
              { q: 'Is Test Hub free?', a: 'Subject MCQs, job preparation pages, typing tests, daily quizzes and mock tests are free. A full job guess paper costs Rs. 100 per post, paid once with JazzCash after a free 5-question preview; the custom-syllabus generator stays free.' },
              { q: 'Are guess papers the actual exam questions?', a: 'No. A guess paper is a predicted practice paper generated from the syllabus distribution, past-paper pattern and our question bank. Nobody can know future exam questions, and we never claim otherwise.' },
              { q: 'How do I pay, and what if something goes wrong?', a: 'Payment is through JazzCash hosted checkout. If you are charged but the paper does not unlock, or you are charged twice for the same paper, we refund the full Rs. 100 — see the refund policy page for details.' },
              { q: 'Where do past papers come from?', a: 'Past papers are uploaded by administrators with a source reference and verification status. We do not publish fabricated historical papers.' },
              { q: 'Do I need an account?', a: 'You can browse and practise without an account. Register to save bookmarks, unlocked guess papers, typing history and test progress.' },
            ]} />
          </div>
        </Section>
      </section>
      <section className="bg-hero-navy">
        <div className="mx-auto w-full max-w-7xl px-4 py-14 text-center sm:px-6">
          <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-white">Your next exam is coming. Start preparing today — free.</h2>
          <p className="mx-auto mt-3 max-w-xl leading-7 text-slate-300">Pick your agency or department, check the syllabus distribution, and take your first practice test in minutes.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/jobs" className={btnAccent}>Browse Job Preparation <ArrowRight size={16} /></Link>
            <Link href="/register" className={btnOnDark}>Create Free Account</Link>
          </div>
        </div>
      </section>
    </>
  );
}
