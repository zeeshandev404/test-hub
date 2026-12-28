import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { list, insert, update, uid } from '../store';

export const ok = (res: Response, data: any, status = 200) => res.status(status).json({ success: true, data });
export const fail = (res: Response, status: number, message: string, details?: any) => res.status(status).json({ success: false, error: { message, details } });
export const wrap = (fn: (req: any, res: Response) => Promise<any>) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
export const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex');
const accessSecret = () => process.env.JWT_SECRET || 'dev-only-change-me';
const refreshSecret = () => process.env.REFRESH_TOKEN_SECRET || 'dev-only-refresh-change-me';

export function publicUser(u: any) { if (!u) return null; const { passwordHash, verifyTokenHash, resetTokenHash, ...rest } = u; return rest; }
export async function issueTokens(user: any) {
  const accessToken = jwt.sign({ sub: user.id, role: user.role, email: user.email }, accessSecret(), { expiresIn: '15m' });
  const refreshToken = jwt.sign({ sub: user.id, jti: uid('rt') }, refreshSecret(), { expiresIn: '30d' });
  await insert('refreshTokens', { userId: user.id, tokenHash: hashToken(refreshToken), expiresAt: new Date(Date.now() + 30 * 864e5).toISOString(), status: 'active' });
  return { accessToken, refreshToken };
}
export async function rotateRefresh(token: string) {
  let payload: any; try { payload = jwt.verify(token, refreshSecret()); } catch { return null; }
  const rows = await list('refreshTokens', { where: { tokenHash: hashToken(token), status: 'active' } });
  if (!rows[0]) return null;
  await update('refreshTokens', rows[0].id, { status: 'rotated' }); // rotation: old token can never be reused
  const users = await list('users', { where: { id: payload.sub } });
  if (!users[0]) return null;
  return { user: users[0], tokens: await issueTokens(users[0]) };
}
export async function revokeRefresh(token: string) {
  const rows = await list('refreshTokens', { where: { tokenHash: hashToken(token) } });
  if (rows[0]) await update('refreshTokens', rows[0].id, { status: 'revoked' });
}
export function auth(required = true) {
  return (req: any, res: Response, next: NextFunction) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return required ? fail(res, 401, 'Login required.') : next();
    try { req.user = jwt.verify(token, accessSecret()); next(); }
    catch { return required ? fail(res, 401, 'Session expired. Please log in again.') : next(); }
  };
}
export const requireRole = (...roles: string[]) => (req: any, res: Response, next: NextFunction) =>
  roles.includes(req.user?.role) ? next() : fail(res, 403, 'You do not have permission for this action.');
export const pagination = (req: Request) => ({ page: Math.max(1, Number(req.query.page) || 1), limit: Math.min(100, Math.max(1, Number(req.query.limit) || 20)) });
export function pageResult<T>(items: T[], page: number, limit: number) {
  return { items: items.slice((page - 1) * limit, page * limit), pagination: { page, limit, total: items.length, pages: Math.max(1, Math.ceil(items.length / limit)) } };
}
/** Strip Mongo-operator keys from user input (NoSQL-injection guard). */
export function sanitize<T>(value: T): T {
  if (Array.isArray(value)) return value.map(sanitize) as T;
  if (value && typeof value === 'object') {
    const out: any = {};
    for (const [k, v] of Object.entries(value as any)) if (!k.startsWith('$') && !k.includes('.')) out[k] = sanitize(v);
    return out;
  }
  return value;
}
// --- Email provider abstraction (console in dev; Resend when configured) ---
export async function sendEmail(to: string, subject: string, text: string) {
  if (process.env.EMAIL_PROVIDER === 'resend' && process.env.RESEND_API_KEY) {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text }) });
    if (!r.ok) throw new Error(`Email provider error ${r.status}`);
    return { provider: 'resend' };
  }
  if (process.env.NODE_ENV === 'production') console.log(`[email:console] to=${to} subject="${subject}" (body withheld in production; configure EMAIL_PROVIDER)`);
  else console.log(`[email:console] to=${to} subject="${subject}"\n${text}`);
  return { provider: 'console' };
}
// --- Storage abstraction: local disk by default; S3/Cloudinary credentials documented, never faked ---
export async function storeFile(file: Express.Multer.File, folder = 'uploads') {
  const provider = process.env.STORAGE_PROVIDER || 'local';
  if (provider !== 'local') {
    throw Object.assign(new Error(`Storage provider "${provider}" is configured but its SDK adapter must be enabled with valid credentials before uploads. See docs/DEPLOYMENT.md.`), { status: 501 });
  }
  const dir = path.join(process.cwd(), 'uploads', folder);
  fs.mkdirSync(dir, { recursive: true });
  const safe = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  fs.writeFileSync(path.join(dir, safe), file.buffer);
  return { url: `/uploads/${folder}/${safe}`, filename: safe, size: file.size, mimeType: file.mimetype, provider };
}
