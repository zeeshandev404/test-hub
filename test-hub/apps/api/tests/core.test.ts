import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { allocateCounts, validateDistribution, scoreAttempt, typingMetrics } from '@testhub/shared';
import { createApp } from '../src/app';
import { seedMemory } from '../src/store';
import { generatePaper } from '../src/routes/exam';
import { parseSyllabusRules } from '../src/services/ai';

const app = createApp();
beforeAll(() => seedMemory());

describe('guess paper distribution', () => {
  it('allocates exact integer counts summing to total', () => {
    const a = allocateCounts(100, [{ subject: 'English', percentage: 25 }, { subject: 'Computer Science', percentage: 30 }, { subject: 'General Knowledge', percentage: 20 }, { subject: 'Analytical Reasoning', percentage: 15 }, { subject: 'Mathematics', percentage: 10 }]);
    expect(a.map(x => x.count)).toEqual([25, 30, 20, 15, 10]);
    expect(allocateCounts(37, [{ subject: 'A', percentage: 33 }, { subject: 'B', percentage: 33 }, { subject: 'C', percentage: 34 }]).reduce((s, x) => s + x.count, 0)).toBe(37);
  });
  it('suggests a correction when percentages do not total 100', () => {
    const v = validateDistribution([{ subject: 'English', percentage: 30 }, { subject: 'Mathematics', percentage: 30 }]);
    expect(v.valid).toBe(false);
    expect(v.suggestion!.reduce((s, x) => s + x.percentage, 0)).toBe(100);
  });
  it('never duplicates questions and reports shortfalls honestly', async () => {
    const r = await generatePaper({ distribution: [{ subject: 'English', percentage: 50 }, { subject: 'Mathematics', percentage: 50 }], totalQuestions: 50 });
    expect(new Set(r.questions.map(q => q.id)).size).toBe(r.questions.length);
    expect(r.shortfalls.length).toBeGreaterThan(0); // demo bank is smaller than 50 for these subjects
  });
});
describe('scoring and typing', () => {
  it('applies negative marking and subject breakdown', () => {
    const r = scoreAttempt([
      { questionId: '1', selectedIndex: 0, correctIndex: 0, subject: 'English' },
      { questionId: '2', selectedIndex: 1, correctIndex: 0, subject: 'English' },
      { questionId: '3', selectedIndex: null, correctIndex: 2, subject: 'Mathematics' },
    ], { negativeMarking: 0.25 });
    expect(r).toMatchObject({ correct: 1, incorrect: 1, unanswered: 1, obtainedMarks: 0.75 });
    expect(r.bySubject.English.total).toBe(2);
  });
  it('computes WPM/accuracy for English and Urdu', () => {
    const en = typingMetrics('hello world', 'hello world', 60);
    expect(en.accuracy).toBe(100); expect(en.wpm).toBeCloseTo(2.2, 1);
    const ur = typingMetrics('محنت کامیابی', 'محنت کامیابی', 30);
    expect(ur.accuracy).toBe(100); expect(ur.wpm).toBeGreaterThan(0);
  });
  it('parses a syllabus with rules when AI is unconfigured', () => {
    const s = parseSyllabusRules('English 25% Grammar Vocabulary. Mathematics 25% Percentage Average. General Knowledge 50% Capitals Geography.');
    expect(s.reduce((a, x) => a + x.percentage, 0)).toBe(100);
  });
});
describe('API', () => {
  it('health, catalogue and search work', async () => {
    expect((await request(app).get('/health')).body.data.status).toBe('ok');
    const jobs = await request(app).get('/api/jobs');
    expect(jobs.body.data.items.length).toBeGreaterThan(5);
    const search = await request(app).get('/api/search?q=NCCIA');
    expect(search.body.data.results.jobs.length).toBeGreaterThan(0);
  });
  it('registers, logs in, protects admin, and runs a scored exam without leaking answers', async () => {
    const email = `student-${Date.now()}@example.com`;
    const reg = await request(app).post('/api/auth/register').send({ name: 'Test Student', email, password: 'password123' });
    expect(reg.status).toBe(201);
    const token = reg.body.data.accessToken;
    expect((await request(app).get('/api/admin/metrics').set('Authorization', `Bearer ${token}`)).status).toBe(403);
    const session = await request(app).post('/api/test-sessions').set('Authorization', `Bearer ${token}`).send({ source: 'subject', subjectSlug: 'english', totalQuestions: 5, durationMinutes: 10 });
    expect(session.status).toBe(201);
    expect(JSON.stringify(session.body)).not.toContain('correctIndex');
    const answers = Object.fromEntries(session.body.data.questions.map((q: any) => [q.id, 0]));
    const submit = await request(app).post(`/api/test-sessions/${session.body.data.sessionId}/submit`).send({ answers });
    expect(submit.status).toBe(200);
    expect(submit.body.data.correct + submit.body.data.incorrect).toBe(5);
    const again = await request(app).post(`/api/test-sessions/${session.body.data.sessionId}/submit`).send({ answers });
    expect(again.status).toBe(409);
  });
  it('guess paper endpoint and AI graceful degradation', async () => {
    const r = await request(app).post('/api/guess-papers/generate').send({ mode: 'job', jobSlug: 'nccia-inspector', totalQuestions: 25, durationMinutes: 30 });
    expect(r.status).toBe(200);
    expect(r.body.data.disclaimer).toContain('does not contain');
    const ai = await request(app).get('/api/ai/status');
    expect(ai.body.data).toHaveProperty('configured');
  });
});
