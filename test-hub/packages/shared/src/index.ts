export * from './catalog';
export type Role = 'student' | 'moderator' | 'admin';
export type Difficulty = 'easy' | 'medium' | 'hard';
export interface DistributionItem { subject: string; topic?: string; percentage: number }
export interface ScoredAnswer { questionId: string; selectedIndex: number | null; correctIndex: number; subject?: string; topic?: string }
export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function validateDistribution(items: DistributionItem[]): { valid: boolean; total: number; suggestion?: DistributionItem[] } {
  const total = items.reduce((a, i) => a + Number(i.percentage || 0), 0);
  if (Math.abs(total - 100) < 0.001) return { valid: true, total };
  if (!items.length || total <= 0) return { valid: false, total };
  let acc = 0;
  const suggestion = items.map((i, idx) => {
    const p = idx === items.length - 1 ? Math.round((100 - acc) * 100) / 100 : Math.round((i.percentage / total) * 10000) / 100;
    acc += p; return { ...i, percentage: p };
  });
  return { valid: false, total, suggestion };
}
/** Largest-remainder allocation: exact integer counts summing to total. */
export function allocateCounts(total: number, items: DistributionItem[]): { subject: string; topic?: string; percentage: number; count: number }[] {
  const check = validateDistribution(items);
  const source = check.valid ? items : (check.suggestion || items);
  const raw = source.map(i => ({ ...i, exact: (total * i.percentage) / 100 }));
  const counts = raw.map(r => Math.floor(r.exact));
  let remaining = total - counts.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, frac: r.exact - Math.floor(r.exact) })).sort((a, b) => b.frac - a.frac);
  for (const o of order) { if (remaining <= 0) break; counts[o.i]++; remaining--; }
  return raw.map((r, i) => ({ subject: r.subject, topic: r.topic, percentage: r.percentage, count: counts[i] }));
}
export function scoreAttempt(answers: ScoredAnswer[], opts: { marksPerQuestion?: number; negativeMarking?: number } = {}) {
  const mpq = opts.marksPerQuestion ?? 1, neg = opts.negativeMarking ?? 0;
  let correct = 0, incorrect = 0, unanswered = 0;
  const bySubject: Record<string, { total: number; correct: number; incorrect: number; unanswered: number }> = {};
  for (const a of answers) {
    const key = a.subject || 'General';
    bySubject[key] ||= { total: 0, correct: 0, incorrect: 0, unanswered: 0 };
    bySubject[key].total++;
    if (a.selectedIndex === null || a.selectedIndex === undefined) { unanswered++; bySubject[key].unanswered++; }
    else if (a.selectedIndex === a.correctIndex) { correct++; bySubject[key].correct++; }
    else { incorrect++; bySubject[key].incorrect++; }
  }
  const totalMarks = answers.length * mpq;
  const obtained = Math.max(0, correct * mpq - incorrect * neg);
  return { correct, incorrect, unanswered, totalMarks, obtainedMarks: obtained, percentage: totalMarks ? Math.round((obtained / totalMarks) * 10000) / 100 : 0, bySubject };
}
/** WPM = (correct characters / 5) / minutes. Accuracy = correct chars / typed chars. Documented in docs/TYPING.md. */
export function typingMetrics(passage: string, typed: string, elapsedSeconds: number) {
  const minutes = Math.max(elapsedSeconds, 1) / 60;
  let correctChars = 0;
  for (let i = 0; i < Math.min(passage.length, typed.length); i++) if (typed[i] === passage[i]) correctChars++;
  const errors = Math.max(0, typed.length - correctChars);
  const pWords = passage.split(/\s+/).filter(Boolean), tWords = typed.split(/\s+/).filter(Boolean);
  let correctWords = 0; tWords.forEach((w, i) => { if (w === pWords[i]) correctWords++; });
  return {
    wpm: Math.round(((correctChars / 5) / minutes) * 10) / 10,
    grossWpm: Math.round(((typed.length / 5) / minutes) * 10) / 10,
    accuracy: typed.length ? Math.round((correctChars / typed.length) * 1000) / 10 : 100,
    correctChars, charactersTyped: typed.length, errors, correctWords,
    incorrectWords: Math.max(0, tWords.length - correctWords), wordsTyped: tWords.length,
  };
}
export function shuffle<T>(arr: T[], seed = Math.random()): T[] {
  const a = [...arr]; let s = seed * 1e9;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const paginate = <T,>(items: T[], page = 1, limit = 20) => {
  const total = items.length, pages = Math.max(1, Math.ceil(total / limit));
  return { items: items.slice((page - 1) * limit, page * limit), pagination: { page, limit, total, pages } };
};
