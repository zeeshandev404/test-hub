'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import {
  Sparkles, Upload, Plus, Trash2, Printer, Download, Eye, Wallet, Unlock,
  Briefcase, SlidersHorizontal, CheckCircle2, GraduationCap, EyeOff, BookOpen,
  CalendarCheck, Keyboard, FileText,
} from 'lucide-react';
import {
  Card, Badge, Alert, EmptyState, ErrorState, LoadingState, ProgressBar, StatCard,
  btnPrimary, btnAccent, btnGhost, input, label, hint, fieldError,
} from './ui';
import { ExamEngine } from './practice';
import { apiClient, saveAuth, currentUser, API_URL, token } from '@/lib/api';
import { validateDistribution } from '@testhub/shared';

/* ============================ Guess paper generator ============================ */

export function GuessGenerator({ jobs, subjects }: { jobs: any[]; subjects: any[] }) {
  const [mode, setMode] = useState<'job' | 'custom'>('job');
  const [jobSlug, setJobSlug] = useState(jobs.find(j => j.slug === 'nccia-inspector')?.slug || jobs[0]?.slug || '');
  const [rows, setRows] = useState<{ subject: string; percentage: number }[]>([
    { subject: 'English', percentage: 25 }, { subject: 'Computer Science', percentage: 30 },
    { subject: 'General Knowledge', percentage: 20 }, { subject: 'Analytical Reasoning', percentage: 15 }, { subject: 'Mathematics', percentage: 10 },
  ]);
  const [config, setConfig] = useState({ totalQuestions: 50, durationMinutes: 60, difficulty: 'mixed', negativeMarking: 0, save: false });
  const [syllabusText, setSyllabusText] = useState('');
  const [analysis, setAnalysis] = useState<any>(null);
  const [paper, setPaper] = useState<any>(null);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [payBusy, setPayBusy] = useState(false); const [notice, setNotice] = useState('');
  const [needsLogin, setNeedsLogin] = useState(false);
  const total = rows.reduce((s, r) => s + Number(r.percentage || 0), 0);
  const check = useMemo(() => validateDistribution(rows), [rows]);
  const job = jobs.find(j => j.slug === jobSlug);

  async function analyze(file?: File) {
    setBusy(true); setError('');
    try {
      let data: any;
      if (file) {
        const form = new FormData(); form.append('file', file);
        const r = await fetch(`${API_URL}/api/syllabus/analyze`, { method: 'POST', headers: token() ? { Authorization: `Bearer ${token()}` } : {}, body: form });
        const json = await r.json(); if (!r.ok) throw new Error(json?.error?.message || 'Analysis failed.');
        data = json.data;
      } else data = await apiClient('/syllabus/analyze', { method: 'POST', body: JSON.stringify({ text: syllabusText }) });
      setAnalysis(data);
      if (data.subjects?.length) setRows(data.subjects.map((s: any) => ({ subject: s.subject, percentage: s.percentage })));
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  }
  async function generate() {
    setBusy(true); setError(''); setStarted(false);
    try {
      const data = await apiClient('/guess-papers/generate', { method: 'POST', body: JSON.stringify({ mode, jobSlug: mode === 'job' ? jobSlug : undefined, distribution: mode === 'custom' ? rows : undefined, ...config }) });
      setPaper(data);
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  }
  function downloadPdf() { window.print(); } // print stylesheet produces a clean PDF via the browser
  async function buy() {
    setError(''); setNotice(''); setNeedsLogin(false);
    if (!token()) { setNeedsLogin(true); setError('Log in first, then pay Rs. 100 with JazzCash to unlock this guess paper.'); return; }
    setPayBusy(true);
    try {
      const data = await apiClient('/orders', { method: 'POST', body: JSON.stringify({ jobSlug, totalQuestions: config.totalQuestions, durationMinutes: config.durationMinutes, difficulty: config.difficulty }) });
      if (data.alreadyEntitled) { setNotice('You already own this guess paper — unlocking it now.'); await generate(); return; }
      if (data.jazzcash) {
        // Hand the browser to JazzCash's hosted checkout with the server-signed form fields.
        const form = document.createElement('form');
        form.method = 'POST'; form.action = data.jazzcash.actionUrl;
        for (const [name, value] of Object.entries(data.jazzcash.fields)) {
          const inputEl = document.createElement('input');
          inputEl.type = 'hidden'; inputEl.name = name; inputEl.value = String(value);
          form.appendChild(inputEl);
        }
        document.body.appendChild(form); form.submit(); return;
      }
      if (data.testMode) {
        await apiClient('/payments/test/complete', { method: 'POST', body: JSON.stringify({ orderId: data.order.id }) });
        setNotice('Test-mode payment completed (no real money moved). Full paper unlocked.');
        await generate(); return;
      }
      throw new Error('Payments are not available right now.');
    } catch (e: any) { setError(e.message); } finally { setPayBusy(false); }
  }

  const steps = [
    { icon: Eye, title: '1. Free preview', body: 'See 5 questions and the syllabus mix first.' },
    { icon: Wallet, title: '2. Pay Rs. 100', body: 'One JazzCash payment per post. No subscription.' },
    { icon: Unlock, title: '3. Unlock & practise', body: 'Full paper with answers and explanations.' },
  ];

  return (
    <div className="space-y-6">
      {/* How payment works */}
      <div className="grid gap-3 sm:grid-cols-3">
        {steps.map(s => (
          <div key={s.title} className="flex gap-3 rounded-xl2 border border-line bg-white p-4 shadow-card">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-700"><s.icon size={18} aria-hidden /></span>
            <span><span className="block text-sm font-bold text-navy">{s.title}</span>
              <span className="mt-0.5 block text-sm leading-5 text-slate-500">{s.body}</span></span>
          </div>
        ))}
      </div>

      {/* Mode switch */}
      <div className="grid gap-3 sm:grid-cols-2" role="tablist" aria-label="Generator mode">
        {([
          ['job', Briefcase, 'Job-Based Guess Paper', 'Pick agency, department and post. We use its syllabus distribution. Rs. 100 after a free preview.'],
          ['custom', SlidersHorizontal, 'Custom Syllabus', 'Build your own distribution, paste a syllabus, or upload a syllabus PDF. Completely free.'],
        ] as const).map(([m, Icon, t, b]) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
            className={`rounded-xl2 border p-5 text-left shadow-card transition ${mode === m ? 'border-brand bg-brand-50 ring-1 ring-brand/30' : 'border-line bg-white hover:border-brand/40'}`}>
            <span className="flex items-center gap-2 font-bold text-navy"><Icon size={18} className="text-brand" aria-hidden />{t}
              {m === 'job' ? <Badge tone="amber">Rs. 100</Badge> : <Badge tone="green">Free</Badge>}</span>
            <span className="mt-1.5 block text-sm leading-6 text-slate-500">{b}</span>
          </button>
        ))}
      </div>

      <Card>
        {mode === 'job' ? (
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={label} htmlFor="guess-job">Job / post</label>
              <select id="guess-job" className={input} value={jobSlug} onChange={e => setJobSlug(e.target.value)}>
                {jobs.map(j => <option key={j.slug} value={j.slug}>{j.title} — {String(j.departmentSlug).replace(/-/g, ' ')} ({String(j.authoritySlug).toUpperCase()})</option>)}
              </select>
              <p className={hint}>The paper is generated in proportion to this post&apos;s syllabus distribution.</p>
            </div>
            <div>
              <span className={label}>Syllabus distribution</span>
              <div className="flex flex-wrap gap-1.5">
                {(job?.syllabus || []).map((s: any) => <Badge key={s.subject}>{s.subject} {s.percentage}%</Badge>)}
                {!(job?.syllabus || []).length && <span className="text-sm text-slate-500">Distribution will be confirmed by the generator.</span>}
              </div>
              <p className={hint}>Confirm the official syllabus from the latest advertisement.</p>
            </div>
            <Alert tone="info" className="md:col-span-2">
              <strong>Rs. 100 per post</strong> — see a free 5-question preview first. Pay once with JazzCash to unlock the
              full guess paper with answers and explanations. It is a syllabus and past-paper-pattern prediction for
              practice, never a leaked or guaranteed paper. <Link href="/refund-policy" className="font-semibold text-brand hover:underline">Refund policy</Link>
            </Alert>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <span className={label}>Subjects and percentage distribution (must total 100%)</span>
              <div className="space-y-2">
                {rows.map((row, i) => (
                  <div key={i} className="flex gap-2">
                    <select className={input} value={row.subject} aria-label={`Subject ${i + 1}`}
                      onChange={e => setRows(rows.map((r, x) => x === i ? { ...r, subject: e.target.value } : r))}>
                      {subjects.map(s => <option key={s.slug} value={s.name}>{s.name}</option>)}
                    </select>
                    <div className="relative w-28 shrink-0">
                      <input type="number" min={0} max={100} className={`${input} pr-7`} value={row.percentage}
                        aria-label={`Percentage for ${row.subject}`}
                        onChange={e => setRows(rows.map((r, x) => x === i ? { ...r, percentage: Number(e.target.value) } : r))} />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">%</span>
                    </div>
                    <button onClick={() => setRows(rows.filter((_, x) => x !== i))}
                      className="shrink-0 rounded-xl border border-line px-3 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove ${row.subject}`}><Trash2 size={16} /></button>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button onClick={() => setRows([...rows, { subject: subjects[0]?.name || 'English', percentage: 0 }])} className={btnGhost}><Plus size={16} /> Add subject</button>
                <span className={`text-sm font-semibold ${total === 100 ? 'text-green-700' : 'text-amber-700'}`}>Total: {total}%</span>
                {!check.valid && check.suggestion && <button onClick={() => setRows(check.suggestion!)} className="text-sm font-semibold text-brand hover:underline">Auto-correct to 100%</button>}
              </div>
              <div className="mt-3 max-w-md"><ProgressBar value={total} tone={total === 100 ? 'green' : 'amber'} label="Distribution total" /></div>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={label} htmlFor="syllabus-text">Paste syllabus text</label>
                <textarea id="syllabus-text" className={input} rows={5} value={syllabusText} onChange={e => setSyllabusText(e.target.value)}
                  placeholder="e.g. English 25% (Grammar, Vocabulary), Computer Science 35% (DBMS, OOP)…" />
                <button onClick={() => analyze()} disabled={busy || syllabusText.trim().length < 20} className={`${btnGhost} mt-2`}>
                  <Sparkles size={16} /> {busy ? 'Analysing…' : 'Analyse syllabus'}
                </button>
                {syllabusText.trim().length > 0 && syllabusText.trim().length < 20 && <p className={hint}>Add a little more syllabus text (at least 20 characters) to analyse.</p>}
              </div>
              <div>
                <span className={label}>Or upload syllabus PDF</span>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl2 border border-dashed border-line bg-mist px-4 py-8 text-center text-sm text-slate-500 transition hover:border-brand/50 hover:bg-brand-50">
                  <Upload className="mb-2 text-brand" aria-hidden /> Choose a PDF syllabus (max 10 MB)
                  <input type="file" accept="application/pdf" className="sr-only" onChange={e => e.target.files?.[0] && analyze(e.target.files[0])} />
                </label>
                {analysis && <Alert tone="success" className="mt-3">Extracted via <strong>{analysis.method}</strong>. {analysis.message} Review the subjects above before generating.</Alert>}
              </div>
            </div>
          </div>
        )}

        {/* Paper settings */}
        <fieldset className="mt-7 border-t border-line pt-6">
          <legend className="text-sm font-bold text-navy">Paper settings</legend>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div><label className={label} htmlFor="cfg-total">Total MCQs</label>
              <select id="cfg-total" className={input} value={config.totalQuestions} onChange={e => setConfig({ ...config, totalQuestions: Number(e.target.value) })}>{[25, 50, 100, 150, 200].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
            <div><label className={label} htmlFor="cfg-duration">Duration</label>
              <select id="cfg-duration" className={input} value={config.durationMinutes} onChange={e => setConfig({ ...config, durationMinutes: Number(e.target.value) })}>{[15, 30, 45, 60, 90, 120].map(n => <option key={n} value={n}>{n} minutes</option>)}</select></div>
            <div><label className={label} htmlFor="cfg-difficulty">Difficulty</label>
              <select id="cfg-difficulty" className={input} value={config.difficulty} onChange={e => setConfig({ ...config, difficulty: e.target.value })}>{['easy', 'medium', 'hard', 'mixed'].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
            <div><label className={label} htmlFor="cfg-negative">Negative marking</label>
              <select id="cfg-negative" className={input} value={config.negativeMarking} onChange={e => setConfig({ ...config, negativeMarking: Number(e.target.value) })}><option value={0}>None</option><option value={0.25}>0.25</option><option value={0.5}>0.5</option></select></div>
            <label className="flex items-end gap-2 pb-2.5 text-sm font-medium text-ink">
              <input type="checkbox" checked={config.save} onChange={e => setConfig({ ...config, save: e.target.checked })} className="h-4 w-4 rounded accent-brand" /> Save paper (login)
            </label>
          </div>
        </fieldset>

        {error && (
          <Alert tone="error" className="mt-5">{error}
            {needsLogin && <> <Link href="/login" className="font-semibold underline">Log in</Link> or <Link href="/register" className="font-semibold underline">create a free account</Link>.</>}
          </Alert>
        )}
        {notice && <Alert tone="success" className="mt-5">{notice}</Alert>}
        <button onClick={generate} disabled={busy || (mode === 'custom' && total !== 100)} className={`${btnPrimary} mt-6`}>
          <Sparkles size={16} /> {busy ? 'Generating…' : mode === 'job' ? 'Preview Guess Paper (5 free questions)' : 'Generate Guess Paper'}
        </button>
        {mode === 'custom' && total !== 100 && <p className="mt-2 text-sm font-medium text-amber-700">Distribution must total exactly 100% before generating (currently {total}%).</p>}
      </Card>

      {/* Generated / preview paper */}
      {paper && !started && (
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold tracking-tight text-navy">{paper.title}</h2>
            <Badge>{paper.generatedQuestions} of {paper.totalQuestions} MCQs</Badge>
            <Badge tone="grey">{paper.durationMinutes} minutes</Badge>
            <Badge tone="grey">{paper.difficulty}</Badge>
            {paper.locked ? <Badge tone="amber">Preview — locked</Badge> : <Badge tone="green">Unlocked</Badge>}
          </div>
          {paper.locked && <Alert tone="warning" className="mt-4">{paper.message}</Alert>}
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {paper.allocation.map((a: any) => (
              <div key={a.subject} className="rounded-xl bg-mist px-4 py-3">
                <div className="flex justify-between text-sm"><span className="font-semibold text-ink">{a.subject}</span><span className="text-slate-500">{a.percentage}% · {a.count} questions</span></div>
                <div className="mt-2"><ProgressBar value={a.percentage} label={`${a.subject} share`} /></div>
              </div>
            ))}
          </div>
          {paper.shortfalls?.length > 0 && (
            <Alert tone="warning" className="mt-4">
              The published question bank does not yet contain enough questions for: {paper.shortfalls.map((s: any) => `${s.subject} (missing ${s.missing})`).join(', ')}.
              The paper contains every available matching question without duplicates. Import more MCQs in the admin panel to fill these gaps.
            </Alert>
          )}
          <p className="mt-4 text-sm leading-6 text-slate-500">{paper.disclaimer}</p>
          <div className="mt-5 flex flex-wrap gap-2 no-print">
            {paper.locked
              ? <button onClick={buy} disabled={payBusy} className={btnAccent}><Wallet size={16} /> {payBusy ? 'Please wait…' : `Unlock Full Paper — Rs. ${paper.priceRupees || 100} with JazzCash`}</button>
              : <button onClick={() => setStarted(true)} className={btnPrimary}>Start Test</button>}
            <button onClick={downloadPdf} className={btnGhost}><Printer size={16} /> Print / Save PDF</button>
            <button onClick={generate} className={btnGhost}>Generate Another Version</button>
          </div>
          {paper.locked && (
            <p className="mt-3 text-xs leading-5 text-slate-500 no-print">
              You will be redirected to JazzCash to pay. If you are charged but the paper does not unlock, you get a full
              refund — <Link href="/refund-policy" className="font-semibold text-brand hover:underline">refund policy</Link>.
            </p>
          )}
          <div className="mt-6 space-y-4">
            {paper.questions.map((q: any, i: number) => (
              <div key={q.id} className="border-b border-line pb-4 last:border-0">
                <p className="font-medium leading-6 text-navy">{i + 1}. {q.question} <span className="text-xs font-normal text-slate-400">({q.subject} · {q.topic})</span></p>
                <ol className="mt-2 grid gap-1.5 text-sm text-slate-600 sm:grid-cols-2">
                  {q.options.map((o: string, oi: number) => (
                    <li key={oi} className={!paper.locked && oi === q.correctIndex ? 'font-semibold text-green-700' : ''}>
                      {'ABCD'[oi]}. {o}{!paper.locked && oi === q.correctIndex ? ' ✓' : ''}
                    </li>
                  ))}
                </ol>
                {!paper.locked && q.explanation && <p className="mt-2 rounded-lg bg-mist px-3.5 py-2.5 text-sm leading-6 text-slate-600"><strong className="text-navy">Explanation:</strong> {q.explanation}</p>}
              </div>
            ))}
          </div>
        </Card>
      )}
      {paper && started && <ExamEngine initial={{ title: paper.title, totalQuestions: paper.generatedQuestions, durationMinutes: paper.durationMinutes }} />}
    </div>
  );
}

/* ============================ Auth forms ============================ */

export function AuthForm({ mode }: { mode: 'login' | 'register' | 'forgot' | 'reset' | 'verify' }) {
  const router = useRouter(); const params = useSearchParams();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<any>();
  const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  useEffect(() => {
    if (mode === 'verify') {
      const t = params.get('token');
      if (t) apiClient('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token: t }) })
        .then(() => setMessage('Email verified. You can now log in.')).catch((e: any) => setError(e.message));
      else setError('This verification link is missing its token. Please use the link from your email, or log in and request a new one.');
    }
    if (mode === 'reset' && !params.get('token')) {
      setError('This reset link is missing its token. Please use the link from your email, or request a new reset link.');
    }
  }, [mode, params]);
  async function onSubmit(values: any) {
    setError(''); setMessage('');
    try {
      if (mode === 'login') { saveAuth(await apiClient('/auth/login', { method: 'POST', body: JSON.stringify(values) })); router.push('/account'); }
      else if (mode === 'register') { saveAuth(await apiClient('/auth/register', { method: 'POST', body: JSON.stringify(values) })); router.push('/account'); }
      else if (mode === 'forgot') setMessage((await apiClient('/auth/forgot-password', { method: 'POST', body: JSON.stringify(values) })).message);
      else if (mode === 'reset') { await apiClient('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token: params.get('token'), password: values.password }) }); setMessage('Password reset. Please log in.'); }
    } catch (e: any) { setError(e.message); }
  }
  const titles = { login: 'Welcome back', register: 'Create your account', forgot: 'Forgot password', reset: 'Reset password', verify: 'Verify email' };
  const subs = {
    login: 'Log in to continue your preparation where you left off.',
    register: 'Free forever. Save progress, bookmarks, papers and typing history.',
    forgot: 'Enter your account email and we will send you a reset link.',
    reset: 'Choose a new password for your account.',
    verify: 'Confirming your email address…',
  };
  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl2 border border-line bg-white shadow-lift lg:grid-cols-[0.9fr_1.1fr]">
      {/* Benefits panel */}
      <div className="hidden bg-band-navy p-8 text-slate-200 lg:block">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-accent-400"><GraduationCap size={22} aria-hidden /></span>
        <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-white">Your preparation, saved across devices</h2>
        <ul className="mt-6 space-y-3.5 text-sm leading-6">
          {['Track mock-test scores and weak subjects', 'Bookmarks and saved guess papers in one place',
            'Unlocked Rs. 100 papers stay on your account', 'Typing history and personal bests'].map(t => (
            <li key={t} className="flex gap-2.5"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-accent-400" aria-hidden />{t}</li>
          ))}
        </ul>
        <p className="mt-8 text-xs leading-5 text-slate-400">Browsing and practising MCQs is always free — an account only saves your progress.</p>
      </div>
      <div className="p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">{titles[mode]}</h1>
        <p className="mt-1.5 text-sm leading-6 text-slate-500">{subs[mode]}</p>
        {error && <Alert tone="error" className="mt-4">{error}</Alert>}
        {message && <Alert tone="success" className="mt-4">{message}</Alert>}
        {mode !== 'verify' && (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            {mode === 'register' && (
              <div>
                <label className={label} htmlFor="auth-name">Full name</label>
                <input id="auth-name" autoComplete="name" className={input} placeholder="e.g. Ahmed Khan"
                  aria-invalid={Boolean(errors.name)} {...register('name', { required: 'Please enter your full name' })} />
                {errors.name && <p className={fieldError}>{String(errors.name.message)}</p>}
              </div>
            )}
            {mode !== 'reset' && (
              <div>
                <label className={label} htmlFor="auth-email">Email</label>
                <input id="auth-email" type="email" autoComplete="email" className={input} placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email', { required: 'Please enter your email address', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' } })} />
                {errors.email && <p className={fieldError}>{String(errors.email.message)}</p>}
              </div>
            )}
            {(mode === 'login' || mode === 'register' || mode === 'reset') && (
              <div>
                <label className={label} htmlFor="auth-password">{mode === 'reset' ? 'New password' : 'Password'}</label>
                <div className="relative">
                  <input id="auth-password" type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className={`${input} pr-11`} placeholder="••••••••" aria-invalid={Boolean(errors.password)}
                    {...register('password', { required: 'Please enter your password', minLength: { value: 8, message: 'Password must be at least 8 characters' } })} />
                  <button type="button" onClick={() => setShowPassword(s => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-mist hover:text-navy"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {errors.password
                  ? <p className={fieldError}>{String(errors.password.message)}</p>
                  : mode !== 'login' && <p className={hint}>At least 8 characters.</p>}
              </div>
            )}
            <button disabled={isSubmitting} className={`${btnPrimary} w-full py-3`}>
              {isSubmitting ? 'Please wait…' : mode === 'login' ? 'Login' : mode === 'register' ? 'Create Free Account' : mode === 'forgot' ? 'Send Reset Link' : 'Reset Password'}
            </button>
          </form>
        )}
        <div className="mt-6 space-y-1.5 border-t border-line pt-5 text-center text-sm text-slate-500">
          {mode === 'login' && <><p>No account? <Link href="/register" className="font-semibold text-brand hover:underline">Register free</Link></p>
            <p><Link href="/forgot-password" className="text-brand hover:underline">Forgot password?</Link></p></>}
          {mode === 'register' && <p>Already registered? <Link href="/login" className="font-semibold text-brand hover:underline">Login</Link></p>}
          {(mode === 'forgot' || mode === 'reset' || mode === 'verify') && <p><Link href="/login" className="font-semibold text-brand hover:underline">Back to login</Link></p>}
          {mode === 'reset' && <p>Link expired? <Link href="/forgot-password" className="font-semibold text-brand hover:underline">Request a new one</Link></p>}
        </div>
      </div>
    </div>
  );
}

/* ============================ Student dashboard ============================ */

export function Dashboard() {
  const [data, setData] = useState<any>(null); const [error, setError] = useState('');
  const [user, setUser] = useState<any>(undefined); // undefined = still checking (avoids SSR mismatch)
  useEffect(() => {
    const u = currentUser(); setUser(u);
    if (u) apiClient('/dashboard').then(setData).catch((e: any) => setError(e.message));
  }, []);
  if (user === undefined) return <LoadingState label="Loading your dashboard…" />;
  if (!user) return <EmptyState title="Log in to see your dashboard" body="Track tests, weak subjects, bookmarks, saved guess papers and typing history." href="/login" cta="Login" />;
  if (error) return <ErrorState title="Dashboard unavailable" body={error} href="/subjects" cta="Practise Subjects" />;
  if (!data) return <LoadingState label="Loading your progress…" />;
  const stats: [string, any][] = [['Total tests', data.totalTests], ['Average', `${data.averagePercentage}%`], ['Highest score', `${data.highestScore}%`], ['Bookmarks', data.bookmarkCount], ['Saved papers', data.savedPapers], ['Active days', data.activeDays]];
  const quick = [
    { icon: CalendarCheck, label: 'Daily Quiz', href: '/daily-quiz' },
    { icon: Sparkles, label: 'Guess Paper', href: '/guess-paper-generator' },
    { icon: BookOpen, label: 'Subjects', href: '/subjects' },
    { icon: Keyboard, label: 'Typing Test', href: '/typing-test' },
    { icon: FileText, label: 'Past Papers', href: '/past-papers' },
  ];
  return (
    <div className="space-y-6">
      <div className="rounded-2xl2 bg-band-navy p-6 shadow-card sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Assalam-o-Alaikum, {user.name}</h1>
        <p className="mt-2 max-w-2xl leading-7 text-slate-300">{data.recommendation}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {quick.map(q => (
            <Link key={q.href} href={q.href}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20">
              <q.icon size={15} aria-hidden />{q.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        {stats.map(([k, v]) => <StatCard key={k} value={v} label={k} />)}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-navy">Subject performance</h2>
          {data.subjectPerformance.length ? (
            <div className="mt-4 space-y-4">{data.subjectPerformance.map((s: any) => (
              <div key={s.subject}>
                <div className="flex justify-between text-sm"><span className="font-medium text-ink">{s.subject}</span><span className="text-slate-500">{s.percentage}% ({s.correct}/{s.total})</span></div>
                <div className="mt-1.5"><ProgressBar value={s.percentage} tone={s.percentage < 60 ? 'amber' : 'brand'} label={`${s.subject} performance`} /></div>
              </div>))}
            </div>
          ) : <p className="mt-3 text-sm leading-6 text-slate-500">No tests yet. <Link href="/daily-quiz" className="font-semibold text-brand hover:underline">Take the daily quiz</Link> to start building your profile.</p>}
          {data.weakSubjects.length > 0 && (
            <Alert tone="warning" className="mt-5">Focus next on: <strong>{data.weakSubjects.map((s: any) => s.subject).join(', ')}</strong> — practise these subjects topic by topic.</Alert>
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-bold text-navy">Recent tests</h2>
          {data.recentTests.length
            ? <ul className="mt-2 divide-y divide-line">{data.recentTests.map((t: any) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span className="min-w-0 truncate">{t.title}</span><Badge tone={t.percentage >= 60 ? 'green' : 'amber'}>{t.percentage}%</Badge></li>))}</ul>
            : <p className="mt-3 text-sm text-slate-500">Completed tests will appear here.</p>}
          <h2 className="mt-7 text-lg font-bold text-navy">Typing history</h2>
          {data.typingHistory.length
            ? <ul className="mt-2 divide-y divide-line">{data.typingHistory.map((t: any) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span className="capitalize">{t.language} · {t.level}</span><strong className="text-navy">{t.wpm} WPM · {t.accuracy}%</strong></li>))}</ul>
            : <p className="mt-3 text-sm text-slate-500">No typing tests yet. <Link href="/typing-test" className="font-semibold text-brand hover:underline">Start typing</Link>.</p>}
        </Card>
      </div>
      <AccountSettings />
    </div>
  );
}
function AccountSettings() {
  const [msg, setMsg] = useState('');
  async function exportData() {
    const data = await apiClient('/auth/export');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'testhub-my-data.json'; a.click();
  }
  return (
    <Card>
      <h2 className="text-lg font-bold text-navy">Account settings</h2>
      <p className="mt-1 text-sm text-slate-500">Export your data, or permanently delete your account.</p>
      {msg && <Alert tone="warning" className="mt-3">{msg}</Alert>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => exportData().catch((e: any) => setMsg(e.message))} className={btnGhost}><Download size={16} /> Export my data</button>
        <button onClick={async () => { if (window.confirm('Permanently delete your account?')) { await apiClient('/auth/account', { method: 'DELETE' }); localStorage.clear(); window.location.href = '/'; } }}
          className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50">Delete account</button>
      </div>
    </Card>
  );
}

/* ============================ AI assistant ============================ */

const AI_EXAMPLES = [
  'Explain the difference between a stack and a queue with an example.',
  'What is the difference between "affect" and "effect"?',
  'If a train travels 240 km in 3 hours, what is its average speed?',
  'Summarise the main points of the Pakistan Resolution.',
];
export function AiAssistant() {
  const [question, setQuestion] = useState(''); const [answer, setAnswer] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function ask(q = question) {
    setBusy(true); setError(''); setAnswer('');
    try { setAnswer((await apiClient('/ai/assistant', { method: 'POST', body: JSON.stringify({ question: q }) })).answer); }
    catch (e: any) { setError(e.message); } finally { setBusy(false); }
  }
  return (
    <Card>
      <label className={label} htmlFor="ai-question">Ask about an MCQ, grammar, mathematics, computer science or general knowledge</label>
      <textarea id="ai-question" className={input} rows={4} value={question} onChange={e => setQuestion(e.target.value)}
        placeholder="e.g. Explain the difference between a stack and a queue with an example." />
      <div className="mt-3 flex flex-wrap gap-2">
        {AI_EXAMPLES.map(ex => (
          <button key={ex} onClick={() => { setQuestion(ex); ask(ex); }} disabled={busy}
            className="rounded-full border border-line bg-mist px-3.5 py-1.5 text-left text-xs font-medium text-slate-600 transition hover:border-brand/40 hover:text-brand disabled:opacity-50">
            {ex}
          </button>
        ))}
      </div>
      <button onClick={() => ask()} disabled={busy || question.trim().length < 3} className={`${btnPrimary} mt-5`}>
        <Sparkles size={16} /> {busy ? 'Thinking…' : 'Ask AI Assistant'}
      </button>
      {question.trim().length > 0 && question.trim().length < 3 && <p className={hint}>Please write a slightly longer question.</p>}
      {error && <Alert tone="warning" className="mt-4">{error}</Alert>}
      {answer && (
        <div className="mt-5 rounded-xl2 border border-brand-100 bg-brand-50/60 p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-navy"><Sparkles size={15} className="text-brand" aria-hidden /> AI explanation</p>
          <div className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">{answer}</div>
          <p className="mt-3 border-t border-brand-100 pt-3 text-xs text-slate-400">AI-generated explanation — verify important facts from official sources.</p>
        </div>
      )}
    </Card>
  );
}
