'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, CheckCircle2, XCircle, Clock, Flag, ChevronLeft, ChevronRight, Trophy, RotateCcw, Send } from 'lucide-react';
import { Card, Badge, Alert, EmptyState, ProgressBar, btnPrimary, btnGhost, input, label } from './ui';
import { apiClient, currentUser } from '@/lib/api';
import { typingMetrics } from '@testhub/shared';

/* ============================ Practice MCQs ============================ */

export function PracticeMcqs({ mcqs }: { mcqs: any[] }) {
  const [revealed, setRevealed] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  if (!mcqs.length) return <EmptyState title="No MCQs published yet" body="Questions for this selection are being reviewed. Try another subject or generate a guess paper." href="/subjects" cta="Browse Subjects" />;
  async function bookmark(id: string) {
    if (!currentUser()) { setMsg('Log in to bookmark MCQs.'); return; }
    try { await apiClient('/bookmarks', { method: 'POST', body: JSON.stringify({ mcqId: id }) }); setSaved(s => [...s, id]); }
    catch (e: any) { setMsg(e.message); }
  }
  const answered = Object.keys(revealed).length;
  const correct = mcqs.filter(q => revealed[q.id] === q.correctIndex).length;
  return (
    <div className="space-y-4">
      {msg && <Alert tone="warning">{msg} <Link href="/login" className="font-semibold underline">Login</Link></Alert>}
      {answered > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl2 border border-line bg-mist px-4 py-3 text-sm">
          <strong className="text-navy">Progress:</strong>
          <span className="text-slate-600">{answered} of {mcqs.length} answered · {correct} correct</span>
          <span className="min-w-32 flex-1"><ProgressBar value={(answered / mcqs.length) * 100} label="Practice progress" /></span>
        </div>
      )}
      {mcqs.map((q, i) => {
        const picked = revealed[q.id];
        return (
          <Card key={q.id}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">Q{i + 1}</Badge><Badge>{q.topic}</Badge>
              <Badge tone={q.difficulty === 'hard' ? 'red' : q.difficulty === 'medium' ? 'amber' : 'green'}>{q.difficulty}</Badge>
              {q.contentOrigin === 'demonstration' && <Badge tone="amber">Demonstration question</Badge>}
              <button onClick={() => bookmark(q.id)} aria-pressed={saved.includes(q.id)}
                className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-slate-500 transition hover:bg-mist hover:text-brand">
                <Bookmark size={16} className={saved.includes(q.id) ? 'fill-brand text-brand' : ''} aria-hidden />
                {saved.includes(q.id) ? 'Bookmarked' : 'Bookmark'}
              </button>
            </div>
            <h3 className="mt-3.5 font-semibold leading-7 text-navy">{q.question}</h3>
            <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
              {q.options.map((opt: string, oi: number) => {
                const state = picked === undefined ? 'border-line hover:border-brand/50 hover:bg-brand-50/50'
                  : oi === q.correctIndex ? 'border-green-500 bg-green-50 font-semibold text-green-800'
                  : oi === picked ? 'border-red-500 bg-red-50 font-semibold text-red-800' : 'border-line opacity-60';
                return (
                  <button key={oi} disabled={picked !== undefined} onClick={() => setRevealed(r => ({ ...r, [q.id]: oi }))}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm transition ${state}`}>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mist text-xs font-bold text-navy">{'ABCD'[oi]}</span>
                    <span className="min-w-0">{opt}</span>
                    {picked !== undefined && oi === q.correctIndex && <CheckCircle2 size={16} className="ml-auto shrink-0 text-green-600" aria-hidden />}
                    {picked === oi && oi !== q.correctIndex && <XCircle size={16} className="ml-auto shrink-0 text-red-600" aria-hidden />}
                  </button>
                );
              })}
            </div>
            {picked !== undefined && (
              <p className={`mt-3.5 text-sm font-semibold ${picked === q.correctIndex ? 'text-green-700' : 'text-red-700'}`} role="status">
                {picked === q.correctIndex ? 'Correct — well done.' : `Not quite — the correct answer is ${'ABCD'[q.correctIndex]}.`}
              </p>
            )}
            {picked !== undefined && q.explanation && (
              <p className="mt-2 rounded-xl bg-mist px-4 py-3 text-sm leading-6 text-slate-600"><strong className="text-navy">Explanation:</strong> {q.explanation}</p>
            )}
          </Card>
        );
      })}
    </div>
  );
}

/* ============================ Timed exam engine ============================ */

export function ExamEngine({ initial }: { initial: { subjectSlug?: string; jobSlug?: string; source?: string; title?: string; totalQuestions?: number; durationMinutes?: number } }) {
  const [config, setConfig] = useState({ totalQuestions: initial.totalQuestions || 25, durationMinutes: initial.durationMinutes || 30, difficulty: 'mixed', negativeMarking: 0 });
  const [session, setSession] = useState<any>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submittedRef = useRef(false);

  async function start() {
    setBusy(true); setError(''); submittedRef.current = false;
    try {
      const data = await apiClient('/test-sessions', { method: 'POST', body: JSON.stringify({ ...initial, ...config, source: initial.source || (initial.jobSlug ? 'job' : initial.subjectSlug ? 'subject' : 'custom') }) });
      setSession(data); setAnswers({}); setMarked([]); setIndex(0); setResult(null); setSecondsLeft(data.durationMinutes * 60);
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  }
  async function submit(auto = false) {
    if (!session || submittedRef.current) return;
    if (!auto && !window.confirm('Submit this test? You cannot change answers afterwards.')) return;
    submittedRef.current = true; setBusy(true);
    try { setResult(await apiClient(`/test-sessions/${session.sessionId}/submit`, { method: 'POST', body: JSON.stringify({ answers }) })); }
    catch (e: any) { setError(e.message); submittedRef.current = false; } finally { setBusy(false); }
  }
  useEffect(() => {
    if (!session || result) return;
    const t = setInterval(() => setSecondsLeft(s => { if (s <= 1) { clearInterval(t); submit(true); return 0; } return s - 1; }), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, result]);
  useEffect(() => { // auto-save
    if (!session || result) return;
    const t = setTimeout(() => { apiClient(`/test-sessions/${session.sessionId}/answers`, { method: 'PATCH', body: JSON.stringify({ answers, markedForReview: marked }) }).catch(() => {}); }, 800);
    return () => clearTimeout(t);
  }, [answers, marked, session, result]);

  if (result) return (
    <div className="space-y-5">
      <Card className="text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-50 text-accent-700"><Trophy size={22} aria-hidden /></span>
        <p className="mt-3 text-sm font-bold uppercase tracking-wider text-slate-500">Result</p>
        <p className="mt-1 text-6xl font-extrabold tracking-tight text-navy">{result.percentage}%</p>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {result.obtainedMarks} / {result.totalMarks} marks · {result.correct} correct · {result.incorrect} incorrect ·{' '}
          {result.unanswered} unanswered · {Math.floor(result.timeTakenSeconds / 60)}m {result.timeTakenSeconds % 60}s
        </p>
        <div className="mx-auto mt-6 grid max-w-lg gap-3.5 text-left">
          {Object.entries<any>(result.bySubject || {}).map(([s, v]) => (
            <div key={s}>
              <div className="flex justify-between text-sm"><span className="font-medium text-ink">{s}</span><span className="text-slate-500">{v.correct}/{v.total}</span></div>
              <div className="mt-1.5"><ProgressBar value={v.total ? (v.correct / v.total) * 100 : 0} label={`${s} score`} /></div>
            </div>
          ))}
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <button onClick={() => { setSession(null); setResult(null); }} className={btnPrimary}><RotateCcw size={16} /> Retake Test</button>
          <Link href="/account" className={btnGhost}>View Dashboard</Link>
        </div>
      </Card>
      <h2 className="text-xl font-extrabold tracking-tight text-navy">Review answers</h2>
      {result.review.map((r: any, i: number) => (
        <Card key={r.questionId}>
          <div className="flex flex-wrap gap-2">
            <Badge tone="navy">Q{i + 1}</Badge><Badge>{r.subject}</Badge>
            {r.selectedIndex === r.correctIndex ? <Badge tone="green">Correct</Badge> : r.selectedIndex === null ? <Badge tone="amber">Unanswered</Badge> : <Badge tone="red">Incorrect</Badge>}
          </div>
          <h3 className="mt-3 font-semibold leading-7 text-navy">{r.question}</h3>
          <ul className="mt-2.5 space-y-1.5 text-sm">
            {r.options.map((o: string, oi: number) => (
              <li key={oi} className={oi === r.correctIndex ? 'font-semibold text-green-700' : oi === r.selectedIndex ? 'font-semibold text-red-700' : 'text-slate-600'}>
                {'ABCD'[oi]}. {o}{oi === r.correctIndex ? ' ✓' : oi === r.selectedIndex ? ' ✗ (your answer)' : ''}
              </li>
            ))}
          </ul>
          {r.explanation && <p className="mt-3 rounded-xl bg-mist px-4 py-3 text-sm leading-6 text-slate-600"><strong className="text-navy">Explanation:</strong> {r.explanation}</p>}
        </Card>
      ))}
    </div>
  );

  if (!session) return (
    <Card>
      <h2 className="text-xl font-extrabold tracking-tight text-navy">{initial.title || 'Start a timed test'}</h2>
      <p className="mt-1.5 text-sm leading-6 text-slate-500">Answers auto-save. The test submits automatically when time expires. No advertisements are shown during the exam.</p>
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div><label className={label} htmlFor="exam-questions">Questions</label>
          <select id="exam-questions" className={input} value={config.totalQuestions} onChange={e => setConfig({ ...config, totalQuestions: Number(e.target.value) })}>{[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
        <div><label className={label} htmlFor="exam-duration">Duration (minutes)</label>
          <select id="exam-duration" className={input} value={config.durationMinutes} onChange={e => setConfig({ ...config, durationMinutes: Number(e.target.value) })}>{[10, 15, 30, 45, 60, 90, 120].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
        <div><label className={label} htmlFor="exam-difficulty">Difficulty</label>
          <select id="exam-difficulty" className={input} value={config.difficulty} onChange={e => setConfig({ ...config, difficulty: e.target.value })}>{['easy', 'medium', 'hard', 'mixed'].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
        <div><label className={label} htmlFor="exam-negative">Negative marking</label>
          <select id="exam-negative" className={input} value={config.negativeMarking} onChange={e => setConfig({ ...config, negativeMarking: Number(e.target.value) })}><option value={0}>None</option><option value={0.25}>0.25 / wrong</option><option value={0.5}>0.5 / wrong</option><option value={1}>1 / wrong</option></select></div>
      </div>
      <button onClick={start} disabled={busy} className={`${btnPrimary} mt-6 px-7 py-3`}>{busy ? 'Preparing…' : 'Start Test'}</button>
    </Card>
  );

  const q = session.questions[index];
  const answered = Object.values(answers).filter(v => v !== null && v !== undefined).length;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0'), ss = String(secondsLeft % 60).padStart(2, '0');
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-sm">
        <span className="font-semibold text-navy">{answered} of {session.questions.length} answered</span>
        <span className="flex-1"><ProgressBar value={(answered / session.questions.length) * 100} label="Test progress" /></span>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-sm font-bold ${secondsLeft < 60 ? 'bg-red-50 text-red-700' : 'bg-navy text-white'}`} role="timer" aria-label={`${mm} minutes ${ss} seconds left`}>
          <Clock size={16} aria-hidden />{mm}:{ss}
        </span>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="navy">Question {index + 1} of {session.questions.length}</Badge>
            <Badge tone="grey">{q.subject} · {q.topic}</Badge>
            {marked.includes(q.id) && <Badge tone="amber">Marked for review</Badge>}
          </div>
          <h2 className="mt-4 text-lg font-semibold leading-8 text-navy">{q.question}</h2>
          <div className="mt-4 space-y-2" role="radiogroup" aria-label="Answer options">
            {q.options.map((opt: string, oi: number) => (
              <button key={oi} role="radio" aria-checked={answers[q.id] === oi} onClick={() => setAnswers(a => ({ ...a, [q.id]: oi }))}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition ${answers[q.id] === oi ? 'border-brand bg-brand-50 font-semibold text-navy ring-1 ring-brand/30' : 'border-line hover:border-brand/50 hover:bg-brand-50/40'}`}>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${answers[q.id] === oi ? 'bg-brand text-white' : 'bg-mist text-navy'}`}>{'ABCD'[oi]}</span>{opt}
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button disabled={index === 0} onClick={() => setIndex(index - 1)} className={btnGhost}><ChevronLeft size={16} /> Previous</button>
            <button onClick={() => setMarked(m => m.includes(q.id) ? m.filter(x => x !== q.id) : [...m, q.id])} aria-pressed={marked.includes(q.id)} className={btnGhost}>
              <Flag size={16} className={marked.includes(q.id) ? 'fill-accent-500 text-accent-600' : ''} aria-hidden /> {marked.includes(q.id) ? 'Unmark' : 'Mark for Review'}
            </button>
            {index < session.questions.length - 1
              ? <button onClick={() => setIndex(index + 1)} className={`${btnPrimary} ml-auto`}>Next <ChevronRight size={16} /></button>
              : <button onClick={() => submit()} disabled={busy} className={`${btnPrimary} ml-auto`}><Send size={15} /> Submit Test</button>}
          </div>
          {error && <Alert tone="error" className="mt-4">{error}</Alert>}
        </Card>
        <Card className="h-fit">
          <h3 className="font-bold text-navy">Question Palette</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">{answered} answered · {session.questions.length - answered} unanswered · {marked.length} marked</p>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {session.questions.map((item: any, i: number) => (
              <button key={item.id} onClick={() => setIndex(i)} aria-label={`Go to question ${i + 1}`} aria-current={i === index ? 'true' : undefined}
                className={`h-10 rounded-lg text-sm font-semibold transition ${i === index ? 'ring-2 ring-brand ring-offset-1' : ''} ${marked.includes(item.id) ? 'bg-amber-100 text-amber-800' : answers[item.id] !== undefined && answers[item.id] !== null ? 'bg-green-100 text-green-800' : 'bg-mist text-slate-600 hover:bg-navy-50'}`}>
                {i + 1}
              </button>
            ))}
          </div>
          <ul className="mt-4 space-y-1.5 text-xs text-slate-500">
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-green-100 ring-1 ring-green-200" aria-hidden /> Answered</li>
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-amber-100 ring-1 ring-amber-200" aria-hidden /> Marked for review</li>
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-mist ring-1 ring-line" aria-hidden /> Not answered yet</li>
          </ul>
          <button onClick={() => submit()} disabled={busy} className={`${btnPrimary} mt-5 w-full`}><Send size={15} /> Submit Test</button>
        </Card>
      </div>
    </div>
  );
}

/* ============================ Typing lab ============================ */

export function TypingLab({ language, passages }: { language: 'english' | 'urdu'; passages: { level: string; text: string }[] }) {
  const [level, setLevel] = useState('beginner');
  const [minutes, setMinutes] = useState(1);
  const passage = useMemo(() => passages.find(p => p.level === level)?.text || passages[0].text, [level, passages]);
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [finished, setFinished] = useState<any>(null);
  const elapsed = startedAt ? Math.min(minutes * 60, (now - startedAt) / 1000) : 0;
  const live = typingMetrics(passage, typed, Math.max(elapsed, 1));
  useEffect(() => {
    if (!startedAt || finished) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [startedAt, finished]);
  useEffect(() => { if (startedAt && elapsed >= minutes * 60 && !finished) finish(); /* eslint-disable-next-line */ }, [elapsed]);
  async function finish() {
    const finalElapsed = startedAt ? Math.max(1, Math.min(minutes * 60, (Date.now() - startedAt) / 1000)) : minutes * 60;
    const metrics = typingMetrics(passage, typed, finalElapsed);
    setFinished({ ...metrics, saving: true });
    try {
      const saved = await apiClient('/typing/attempts', { method: 'POST', body: JSON.stringify({ language, level, passage, typed, elapsedSeconds: finalElapsed, durationMinutes: minutes }) });
      setFinished({ ...saved, saving: false });
    } catch { setFinished({ ...metrics, saving: false, note: 'Result calculated locally. Log in (with the API running) to save history.' }); }
  }
  function reset() { setTyped(''); setStartedAt(null); setFinished(null); }
  const rtl = language === 'urdu';
  const timeLeft = Math.max(0, Math.ceil(minutes * 60 - elapsed));
  return (
    <div className="space-y-5">
      <Card>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={label} htmlFor="typing-level">Level</label>
            <select id="typing-level" className={input} value={level} onChange={e => { setLevel(e.target.value); reset(); }}>
              {passages.map(p => <option key={p.level} value={p.level}>{p.level}</option>)}
            </select></div>
          <div><label className={label} htmlFor="typing-duration">Duration</label>
            <select id="typing-duration" className={input} value={minutes} onChange={e => { setMinutes(Number(e.target.value)); reset(); }}>
              {[1, 2, 5, 10].map(m => <option key={m} value={m}>{m} minute{m > 1 ? 's' : ''}</option>)}
            </select></div>
          <div className="flex items-end gap-2">
            <button onClick={reset} className={btnGhost}><RotateCcw size={15} /> Restart</button>
            {startedAt && !finished && <button onClick={finish} className={btnPrimary}>Finish</button>}
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 text-center sm:grid-cols-5">
          {[['WPM', live.wpm], ['Accuracy', `${live.accuracy}%`], ['Correct words', live.correctWords], ['Errors', live.errors], ['Time left', `${timeLeft}s`]].map(([k, v]) => (
            <div key={k as string} className={`rounded-xl px-3 py-3.5 ${k === 'Time left' && startedAt && timeLeft <= 10 ? 'bg-red-50' : 'bg-mist'}`}>
              <p className={`text-2xl font-extrabold tracking-tight ${k === 'Time left' && startedAt && timeLeft <= 10 ? 'text-red-700' : 'text-navy'}`}>{v}</p>
              <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{k}</p>
            </div>
          ))}
        </div>
        <div className="mt-4"><ProgressBar value={startedAt ? (elapsed / (minutes * 60)) * 100 : 0} label="Typing time elapsed" /></div>
        <p dir={rtl ? 'rtl' : 'ltr'} className={`mt-5 rounded-xl2 border border-line bg-mist p-5 text-lg leading-9 text-slate-700 ${rtl ? 'text-right' : ''}`} aria-label="Typing passage">
          {passage.split('').map((ch, i) => (
            <span key={i} className={i < typed.length ? (typed[i] === ch ? 'text-green-700' : 'bg-red-100 text-red-700') : i === typed.length ? 'bg-brand-100 underline decoration-brand decoration-2 underline-offset-4' : ''}>{ch}</span>
          ))}
        </p>
        <label className="sr-only" htmlFor="typing-input">Type the passage</label>
        <textarea id="typing-input" dir={rtl ? 'rtl' : 'ltr'} value={typed} disabled={Boolean(finished)} rows={4}
          onChange={e => { if (!startedAt) { setStartedAt(Date.now()); setNow(Date.now()); } setTyped(e.target.value.slice(0, passage.length)); }}
          placeholder={rtl ? 'یہاں لکھنا شروع کریں…' : 'Start typing here — the timer starts on your first keystroke…'}
          className={`${input} mt-4 text-base leading-7 ${rtl ? 'text-right' : ''}`} aria-label="Type the passage" />
        {rtl && <p className="mt-2 text-xs leading-5 text-slate-500">Use an Urdu Unicode keyboard (e.g. Windows Urdu Phonetic or your phone&apos;s Urdu keyboard). Accuracy is measured character by character.</p>}
      </Card>
      {finished && (
        <Card className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-50 text-accent-700"><Trophy size={22} aria-hidden /></span>
          <h2 className="mt-3 text-xl font-extrabold text-navy">Your result</h2>
          <p className="mt-2 text-6xl font-extrabold tracking-tight text-navy">{finished.wpm} <span className="text-lg font-semibold text-slate-500">WPM</span></p>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {finished.accuracy}% accuracy · {finished.correctWords} correct words · {finished.incorrectWords} incorrect · {finished.charactersTyped} characters
            {finished.personalBestWpm ? ` · Personal best ${finished.personalBestWpm} WPM` : ''}
          </p>
          {finished.note && <Alert tone="warning" className="mx-auto mt-4 max-w-md text-left">{finished.note}</Alert>}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button onClick={reset} className={btnPrimary}><RotateCcw size={15} /> Try Again</button>
            <Link href={rtl ? '/typing-test/english' : '/typing-test/urdu'} className={btnGhost}>
              Try {rtl ? 'English' : 'Urdu'} typing
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
