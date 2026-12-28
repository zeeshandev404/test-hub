'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { GraduationCap, Menu, X, Search, Sparkles, ChevronRight, ShieldCheck } from 'lucide-react';
import { currentUser, clearAuth } from '@/lib/api';

export const NAV = [
  ['Home', '/'], ['Job Preparation', '/jobs'], ['Past Papers', '/past-papers'], ['Subjects', '/subjects'],
  ['Guess Paper Generator', '/guess-paper-generator'], ['Typing Test', '/typing-test'], ['My Account', '/account'],
] as const;

/** Quick category shortcuts shown under the header (desktop) and in the mobile drawer.
 *  Slugs match the seeded catalogue / API routes under /jobs/[slug]. */
const AGENCIES = [['PPSC', '/jobs/ppsc'], ['FPSC', '/jobs/fpsc'], ['SPSC', '/jobs/spsc'], ['NTS', '/jobs/nts'], ['OTS', '/jobs/ots'], ['PTS', '/jobs/pts'], ['ETEA', '/jobs/etea']] as const;
const DEPARTMENTS = [['NCCIA', '/jobs/nccia'], ['FIA', '/jobs/fia'], ['Punjab Police', '/jobs/punjab-police'], ['FBR', '/jobs/fbr'], ['NADRA', '/jobs/nadra'], ['ASF', '/jobs/asf'], ['Rescue 1122', '/jobs/rescue-1122']] as const;
const TOOLS = [['Daily Quiz', '/daily-quiz'], ['Mock Test', '/exam'], ['Current Affairs', '/current-affairs'], ['AI Assistant', '/ai-assistant']] as const;

