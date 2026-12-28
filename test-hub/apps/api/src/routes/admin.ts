import { Router } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { slugify } from '@testhub/shared';
import { list, get, insert, update, remove, audit } from '../store';
import { COLLECTIONS } from '../models';
import { ok, fail, wrap, auth, requireRole, pagination, pageResult, publicUser, storeFile, sanitize } from '../services/core';

export const adminRouter = Router();
adminRouter.use(auth(), requireRole('admin', 'moderator'));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });
const MANAGED = ['mcqs','subjects','topics','authorities','departments','jobs','syllabi','pastPapers','mockTests','currentAffairs','articles','contentSources','notifications'] as const;

adminRouter.get('/metrics', wrap(async (_req, res) => {
  const [users, mcqs, subjects, papers, attempts, events, jobs, ai, orders, payments] = await Promise.all([
    list('users'), list('mcqs'), list('subjects'), list('pastPapers'), list('testAttempts'), list('analyticsEvents'), list('jobs'), list('aiUsage'), list('orders'), list('payments')]);
  const today = new Date().toISOString().slice(0, 10);
  const byType: Record<string, number> = {}; events.forEach(e => { byType[e.type] = (byType[e.type] || 0) + 1; });
  const ad = (await list('adSettings'))[0];
  return ok(res, {
    totalUsers: users.length, newRegistrationsToday: users.filter(u => String(u.createdAt || '').startsWith(today)).length,
    totalMcqs: mcqs.length, totalSubjects: subjects.length, totalJobs: jobs.length,
    totalPastPapers: papers.length, publishedPapers: papers.filter(p => p.status === 'published').length,
    totalTestAttempts: attempts.length, contentReviewQueue: mcqs.filter(m => m.verificationStatus !== 'verified').length,
    adsEnabled: Boolean(ad?.enabled), aiRequests: ai.length, eventsByType: byType,
    totalOrders: orders.length, paidOrders: orders.filter(o => o.status === 'paid').length,
    revenueRupees: orders.filter(o => o.status === 'paid').reduce((sum, o) => sum + (o.amountPaisa || 0), 0) / 100,
    successfulPayments: payments.filter(p => p.status === 'success').length,
    note: 'All figures are counted live from the database. No fabricated analytics.',
  });
}));
adminRouter.get('/users', requireRole('admin'), wrap(async (req, res) => {
  const { page, limit } = pagination(req);
  return ok(res, pageResult((await list('users', { search: req.query.q, searchFields: ['name', 'email'] })).map(publicUser), page, limit));
}));
adminRouter.patch('/users/:id/role', requireRole('admin'), wrap(async (req: any, res) => {
  if (!['student', 'moderator', 'admin'].includes(req.body?.role)) return fail(res, 422, 'Invalid role.');
  const user = await update('users', req.params.id, { role: req.body.role });
  if (!user) return fail(res, 404, 'User not found.');
  await audit(req.user.sub, 'user.role', 'users', { userId: user.id, role: req.body.role });
  return ok(res, publicUser(user));
}));
// Generic content management for every managed collection (admin configures content without code changes).
for (const coll of MANAGED) {
  adminRouter.get(`/${coll}`, wrap(async (req, res) => {
    const { page, limit } = pagination(req);
    return ok(res, pageResult(await list(coll as any, { search: req.query.q, searchFields: ['name', 'title', 'question', 'description'] }), page, limit));
  }));
  adminRouter.post(`/${coll}`, wrap(async (req: any, res) => {
    const body = sanitize(req.body || {});
    if (!body.slug && (body.name || body.title)) body.slug = slugify(body.name || body.title);
    const doc = await insert(coll as any, { status: 'draft', ...body });
    await audit(req.user.sub, `${coll}.create`, coll, { id: doc.id });
    return ok(res, doc, 201);
  }));
  adminRouter.patch(`/${coll}/:id`, wrap(async (req: any, res) => {
    const doc = await update(coll as any, req.params.id, sanitize(req.body || {}));
    if (!doc) return fail(res, 404, 'Record not found.');
    await audit(req.user.sub, `${coll}.update`, coll, { id: doc.id });
    return ok(res, doc);
  }));
  adminRouter.delete(`/${coll}/:id`, requireRole('admin'), wrap(async (req: any, res) => {
    if (!(await remove(coll as any, req.params.id))) return fail(res, 404, 'Record not found.');
    await audit(req.user.sub, `${coll}.delete`, coll, { id: req.params.id });
    return ok(res, { deleted: true });
  }));
}
adminRouter.get('/mcqs/import/template', (_req, res) => {
  res.setHeader('Content-Type', 'text/csv'); res.setHeader('Content-Disposition', 'attachment; filename="mcq-import-template.csv"');
  res.send('question,optionA,optionB,optionC,optionD,correctAnswer,explanation,subject,topic,difficulty,language,source\n"Capital of Pakistan?","Karachi","Islamabad","Lahore","Peshawar","B","Islamabad is the capital.","Pakistan Studies","Geography","easy","en","Admin import"\n');
});
function parseRows(file: Express.Multer.File): Record<string, any>[] {
  const wb = XLSX.read(file.buffer, { type: 'buffer' });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
}
function validateMcqRow(row: Record<string, any>, index: number, existing: Set<string>) {
  const errors: string[] = [];
  const question = String(row.question || '').trim();
  const options = ['optionA', 'optionB', 'optionC', 'optionD'].map(k => String(row[k] || '').trim());
  const answerRaw = String(row.correctAnswer || '').trim().toUpperCase();
  const correctIndex = ['A', 'B', 'C', 'D'].includes(answerRaw) ? 'ABCD'.indexOf(answerRaw) : Number(answerRaw);
  if (!question) errors.push('question is required');
  if (options.some(o => !o)) errors.push('all four options are required');
  if (!(correctIndex >= 0 && correctIndex <= 3)) errors.push('correctAnswer must be A-D or 0-3');
  if (!row.subject) errors.push('subject is required');
  if (existing.has(question.toLowerCase())) errors.push('duplicate question');
  return { index, errors, doc: { question, options, correctIndex, explanation: String(row.explanation || ''), subject: String(row.subject || ''), subjectSlug: slugify(String(row.subject || '')), topic: String(row.topic || 'General'), difficulty: ['easy', 'medium', 'hard'].includes(String(row.difficulty)) ? String(row.difficulty) : 'medium', language: String(row.language || 'en'), source: String(row.source || 'Admin import'), verificationStatus: 'unverified', contentOrigin: 'import', status: 'draft' } };
}
adminRouter.post('/mcqs/import', upload.single('file'), wrap(async (req: any, res) => {
  if (!req.file) return fail(res, 422, 'Upload a CSV or Excel file.');
  if (!/\.(csv|xlsx|xls)$/i.test(req.file.originalname)) return fail(res, 422, 'Only .csv, .xlsx or .xls files are accepted.');
  const rows = parseRows(req.file);
  const existing = new Set((await list('mcqs')).map(m => String(m.question || '').toLowerCase()));
  const checked = rows.map((r, i) => validateMcqRow(r, i + 2, existing));
  const valid = checked.filter(c => !c.errors.length), invalid = checked.filter(c => c.errors.length);
  const commit = String(req.body?.commit || req.query.commit) === 'true';
  let inserted = 0;
  if (commit) { for (const v of valid) { await insert('mcqs', v.doc); inserted++; } await audit(req.user.sub, 'mcqs.import', 'mcqs', { inserted, invalid: invalid.length }); }
  return ok(res, { commit, totalRows: rows.length, validRows: valid.length, inserted, errors: invalid.map(({ index, errors }) => ({ row: index, errors })), preview: valid.slice(0, 5).map(v => v.doc) });
}));
adminRouter.post('/past-papers/upload', upload.single('file'), wrap(async (req: any, res) => {
  if (!req.file) return fail(res, 422, 'Upload a PDF past paper.');
  if (req.file.mimetype !== 'application/pdf') return fail(res, 422, 'Past papers must be PDF files.');
  const stored = await storeFile(req.file, 'past-papers');
  const file = await insert('files', { ...stored, originalName: req.file.originalname, status: 'stored' });
  const body = sanitize(req.body || {});
  const paper = await insert('pastPapers', {
    title: body.title || req.file.originalname.replace(/\.pdf$/i, ''), slug: slugify(body.title || req.file.originalname),
    authoritySlug: body.authoritySlug || '', departmentSlug: body.departmentSlug || '', jobSlug: body.jobSlug || '',
    subjectSlug: body.subjectSlug || '', year: Number(body.year) || null, description: body.description || '',
    sourceUrl: body.sourceUrl || '', answerKey: body.answerKey || '', solved: body.solved === 'true',
    verified: body.verified === 'true', format: 'pdf', fileId: file.id, pdfUrl: stored.url, status: 'draft',
  });
  await audit(req.user.sub, 'pastPapers.upload', 'pastPapers', { id: paper.id });
  return ok(res, paper, 201);
}));
// Sales are read-only in admin: orders/payments/entitlements change only via verified callbacks.
for (const coll of ['orders', 'payments', 'entitlements'] as const) {
  adminRouter.get(`/${coll}`, requireRole('admin'), wrap(async (req, res) => {
    const { page, limit } = pagination(req);
    const rows = (await list(coll, { sortDesc: 'createdAt' })).map(({ rawResponse, ...r }: any) => r);
    return ok(res, pageResult(rows, page, limit));
  }));
}
adminRouter.get('/ads', wrap(async (_req, res) => ok(res, (await list('adSettings'))[0] || { enabled: false, placements: {} })));
adminRouter.put('/ads', requireRole('admin'), wrap(async (req: any, res) => {
  const current = (await list('adSettings'))[0];
  const next = { enabled: Boolean(req.body?.enabled), placements: sanitize(req.body?.placements || {}), excludeExamPages: req.body?.excludeExamPages !== false };
  const saved = current ? await update('adSettings', current.id, next) : await insert('adSettings', { id: 'ads-main', ...next });
  await audit(req.user.sub, 'ads.update', 'adSettings', next);
  return ok(res, saved);
}));
adminRouter.get('/settings', wrap(async (_req, res) => ok(res, (await list('websiteSettings'))[0] || {})));
adminRouter.put('/settings', requireRole('admin'), wrap(async (req: any, res) => {
  const current = (await list('websiteSettings'))[0];
  const saved = current ? await update('websiteSettings', current.id, sanitize(req.body || {})) : await insert('websiteSettings', { id: 'site-main', ...sanitize(req.body || {}) });
  return ok(res, saved);
}));
adminRouter.get('/analytics', wrap(async (_req, res) => {
  const events = await list('analyticsEvents');
  const byType: Record<string, number> = {}, byPath: Record<string, number> = {}, byDay: Record<string, number> = {};
  for (const e of events) { byType[e.type] = (byType[e.type] || 0) + 1; if (e.path) byPath[e.path] = (byPath[e.path] || 0) + 1; const d = String(e.createdAt || '').slice(0, 10); byDay[d] = (byDay[d] || 0) + 1; }
  return ok(res, { totalEvents: events.length, byType, topPages: Object.entries(byPath).sort((a, b) => b[1] - a[1]).slice(0, 10), byDay });
}));
adminRouter.get('/audit-logs', requireRole('admin'), wrap(async (req, res) => {
  const { page, limit } = pagination(req);
  return ok(res, pageResult(await list('auditLogs', { sortDesc: 'createdAt' }), page, limit));
}));
export { COLLECTIONS };
