import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { seedMemory, insert, update } from '../src/store';

const app = createApp();
beforeAll(() => seedMemory());

describe('hardening', () => {
  it('health is available at /health and /api/health', async () => {
    expect((await request(app).get('/health')).body.data.status).toBe('ok');
    expect((await request(app).get('/api/health')).body.data.service).toBe('test-hub-api');
  });

  it('draft jobs/subjects are not publicly visible', async () => {
    await insert('jobs', { id: 'job-draft-test', slug: 'draft-test-job', title: 'Draft Test Job', status: 'draft', syllabus: [] });
    await insert('subjects', { id: 'subject-draft-test', slug: 'draft-test-subject', name: 'Draft Test Subject', topics: [], status: 'draft' });
    expect((await request(app).get('/api/jobs/draft-test-job')).status).toBe(404);
    expect((await request(app).get('/api/subjects/draft-test-subject')).status).toBe(404);
    const jobs = await request(app).get('/api/jobs?limit=100');
    expect(jobs.body.data.items.some((j: any) => j.slug === 'draft-test-job')).toBe(false);
  });

  it('expired test sessions reject new answers but can still submit', async () => {
    const session = await request(app).post('/api/test-sessions')
      .send({ source: 'subject', subjectSlug: 'english', totalQuestions: 3, durationMinutes: 10 });
    expect(session.status).toBe(201);
    const id = session.body.data.sessionId;
    await update('testSessions', id, { expiresAt: new Date(Date.now() - 1000).toISOString() });
    const patch = await request(app).patch(`/api/test-sessions/${id}/answers`).send({ answers: { x: 0 } });
    expect(patch.status).toBe(410);
    const submit = await request(app).post(`/api/test-sessions/${id}/submit`).send({ answers: { bogus: 'nope', also: 99 } });
    expect(submit.status).toBe(200); // invalid answer values are ignored, not scored
    expect(submit.body.data.unanswered).toBe(3);
  });

  it('password change revokes refresh sessions; suspended users cannot log in', async () => {
    const email = `hardening-${Date.now()}@example.com`;
    const reg = await request(app).post('/api/auth/register').send({ name: 'Hardening User', email, password: 'password123' });
    expect(reg.status).toBe(201);
    const { accessToken, refreshToken } = reg.body.data;
    const changed = await request(app).post('/api/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: 'password123', newPassword: 'newpassword456' });
    expect(changed.status).toBe(200);
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken })).status).toBe(401);

    const login = await request(app).post('/api/auth/login').send({ email, password: 'newpassword456' });
    expect(login.status).toBe(200);
    await update('users', login.body.data.user.id, { status: 'suspended' });
    expect((await request(app).post('/api/auth/login').send({ email, password: 'newpassword456' })).status).toBe(403);
  });
});
