import { Router } from 'express';
import { list, get, insert, remove } from '../store';
import { ok, fail, wrap, auth, pagination, pageResult } from '../services/core';
import { TYPING_PASSAGES } from '@testhub/shared';

export const catalogRouter = Router();
const published = (items: any[]) => items.filter(i => !i.status || i.status === 'published');
async function collectionPage(req: any, res: any, coll: any, where: any = {}, searchFields?: string[]) {
  const { page, limit } = pagination(req);
  let items = published(await list(coll, { where, search: req.query.q, searchFields }));
  return ok(res, pageResult(items, page, limit));
}
catalogRouter.get('/testing-authorities', wrap((req, res) => collectionPage(req, res, 'authorities', {}, ['name', 'shortName', 'description'])));
catalogRouter.get('/departments', wrap((req, res) => collectionPage(req, res, 'departments', {}, ['name', 'description'])));
catalogRouter.get('/subjects', wrap((req, res) => collectionPage(req, res, 'subjects', {}, ['name', 'description'])));
catalogRouter.get('/subjects/:slug', wrap(async (req, res) => {
  const subject = await get('subjects', req.params.slug);
  if (!subject || (subject.status && subject.status !== 'published')) return fail(res, 404, 'Subject not found.');
  const mcqs = published(await list('mcqs', { where: { subjectSlug: subject.slug } }));
  const related = published(await list('subjects')).filter(s => s.slug !== subject.slug).slice(0, 4);
  return ok(res, { ...subject, mcqCount: mcqs.length, related });
}));
catalogRouter.get('/topics', wrap((req, res) => collectionPage(req, res, 'topics', req.query.subject ? { subjectSlug: req.query.subject } : {}, ['name'])));
catalogRouter.get('/jobs', wrap(async (req, res) => {
  const where: any = {};
  if (req.query.authority) where.authoritySlug = req.query.authority;
  if (req.query.department) where.departmentSlug = req.query.department;
  return collectionPage(req, res, 'jobs', where, ['title', 'overview']);
}));
catalogRouter.get('/jobs/:slug', wrap(async (req, res) => {
  // Supports /jobs/ppsc and /jobs/nccia style authority landing slugs too.
  const job = await get('jobs', req.params.slug);
  if (job && (!job.status || job.status === 'published')) {
    const [authority, department, papers, related] = await Promise.all([
      get('authorities', job.authoritySlug), get('departments', job.departmentSlug),
      list('pastPapers', { where: { jobSlug: job.slug, status: 'published' } }),
      list('jobs', { where: { departmentSlug: job.departmentSlug } })]);
    return ok(res, { type: 'job', ...job, authority, department, pastPapers: papers, relatedJobs: published(related).filter(j => j.slug !== job.slug) });
  }
  const authority = await get('authorities', req.params.slug);
  if (authority && (!authority.status || authority.status === 'published')) return ok(res, { type: 'authority', ...authority, jobs: published(await list('jobs', { where: { authoritySlug: authority.slug } })) });
  const department = await get('departments', req.params.slug);
  if (department && (!department.status || department.status === 'published')) return ok(res, { type: 'department', ...department, jobs: published(await list('jobs', { where: { departmentSlug: department.slug } })) });
  return fail(res, 404, 'Job, authority or department not found.');
}));
catalogRouter.get('/mcqs', wrap(async (req, res) => {
  const where: any = {};
  if (req.query.subject) where.subjectSlug = req.query.subject;
  if (req.query.topic) where.topic = req.query.topic;
  if (req.query.difficulty) where.difficulty = req.query.difficulty;
  return collectionPage(req, res, 'mcqs', where, ['question', 'explanation', 'topic']);
}));
catalogRouter.get('/past-papers', wrap(async (req, res) => {
  const where: any = {};
  for (const [q, f] of [['authority', 'authoritySlug'], ['department', 'departmentSlug'], ['post', 'jobSlug'], ['year', 'year'], ['subject', 'subjectSlug']] as const)
    if (req.query[q]) where[f] = req.query[q];
  let items = published(await list('pastPapers', { where, search: req.query.q, searchFields: ['title', 'description'], sortDesc: 'year' }));
  if (req.query.solved !== undefined) items = items.filter(i => String(Boolean(i.solved)) === String(req.query.solved));
  if (req.query.verified !== undefined) items = items.filter(i => String(Boolean(i.verified)) === String(req.query.verified));
  if (req.query.format) items = items.filter(i => i.format === req.query.format);
  const { page, limit } = pagination(req);
  return ok(res, pageResult(items, page, limit));
}));
catalogRouter.get('/past-papers/:slug', wrap(async (req, res) => {
  const paper = await get('pastPapers', req.params.slug);
  if (!paper || paper.status !== 'published') return fail(res, 404, 'Past paper not found.');
  return ok(res, paper);
}));
catalogRouter.get('/current-affairs', wrap((req, res) => collectionPage(req, res, 'currentAffairs', {}, ['title', 'body'])));
catalogRouter.get('/articles', wrap((req, res) => collectionPage(req, res, 'articles', req.query.category ? { category: req.query.category } : {}, ['title', 'body'])));
catalogRouter.get('/articles/:slug', wrap(async (req, res) => {
  const a = await get('articles', req.params.slug);
  return a && a.status === 'published' ? ok(res, a) : fail(res, 404, 'Article not found.');
}));
catalogRouter.get('/mock-tests', wrap((req, res) => collectionPage(req, res, 'mockTests', req.query.job ? { jobSlug: req.query.job } : {}, ['title'])));
catalogRouter.get('/typing/passages', wrap(async (req, res) => {
  const lang = req.query.language === 'urdu' ? 'urdu' : 'english';
  return ok(res, TYPING_PASSAGES[lang]);
}));
catalogRouter.get('/search', wrap(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return ok(res, { query: q, results: {} });
  const [jobs, departments, authorities, subjects, topics, papers, mcqs, articles] = await Promise.all([
    list('jobs', { search: q, searchFields: ['title', 'overview'] }), list('departments', { search: q, searchFields: ['name'] }),
    list('authorities', { search: q, searchFields: ['name', 'shortName'] }), list('subjects', { search: q, searchFields: ['name', 'description'] }),
    list('topics', { search: q, searchFields: ['name'] }), list('pastPapers', { search: q, searchFields: ['title', 'description'] }),
    list('mcqs', { search: q, searchFields: ['question', 'topic'] }), list('articles', { search: q, searchFields: ['title', 'body'] })]);
  const cap = (a: any[]) => published(a).slice(0, 10);
  return ok(res, { query: q, results: { jobs: cap(jobs), departments: cap(departments), authorities: cap(authorities), subjects: cap(subjects), topics: cap(topics), pastPapers: cap(papers), mcqs: cap(mcqs), articles: cap(articles) } });
}));
catalogRouter.get('/bookmarks', auth(), wrap(async (req: any, res) => {
  const marks = await list('bookmarks', { where: { userId: req.user.sub } });
  const mcqs = await list('mcqs');
  return ok(res, marks.map(m => ({ ...m, mcq: mcqs.find(q => q.id === m.mcqId) || null })));
}));
catalogRouter.post('/bookmarks', auth(), wrap(async (req: any, res) => {
  const mcqId = String(req.body?.mcqId || '');
  if (!(await get('mcqs', mcqId))) return fail(res, 404, 'MCQ not found.');
  const existing = (await list('bookmarks', { where: { userId: req.user.sub, mcqId } }))[0];
  if (existing) return ok(res, existing);
  return ok(res, await insert('bookmarks', { userId: req.user.sub, mcqId, status: 'active' }), 201);
}));
catalogRouter.delete('/bookmarks/:id', auth(), wrap(async (req: any, res) => {
  const mark = await get('bookmarks', req.params.id);
  if (!mark || mark.userId !== req.user.sub) return fail(res, 404, 'Bookmark not found.');
  await remove('bookmarks', mark.id);
  return ok(res, { removed: true });
}));
catalogRouter.get('/notifications', auth(), wrap(async (req: any, res) => ok(res, await list('notifications', { where: { userId: req.user.sub }, sortDesc: 'createdAt' }))));
catalogRouter.get('/ads/config', wrap(async (_req, res) => {
  const settings = (await list('adSettings'))[0] || { enabled: false, placements: {} };
  return ok(res, { enabled: Boolean(settings.enabled), placements: settings.placements || {}, excludeExamPages: settings.excludeExamPages !== false });
}));
catalogRouter.post('/analytics/events', wrap(async (req, res) => {
  const type = String(req.body?.type || 'pageview').slice(0, 60);
  await insert('analyticsEvents', { type, path: String(req.body?.path || '').slice(0, 300), meta: req.body?.meta || {}, status: 'recorded' });
  return ok(res, { recorded: true }, 201);
}));
