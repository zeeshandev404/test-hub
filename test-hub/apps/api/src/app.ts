import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { authRouter } from './routes/auth';
import { catalogRouter } from './routes/catalog';
import { examRouter } from './routes/exam';
import { adminRouter } from './routes/admin';
import { paymentsRouter } from './routes/payments';
import { ok, fail, sanitize } from './services/core';
import { mongoReady } from './store';

export function createApp() {
  const app = express();
  // Behind Hostinger/Render/Nginx reverse proxies, trust one proxy hop so rate limiting
  // and client IPs are correct. Set TRUST_PROXY=false to disable.
  if (process.env.TRUST_PROXY !== 'false') app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: (process.env.FRONTEND_URL || 'http://localhost:3000').split(',').map(s => s.trim()), credentials: true }));
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: false, limit: '2mb' })); // JazzCash posts its result form-encoded
  app.use((req, _res, next) => { if (req.body) req.body = sanitize(req.body); next(); });
  app.use('/api', rateLimit({ windowMs: 15 * 60e3, max: 600, standardHeaders: true, legacyHeaders: false }));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60e3, max: 60, standardHeaders: true, legacyHeaders: false }));
  app.use('/api/ai', rateLimit({ windowMs: 60e3, max: 20, standardHeaders: true, legacyHeaders: false }));
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
  const health = (_req: any, res: any) => ok(res, { status: 'ok', service: 'test-hub-api', database: mongoReady() ? 'mongodb' : 'in-memory-demo', time: new Date().toISOString() });
  app.get('/health', health);
  app.get('/api/health', health);
  app.get('/api/openapi.json', (_req, res) => res.json(openApi()));
  app.get('/api/docs', (_req, res) => { res.type('html').send(`<!doctype html><title>Test Hub API</title><body style="font-family:system-ui;max-width:760px;margin:40px auto;padding:0 16px"><h1>Test Hub API</h1><p>OpenAPI specification: <a href="/api/openapi.json">/api/openapi.json</a>. Import it into Swagger UI, Postman or Insomnia.</p><p>Health: <a href="/health">/health</a></p></body>`); });
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api', catalogRouter);
  app.use('/api', examRouter);
  app.use('/api', paymentsRouter);
  app.use((_req, res) => fail(res, 404, 'Route not found.'));
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err?.name === 'ZodError') return fail(res, 422, 'Validation failed.', err.issues);
    if (err?.code === 'LIMIT_FILE_SIZE') return fail(res, 413, 'File is too large.');
    console.error(err);
    return fail(res, err?.status || 500, err?.status ? err.message : 'Something went wrong. Please try again.');
  });
  return app;
}
function openApi() {
  const paths: Record<string, any> = {};
  const groups: Record<string, string[]> = {
    auth: ['POST /auth/register', 'POST /auth/login', 'POST /auth/refresh', 'POST /auth/logout', 'GET /auth/me', 'POST /auth/forgot-password', 'POST /auth/reset-password', 'POST /auth/verify-email'],
    catalog: ['GET /jobs', 'GET /jobs/{slug}', 'GET /departments', 'GET /testing-authorities', 'GET /subjects', 'GET /subjects/{slug}', 'GET /topics', 'GET /mcqs', 'GET /past-papers', 'GET /past-papers/{slug}', 'GET /current-affairs', 'GET /articles', 'GET /mock-tests', 'GET /search'],
    exam: ['POST /guess-papers/generate', 'GET /guess-papers', 'POST /syllabus/analyze', 'POST /test-sessions', 'PATCH /test-sessions/{id}/answers', 'POST /test-sessions/{id}/submit', 'GET /test-attempts', 'POST /typing/attempts', 'GET /typing/history', 'GET /typing/leaderboard', 'GET /dashboard'],
    payments: ['GET /payments/config', 'POST /orders', 'GET /orders', 'GET /orders/{id}', 'GET /guess-papers/{jobSlug}/access', 'POST /payments/jazzcash/return', 'POST /payments/jazzcash/ipn', 'POST /payments/test/complete'],
    ai: ['GET /ai/status', 'POST /ai/assistant', 'POST /ai/study-plan'],
    admin: ['GET /admin/metrics', 'GET /admin/users', 'GET /admin/{collection}', 'POST /admin/{collection}', 'PATCH /admin/{collection}/{id}', 'DELETE /admin/{collection}/{id}', 'POST /admin/mcqs/import', 'POST /admin/past-papers/upload', 'GET /admin/ads', 'PUT /admin/ads', 'GET /admin/analytics', 'GET /admin/audit-logs'],
  };
  for (const [tag, routes] of Object.entries(groups)) for (const r of routes) {
    const [method, p] = r.split(' ');
    paths[p] = paths[p] || {};
    paths[p][method.toLowerCase()] = { tags: [tag], summary: r, responses: { '200': { description: 'Success envelope { success, data }' }, '4xx': { description: 'Error envelope { success:false, error }' } } };
  }
  return { openapi: '3.0.3', info: { title: 'Test Hub API', version: '1.0.0', description: 'REST API. Auth: Bearer access token (15m) + rotating refresh token (30d).' }, servers: [{ url: '/api' }], paths };
}