function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Test Hub home">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-navy to-brand text-white shadow-card">
        <GraduationCap size={22} aria-hidden />
      </span>
      <span className="leading-tight">
        <span className={`block text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-navy'}`}>Test Hub</span>
        <span className={`block text-[11px] font-bold uppercase tracking-[0.14em] ${dark ? 'text-accent-400' : 'text-brand'}`}>Exam Preparation</span>
      </span>
    </Link>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const pathname = usePathname(); const router = useRouter();
  useEffect(() => { setUser(currentUser()); setOpen(false); }, [pathname]);
  const isActive = (href: string) => href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <header className="sticky top-0 z-40 shadow-card">
      {/* Announcement strip */}
      <div className="bg-navy-950 text-slate-200">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-center gap-2 px-4 py-1.5 text-center text-xs font-medium sm:px-6">
          <Sparkles size={13} className="shrink-0 text-accent-400" aria-hidden />
          <span>Job guess paper: <strong className="text-white">5 questions free</strong>, full paper <strong className="text-accent-400">Rs. 100</strong> with JazzCash.</span>
          <Link href="/guess-paper-generator" className="hidden shrink-0 font-semibold text-white underline decoration-accent-400 underline-offset-2 hover:text-accent-400 sm:inline">Try it</Link>
        </div>
      </div>
      <div className="border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Logo />
          <nav className="ml-3 hidden items-center gap-0.5 xl:flex" aria-label="Primary">
            {NAV.map(([label, href]) => (
              <Link key={href} href={href} aria-current={isActive(href) ? 'page' : undefined}
                className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition ${isActive(href) ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600 hover:bg-mist hover:text-navy'}`}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <Link href="/search" className="rounded-lg p-2 text-slate-500 transition hover:bg-mist hover:text-navy" aria-label="Search"><Search size={20} /></Link>
            {user ? (
              <>
                {(user.role === 'admin' || user.role === 'moderator') && (
                  <Link href="/admin" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-navy hover:bg-mist sm:inline-flex">
                    <ShieldCheck size={16} aria-hidden /> Admin
                  </Link>
                )}
                <span className="hidden max-w-[10rem] truncate text-sm font-medium text-slate-500 md:block">{user.name}</span>
                <button onClick={() => { clearAuth(); setUser(null); router.push('/'); }}
                  className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink transition hover:border-brand/40 hover:bg-mist">Log out</button>
              </>
            ) : (
              <>
                <Link href="/login" className="rounded-xl px-3 py-2 text-sm font-semibold text-navy transition hover:bg-mist">Login</Link>
                <Link href="/register" className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white shadow-card transition hover:bg-brand-600">Register</Link>
              </>
            )}
            <button className="rounded-lg p-2 text-slate-600 transition hover:bg-mist xl:hidden" onClick={() => setOpen(!open)}
              aria-label="Toggle menu" aria-expanded={open}>{open ? <X size={22} /> : <Menu size={22} />}</button>
          </div>
        </div>
        {/* Category shortcut bar (desktop) */}
        <nav className="hidden border-t border-line/70 bg-mist/70 lg:block" aria-label="Categories">
          <div className="mx-auto flex w-full max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 text-[13px] sm:px-6">
            <span className="shrink-0 pr-1 font-bold uppercase tracking-wide text-slate-400">Agencies</span>
            {AGENCIES.map(([label, href]) => (
              <Link key={href} href={href} className="shrink-0 rounded-full px-2.5 py-1 font-semibold text-navy transition hover:bg-white hover:text-brand">{label}</Link>
            ))}
            <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-line" />
            <span className="shrink-0 pr-1 font-bold uppercase tracking-wide text-slate-400">Departments</span>
            {DEPARTMENTS.map(([label, href]) => (
              <Link key={href} href={href} className="shrink-0 rounded-full px-2.5 py-1 font-medium text-slate-600 transition hover:bg-white hover:text-brand">{label}</Link>
            ))}
          </div>
        </nav>
      </div>
      {/* Mobile drawer */}
      {open && (
        <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto border-b border-line bg-white shadow-lift xl:hidden">
          <nav className="px-4 py-3" aria-label="Mobile">
            {NAV.map(([label, href]) => (
              <Link key={href} href={href} aria-current={isActive(href) ? 'page' : undefined}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm ${isActive(href) ? 'bg-brand-50 font-semibold text-brand-700' : 'font-medium text-ink hover:bg-mist'}`}>
                {label}<ChevronRight size={16} className="text-slate-300" aria-hidden />
              </Link>
            ))}
          </nav>
          <div className="border-t border-line px-4 py-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Testing agencies</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {AGENCIES.map(([label, href]) => <Link key={href} href={href} className="rounded-full border border-line px-3.5 py-1.5 text-sm font-semibold text-navy">{label}</Link>)}
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">Departments</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {DEPARTMENTS.map(([label, href]) => <Link key={href} href={href} className="rounded-full border border-line px-3.5 py-1.5 text-sm font-medium text-ink">{label}</Link>)}
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">Tools</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TOOLS.map(([label, href]) => <Link key={href} href={href} className="rounded-full border border-line px-3.5 py-1.5 text-sm font-medium text-ink">{label}</Link>)}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  const cols: [string, [string, string][]][] = [
    ['Prepare', [['Job Preparation', '/jobs'], ['Past Papers', '/past-papers'], ['Subjects', '/subjects'], ['Current Affairs', '/current-affairs'], ['PPSC Jobs', '/jobs/ppsc'], ['FPSC Jobs', '/jobs/fpsc'], ['NCCIA Inspector', '/jobs/nccia-inspector'], ['Punjab Police SI', '/jobs/punjab-police-sub-inspector']]],
    ['Tools', [['Guess Paper Generator', '/guess-paper-generator'], ['Typing Test', '/typing-test'], ['Daily Quiz', '/daily-quiz'], ['Mock Test', '/exam'], ['AI Assistant', '/ai-assistant'], ['Search', '/search'], ['Computer Science MCQs', '/mcqs/computer-science'], ['English MCQs', '/mcqs/english']]],
    ['Company', [['About Us', '/about'], ['Contact Us', '/contact'], ['My Account', '/account'], ['Login', '/login'], ['Register', '/register']]],
    ['Legal', [['Privacy Policy', '/privacy'], ['Terms and Conditions', '/terms'], ['Refund Policy', '/refund-policy'], ['Editorial Policy', '/editorial-policy'], ['Copyright Policy', '/copyright'], ['Content Sources', '/content-sources']]],
  ];
  return (
    <footer className="mt-20 bg-band-navy text-slate-300">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <Logo dark />
          <p className="mt-4 max-w-sm text-sm leading-6">
            Pakistan&apos;s platform for competitive exams — syllabus-based job preparation, subject-wise MCQs,
            source-referenced past papers, mock tests and typing practice.
          </p>
          <p className="mt-3 max-w-sm text-xs leading-5 text-slate-400">
            Guess papers are syllabus and past-paper-pattern predictions for practice — never leaked or guaranteed.
            Always verify eligibility, syllabus and dates from the official advertisement of the relevant authority.
          </p>
        </div>
        {cols.map(([title, links]) => (
          <nav key={title} aria-label={`Footer — ${title}`}>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">{title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {links.map(([l, h]) => <li key={h}><Link href={h} className="transition hover:text-white">{l}</Link></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-400 sm:px-6">
          <span>© {new Date().getFullYear()} Test Hub. Educational content for preparation purposes.</span>
          <span>Not affiliated with PPSC, FPSC or any government department.</span>
        </div>
      </div>
    </footer>
  );
}
