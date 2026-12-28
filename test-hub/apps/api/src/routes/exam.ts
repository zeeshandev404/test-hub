import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { allocateCounts, validateDistribution, scoreAttempt, shuffle, typingMetrics, slugify, TYPING_PASSAGES } from '@testhub/shared';
import { list, get, insert, update } from '../store';
import { ok, fail, wrap, auth } from '../services/core';
import { analyzeSyllabus, aiChat, aiConfigured, aiStatus } from '../services/ai';
import { hasEntitlement } from '../services/access';
import { GUESS_PAPER_PRICE_RUPEES, PREVIEW_QUESTIONS } from '../services/jazzcash';

export const examRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const publishedMcqs = async () => (await list('mcqs')).filter(m => !m.status || m.status === 'published');

export async function generatePaper(input: { distribution: any[]; totalQuestions: number; difficulty?: string; randomize?: boolean; seed?: number }) {
  const check = validateDistribution(input.distribution);
  if (!check.valid && !check.suggestion) throw Object.assign(new Error('Distribution must total 100%.'), { status: 422 });
  const allocation = allocateCounts(input.totalQuestions, input.distribution);
  const bank = await publishedMcqs();
  const used = new Set<string>(); const questions: any[] = []; const shortfalls: any[] = [];
  for (const slot of allocation) {
    const subjectSlug = slugify(slot.subject);
    let pool = bank.filter(m => (m.subjectSlug === subjectSlug || m.subject === slot.subject) && !used.has(m.id) && (!slot.topic || m.topic === slot.topic));
    if (input.difficulty && input.difficulty !== 'mixed') {
      const exact = pool.filter(m => m.difficulty === input.difficulty);
      if (exact.length >= slot.count) pool = exact;
    }
    pool = input.randomize === false ? pool : shuffle(pool, (input.seed ?? Math.random()) + questions.length);
    const picked = pool.slice(0, slot.count);
    picked.forEach(q => { used.add(q.id); questions.push(q); });
    if (picked.length < slot.count) shortfalls.push({ subject: slot.subject, requested: slot.count, available: picked.length, missing: slot.count - picked.length });
  }
  return { allocation, questions, shortfalls, distributionCorrected: !check.valid, correctedDistribution: check.suggestion };
}
const guessSchema = z.object({
  title: z.string().max(160).optional(), mode: z.enum(['job', 'custom']).default('custom'),
  jobSlug: z.string().optional(), authoritySlug: z.string().optional(), departmentSlug: z.string().optional(),
  distribution: z.array(z.object({ subject: z.string(), topic: z.string().optional(), percentage: z.number().min(0).max(100) })).optional(),
  totalQuestions: z.number().int().min(5).max(200).default(50), durationMinutes: z.number().int().min(5).max(300).default(60),
  difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']).default('mixed'),
  negativeMarking: z.number().min(0).max(2).default(0), randomizeQuestions: z.boolean().default(true),
  randomizeOptions: z.boolean().default(false), showExplanations: z.boolean().default(true), save: z.boolean().default(false),
});
examRouter.post('/guess-papers/generate', auth(false), wrap(async (req: any, res) => {
  const body = guessSchema.parse(req.body);
  let distribution = body.distribution;
  let job: any = null;
  if (body.mode === 'job') {
    if (!body.jobSlug) return fail(res, 422, 'Select a job for job-based generation.');
    job = await get('jobs', body.jobSlug);
    if (!job) return fail(res, 404, 'Job not found.');
    distribution = distribution?.length ? distribution : job.syllabus;
  }
  if (!distribution?.length) return fail(res, 422, 'Add at least one subject with a percentage.');
  // Job guess papers are the Rs. 100 product: the server, not the frontend, decides access.
  // Without an entitlement only a 5-question preview (no answers) leaves this endpoint.
  const entitled = body.mode !== 'job' || (await hasEntitlement(req.user?.sub, body.jobSlug));
  const seed = body.mode === 'job' && body.jobSlug
    ? [...`${body.jobSlug}:${req.user?.sub || 'preview'}`].reduce((a, c) => a + c.charCodeAt(0), 0) / 1000
    : undefined;
  const result = await generatePaper({ distribution, totalQuestions: body.totalQuestions, difficulty: body.difficulty, randomize: body.randomizeQuestions, seed });
  const paper: any = {
    id: undefined, title: body.title || (job ? `${job.title} — Guess Paper` : 'Custom Guess Paper'),
    mode: body.mode, jobSlug: body.jobSlug, totalQuestions: body.totalQuestions, generatedQuestions: result.questions.length,
    durationMinutes: body.durationMinutes, difficulty: body.difficulty, negativeMarking: body.negativeMarking,
    allocation: result.allocation, shortfalls: result.shortfalls, distributionCorrected: result.distributionCorrected,
    disclaimer: 'Predicted practice paper generated from the syllabus distribution, past-paper pattern and the available question bank. It is a prediction for practice only — not a leaked paper, and it does not contain or claim to know actual future exam questions.',
    questionIds: result.questions.map(q => q.id), status: 'generated',
  };
  if (!entitled) {
    const preview = result.questions.slice(0, PREVIEW_QUESTIONS)
      .map(({ correctIndex, explanation, ...q }: any) => q);
    return ok(res, {
      ...paper, locked: true, entitled: false, previewQuestions: preview.length,
      priceRupees: GUESS_PAPER_PRICE_RUPEES,
      message: `Free preview: ${preview.length} of ${result.questions.length} questions. Pay Rs. ${GUESS_PAPER_PRICE_RUPEES} with JazzCash to unlock the full paper with answers and explanations.`,
      questions: preview,
    });
  }
  if (body.save && req.user) { paper.userId = req.user.sub; Object.assign(paper, await insert('guessPapers', paper)); }
  else if (body.save) return fail(res, 401, 'Log in to save generated papers.');
  return ok(res, { ...paper, locked: false, entitled: true, questions: result.questions });
}));
examRouter.get('/guess-papers', auth(), wrap(async (req: any, res) => ok(res, await list('guessPapers', { where: { userId: req.user.sub }, sortDesc: 'createdAt' }))));
examRouter.post('/syllabus/analyze', auth(false), upload.single('file'), wrap(async (req: any, res) => {
  let text = String(req.body?.text || '');
  if (req.file) {
    const isPdf = req.file.mimetype === 'application/pdf' || req.file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdf && !req.file.mimetype.startsWith('text/')) return fail(res, 422, 'Upload a PDF or text syllabus.');
    if (isPdf) {
      try { const pdfParse = (await import('pdf-parse')).default; text = (await pdfParse(req.file.buffer)).text; }
      catch { return fail(res, 422, 'Could not extract text from this PDF. If it is a scanned image, OCR is required — paste the syllabus text instead.'); }
    } else text = req.file.buffer.toString('utf8');
  }
  if (text.trim().length < 20) return fail(res, 422, 'Provide syllabus text or upload a readable PDF.');
  const result = await analyzeSyllabus(text, req.user?.sub || 'anonymous');
  return ok(res, { ...result, extractedCharacters: text.length, message: 'Review and edit the extracted subjects and percentages before generating. Nothing is assumed silently.' });
}));
// --- Examination engine: answers are stripped until submission; scoring is server-side ---
const strip = (q: any, randomizeOptions = false) => {
  const options = q.options.map((text: string, i: number) => ({ text, originalIndex: i }));
  const ordered = randomizeOptions ? shuffle(options) : options;
  return { id: q.id, question: q.question, subject: q.subject, topic: q.topic, difficulty: q.difficulty, options: ordered.map((o: any) => o.text), optionOrder: ordered.map((o: any) => o.originalIndex) };
};
examRouter.post('/test-sessions', auth(false), wrap(async (req: any, res) => {
  const body = z.object({
    source: z.enum(['subject', 'job', 'guess', 'daily', 'mock', 'custom']).default('custom'),
    subjectSlug: z.string().optional(), jobSlug: z.string().optional(), questionIds: z.array(z.string()).optional(),
    totalQuestions: z.number().int().min(1).max(200).default(25), durationMinutes: z.number().int().min(1).max(300).default(30),
    difficulty: z.string().optional(), negativeMarking: z.number().min(0).max(2).default(0),
    marksPerQuestion: z.number().min(0.25).max(10).default(1), randomizeQuestions: z.boolean().default(true), randomizeOptions: z.boolean().default(false),
    title: z.string().max(160).optional(),
  }).parse(req.body);
  let questions: any[] = [];
  const bank = await publishedMcqs();
  if (body.questionIds?.length) questions = body.questionIds.map(id => bank.find(q => q.id === id)).filter(Boolean);
  else if (body.source === 'job' && body.jobSlug) {
    const job = await get('jobs', body.jobSlug); if (!job) return fail(res, 404, 'Job not found.');
    questions = (await generatePaper({ distribution: job.syllabus, totalQuestions: body.totalQuestions, difficulty: body.difficulty })).questions;
  } else if (body.source === 'daily') {
    const daySeed = Number(new Date().toISOString().slice(0, 10).replace(/-/g, '')) / 1e8;
    questions = shuffle(bank, daySeed).slice(0, body.totalQuestions);
  } else {
    let pool = body.subjectSlug ? bank.filter(q => q.subjectSlug === body.subjectSlug) : bank;
    if (body.difficulty && body.difficulty !== 'mixed') pool = pool.filter(q => q.difficulty === body.difficulty);
    questions = (body.randomizeQuestions ? shuffle(pool) : pool).slice(0, body.totalQuestions);
  }
  if (!questions.length) return fail(res, 422, 'No published questions are available for this selection yet.');
  const presented = questions.map(q => strip(q, body.randomizeOptions));
  const session = await insert('testSessions', {
    userId: req.user?.sub || 'guest', title: body.title || 'Practice Test', source: body.source,
    questionIds: questions.map(q => q.id), optionOrders: presented.map(p => p.optionOrder),
    answers: {}, markedForReview: [], durationMinutes: body.durationMinutes, negativeMarking: body.negativeMarking,
    marksPerQuestion: body.marksPerQuestion, startedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + body.durationMinutes * 60e3).toISOString(), status: 'active',
  });
  return ok(res, { sessionId: session.id, title: session.title, durationMinutes: body.durationMinutes, expiresAt: session.expiresAt, negativeMarking: body.negativeMarking, questions: presented.map(({ optionOrder, ...q }) => q) }, 201);
}));
const cleanAnswers = (raw: any) => {
  const out: Record<string, number | null> = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw))
    for (const [k, v] of Object.entries(raw)) if (v === null || (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 10)) out[k] = v as number | null;
  return out;
};
examRouter.patch('/test-sessions/:id/answers', wrap(async (req, res) => {
  const session = await get('testSessions', req.params.id);
  if (!session || session.status !== 'active') return fail(res, 404, 'Active test session not found.');
  if (session.expiresAt && new Date(session.expiresAt) < new Date()) return fail(res, 410, 'This test session has expired. Submit to see your result.');
  const answers = { ...(session.answers || {}), ...cleanAnswers(req.body?.answers) };
  await update('testSessions', session.id, { answers, markedForReview: req.body?.markedForReview ?? session.markedForReview });
  return ok(res, { saved: true, answered: Object.values(answers).filter(v => v !== null && v !== undefined).length });
}));
examRouter.post('/test-sessions/:id/submit', wrap(async (req, res) => {
  const session = await get('testSessions', req.params.id);
  if (!session) return fail(res, 404, 'Test session not found.');
  if (session.status === 'submitted') return fail(res, 409, 'This test has already been submitted.');
  const answers = { ...(session.answers || {}), ...cleanAnswers(req.body?.answers) };
  const bank = await list('mcqs');
  const detail = session.questionIds.map((qid: string, i: number) => {
    const q = bank.find((m: any) => m.id === qid);
    const presentedIndex = answers[qid] ?? null;
    const selectedIndex = presentedIndex === null ? null : (session.optionOrders?.[i]?.[presentedIndex] ?? presentedIndex);
    return { questionId: qid, question: q?.question, options: q?.options, subject: q?.subject, topic: q?.topic, explanation: q?.explanation, selectedIndex, correctIndex: q?.correctIndex };
  });
  const result = scoreAttempt(detail, { marksPerQuestion: session.marksPerQuestion, negativeMarking: session.negativeMarking });
  const timeTakenSeconds = Math.min(session.durationMinutes * 60, Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000));
  const attempt = await insert('testAttempts', { userId: session.userId, sessionId: session.id, title: session.title, ...result, timeTakenSeconds, status: 'completed' });
  for (const d of detail) await insert('userAnswers', { attemptId: attempt.id, ...d, status: 'recorded' });
  await update('testSessions', session.id, { status: 'submitted', submittedAt: new Date().toISOString() });
  return ok(res, { attemptId: attempt.id, ...result, timeTakenSeconds, review: detail });
}));
examRouter.get('/test-attempts', auth(), wrap(async (req: any, res) => ok(res, await list('testAttempts', { where: { userId: req.user.sub }, sortDesc: 'createdAt' }))));
// --- Typing lab ---
examRouter.post('/typing/attempts', auth(false), wrap(async (req: any, res) => {
  const body = z.object({ language: z.enum(['english', 'urdu']), level: z.string().default('beginner'), passage: z.string().min(10), typed: z.string(), elapsedSeconds: z.number().min(1).max(3600), durationMinutes: z.number().min(0.5).max(60) }).parse(req.body);
  const metrics = typingMetrics(body.passage, body.typed, body.elapsedSeconds); // recomputed server-side
  const saved = req.user ? await insert('typingAttempts', { userId: req.user.sub, ...body, ...metrics, status: 'completed' }) : null;
  const history = req.user ? await list('typingAttempts', { where: { userId: req.user.sub, language: body.language } }) : [];
  return ok(res, { ...metrics, saved: Boolean(saved), personalBestWpm: history.length ? Math.max(...history.map(h => h.wpm || 0)) : metrics.wpm }, 201);
}));
examRouter.get('/typing/history', auth(), wrap(async (req: any, res) => ok(res, await list('typingAttempts', { where: { userId: req.user.sub }, sortDesc: 'createdAt' }))));
examRouter.get('/typing/leaderboard', wrap(async (req, res) => {
  const attempts = await list('typingAttempts', { where: req.query.language ? { language: req.query.language } : {} });
  const best = new Map<string, any>();
  for (const a of attempts) if (!best.has(a.userId) || a.wpm > best.get(a.userId).wpm) best.set(a.userId, a);
  return ok(res, [...best.values()].sort((a, b) => b.wpm - a.wpm).slice(0, 20).map(a => ({ userId: a.userId, wpm: a.wpm, accuracy: a.accuracy, language: a.language })));
}));
examRouter.get('/dashboard', auth(), wrap(async (req: any, res) => {
  const [attempts, bookmarks, papers, typing, notifications] = await Promise.all([
    list('testAttempts', { where: { userId: req.user.sub }, sortDesc: 'createdAt' }),
    list('bookmarks', { where: { userId: req.user.sub } }), list('guessPapers', { where: { userId: req.user.sub } }),
    list('typingAttempts', { where: { userId: req.user.sub }, sortDesc: 'createdAt' }),
    list('notifications', { where: { userId: req.user.sub } })]);
  const subjectTotals: Record<string, { total: number; correct: number }> = {};
  for (const a of attempts) for (const [s, v] of Object.entries<any>(a.bySubject || {})) { subjectTotals[s] ||= { total: 0, correct: 0 }; subjectTotals[s].total += v.total; subjectTotals[s].correct += v.correct; }
  const subjectPerformance = Object.entries(subjectTotals).map(([subject, v]) => ({ subject, ...v, percentage: v.total ? Math.round((v.correct / v.total) * 1000) / 10 : 0 })).sort((a, b) => a.percentage - b.percentage);
  const days = new Set(attempts.map(a => String(a.createdAt || '').slice(0, 10)));
  return ok(res, {
    totalTests: attempts.length, averagePercentage: attempts.length ? Math.round((attempts.reduce((s, a) => s + (a.percentage || 0), 0) / attempts.length) * 10) / 10 : 0,
    highestScore: attempts.length ? Math.max(...attempts.map(a => a.percentage || 0)) : 0,
    subjectPerformance, weakSubjects: subjectPerformance.filter(s => s.percentage < 60).slice(0, 3),
    recentTests: attempts.slice(0, 5), bookmarkCount: bookmarks.length, savedPapers: papers.length,
    typingHistory: typing.slice(0, 5), activeDays: days.size, unreadNotifications: notifications.filter(n => !n.read).length,
    recommendation: subjectPerformance.length ? `Focus next on ${subjectPerformance[0].subject} (${subjectPerformance[0].percentage}% so far), then retake a mixed mock test.` : 'Take a short subject test to unlock personalised recommendations.',
  });
}));
// --- AI assistant (graceful when unconfigured) ---
examRouter.get('/ai/status', (_req, res) => ok(res, aiStatus()));
examRouter.post('/ai/assistant', auth(false), wrap(async (req: any, res) => {
  const question = String(req.body?.question || '').trim();
  if (question.length < 3) return fail(res, 422, 'Ask a question first.');
  if (!aiConfigured()) return fail(res, 503, 'AI assistant is not configured on this server. Set AI_API_KEY to enable it. Subject MCQs and explanations remain available.');
  const answer = await aiChat('You are an educational assistant for Pakistani competitive-exam students. Explain clearly, show working for maths, and state that you are not an official source. Never claim to know future exam questions.', question, 'assistant', req.user?.sub || 'anonymous');
  return ok(res, { answer, disclaimer: 'AI-generated explanation — verify important facts from official sources.' });
}));
examRouter.post('/ai/study-plan', auth(false), wrap(async (req: any, res) => {
  const weak = Array.isArray(req.body?.weakSubjects) ? req.body.weakSubjects.slice(0, 5) : [];
  const days = Math.min(90, Math.max(7, Number(req.body?.days) || 30));
  if (aiConfigured()) {
    const plan = await aiChat('Create a concise day-by-day study plan in markdown.', `Days: ${days}. Weak subjects: ${weak.join(', ') || 'none specified'}. Target: ${String(req.body?.target || 'competitive exam')}. Include revision and mock tests.`, 'study-plan', req.user?.sub || 'anonymous');
    return ok(res, { method: 'ai', plan });
  }
  const focus = weak.length ? weak : ['English', 'General Knowledge', 'Mathematics'];
  const plan = Array.from({ length: Math.min(days, 14) }, (_, i) => `Day ${i + 1}: ${focus[i % focus.length]} — 25 topic MCQs, review explanations, 1 timed mini-test.`).join('\n') + `\nRepeat with increasing difficulty; full mock test every 7th day. (${days}-day cycle)`;
  return ok(res, { method: 'rule-based', plan });
}));
export { TYPING_PASSAGES };
