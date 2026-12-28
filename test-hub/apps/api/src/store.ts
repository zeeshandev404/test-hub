import mongoose from 'mongoose';
import crypto from 'crypto';
import { AUTHORITIES, DEPARTMENTS, SUBJECTS, JOBS, DEMO_MCQS } from '@testhub/shared';
import { MODELS, Collection } from './models';

export type Doc = Record<string, any>;
const memory = new Map<string, Map<string, Doc>>();
export const uid = (prefix = 'id') => `${prefix}-${crypto.randomUUID()}`;
export const mongoReady = () => mongoose.connection.readyState === 1;

function seedDocs(): Record<string, Doc[]> {
  return {
    authorities: AUTHORITIES as Doc[], departments: DEPARTMENTS as Doc[], subjects: SUBJECTS as Doc[],
    topics: SUBJECTS.flatMap(s => s.topics.map(t => ({ id: `topic-${s.slug}-${t.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, slug: t.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: t, subjectSlug: s.slug, status: 'published' }))),
    jobs: JOBS as Doc[], mcqs: DEMO_MCQS as Doc[],
    syllabi: JOBS.map(j => ({ id: `syl-${j.slug}`, jobSlug: j.slug, distribution: j.syllabus, status: 'published' })),
    roles: [
      { id: 'role-student', name: 'student', permissions: ['practice', 'bookmark', 'typing'] },
      { id: 'role-moderator', name: 'moderator', permissions: ['practice', 'content:review'] },
      { id: 'role-admin', name: 'admin', permissions: ['*'] },
    ],
    adSettings: [{ id: 'ads-main', enabled: false, placements: { homepage: '', jobs: '', subjects: '', articles: '', pastPapers: '', results: '' }, excludeExamPages: true, note: 'Set publisher/slot IDs in admin after AdSense approval. No ads render while disabled or unconfigured.' }],
    websiteSettings: [{ id: 'site-main', siteName: 'Test Hub', tagline: 'Prepare Smarter. Practice Better. Achieve More.', contactEmail: '' }],
    pastPapers: [], currentAffairs: [], articles: [],
  };
}
export function seedMemory() {
  for (const [coll, docs] of Object.entries(seedDocs())) {
    if (!memory.has(coll)) memory.set(coll, new Map());
    for (const d of docs) if (!memory.get(coll)!.has(d.id)) memory.get(coll)!.set(d.id, { ...d, createdAt: new Date().toISOString() });
  }
}
export async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) { seedMemory(); console.log('[db] MONGODB_URI not set — in-memory demo store (data resets on restart).'); return 'memory'; }
  await mongoose.connect(uri);
  console.log('[db] Connected to MongoDB.');
  // Seed reference data once; never overwrite admin content.
  for (const [coll, docs] of Object.entries(seedDocs())) {
    const model = MODELS[coll]; if (!model || !docs.length) continue;
    if ((await model.countDocuments()) === 0) await model.insertMany(docs.map(d => ({ ...d })));
  }
  return 'mongo';
}
const clean = (d: any): Doc => { const o = d?.toObject ? d.toObject() : { ...d }; delete o._id; delete o.__v; return o; };
export interface ListOpts { where?: Record<string, any>; search?: string; searchFields?: string[]; limit?: number; offset?: number; sortDesc?: string }
export async function list(coll: Collection, opts: ListOpts = {}): Promise<Doc[]> {
  if (mongoReady()) {
    const q: any = { ...(opts.where || {}) };
    if (opts.search && opts.searchFields?.length) q.$or = opts.searchFields.map(f => ({ [f]: { $regex: escapeRe(opts.search!), $options: 'i' } }));
    let cursor = MODELS[coll].find(q).lean();
    if (opts.sortDesc) cursor = cursor.sort({ [opts.sortDesc]: -1 } as any);
    if (opts.offset) cursor = cursor.skip(opts.offset);
    if (opts.limit) cursor = cursor.limit(opts.limit);
    return (await cursor).map(clean);
  }
  seedMemory();
  let items = [...(memory.get(coll)?.values() || [])];
  if (opts.where) items = items.filter(d => Object.entries(opts.where!).every(([k, v]) => v === undefined || String(d[k]) === String(v)));
  if (opts.search) { const q = opts.search.toLowerCase(); const fields = opts.searchFields || ['name', 'title', 'question', 'description']; items = items.filter(d => fields.some(f => String(d[f] || '').toLowerCase().includes(q))); }
  if (opts.sortDesc) items.sort((a, b) => String(b[opts.sortDesc!] || '').localeCompare(String(a[opts.sortDesc!] || '')));
  if (opts.offset) items = items.slice(opts.offset);
  if (opts.limit) items = items.slice(0, opts.limit);
  return items.map(clean);
}
export const count = async (coll: Collection, where?: Record<string, any>) => (await list(coll, { where })).length;
export async function get(coll: Collection, idOrSlug: string): Promise<Doc | null> {
  const byId = await list(coll, { where: { id: idOrSlug }, limit: 1 });
  if (byId[0]) return byId[0];
  const bySlug = await list(coll, { where: { slug: idOrSlug }, limit: 1 });
  return bySlug[0] || null;
}
export async function insert(coll: Collection, doc: Doc): Promise<Doc> {
  const full = { id: doc.id || uid(coll.replace(/s$/, '')), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...doc };
  if (mongoReady()) return clean(await MODELS[coll].create(full));
  seedMemory(); if (!memory.has(coll)) memory.set(coll, new Map());
  memory.get(coll)!.set(full.id, full); return clean(full);
}
export async function update(coll: Collection, id: string, patch: Doc): Promise<Doc | null> {
  const existing = await get(coll, id); if (!existing) return null;
  const next = { ...existing, ...patch, id: existing.id, updatedAt: new Date().toISOString() };
  if (mongoReady()) { await MODELS[coll].updateOne({ id: existing.id }, { $set: next }); return next; }
  memory.get(coll)!.set(existing.id, next); return clean(next);
}
export async function remove(coll: Collection, id: string): Promise<boolean> {
  const existing = await get(coll, id); if (!existing) return false;
  if (mongoReady()) { await MODELS[coll].deleteOne({ id: existing.id }); return true; }
  return memory.get(coll)?.delete(existing.id) || false;
}
export const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export async function audit(actorId: string, action: string, entity: string, detail?: any) {
  try { await insert('auditLogs', { actorId, action, entity, detail }); } catch { /* audit must never break the request */ }
}
