import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { list, insert, update, remove, audit } from '../store';
import { ok, fail, wrap, issueTokens, rotateRefresh, revokeRefresh, publicUser, auth, hashToken, sendEmail } from '../services/core';

export const authRouter = Router();
const creds = z.object({ email: z.string().email(), password: z.string().min(8).max(128) });
const frontend = () => (process.env.FRONTEND_URL || 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '');
async function revokeAllSessions(userId: string) {
  for (const t of await list('refreshTokens', { where: { userId, status: 'active' } }))
    await update('refreshTokens', t.id, { status: 'revoked' });
}

authRouter.post('/register', wrap(async (req, res) => {
  const body = z.object({ name: z.string().min(2).max(80) }).merge(creds).parse(req.body);
  const email = body.email.toLowerCase();
  if ((await list('users', { where: { email } }))[0]) return fail(res, 409, 'An account with this email already exists.');
  const verifyToken = crypto.randomBytes(24).toString('hex');
  const user = await insert('users', { name: body.name, email, passwordHash: await bcrypt.hash(body.password, 12), role: 'student', emailVerified: false, verifyTokenHash: hashToken(verifyToken), status: 'active', preferences: { notifications: true } });
  await sendEmail(email, 'Verify your Test Hub account', `Welcome ${body.name}. Verify your email: ${frontend()}/verify-email?token=${verifyToken}`);
  await insert('notifications', { userId: user.id, title: 'Welcome to Test Hub', body: 'Start with a subject or generate your first guess paper.', read: false, status: 'unread' });
  return ok(res, { user: publicUser(user), ...(await issueTokens(user)), message: 'Account created. A verification email has been sent.' }, 201);
}));
authRouter.post('/login', wrap(async (req, res) => {
  const body = creds.parse(req.body);
  const user = (await list('users', { where: { email: body.email.toLowerCase() } }))[0];
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash || ''))) return fail(res, 401, 'Invalid email or password.');
  if (user.status && user.status !== 'active') return fail(res, 403, 'This account is not active. Contact the site owner.');
  return ok(res, { user: publicUser(user), ...(await issueTokens(user)) });
}));
authRouter.post('/refresh', wrap(async (req, res) => {
  const token = String(req.body?.refreshToken || '');
  const rotated = token ? await rotateRefresh(token) : null;
  if (!rotated) return fail(res, 401, 'Refresh token is invalid or expired.');
  return ok(res, { user: publicUser(rotated.user), ...rotated.tokens });
}));
authRouter.post('/logout', wrap(async (req, res) => { if (req.body?.refreshToken) await revokeRefresh(String(req.body.refreshToken)); return ok(res, { loggedOut: true }); }));
authRouter.get('/me', auth(), wrap(async (req: any, res) => {
  const user = (await list('users', { where: { id: req.user.sub } }))[0];
  return user ? ok(res, publicUser(user)) : fail(res, 404, 'User not found.');
}));
authRouter.post('/verify-email', wrap(async (req, res) => {
  const hash = hashToken(String(req.body?.token || ''));
  const user = (await list('users', { where: { verifyTokenHash: hash } }))[0];
  if (!user) return fail(res, 400, 'Verification link is invalid or already used.');
  await update('users', user.id, { emailVerified: true, verifyTokenHash: '' });
  return ok(res, { verified: true });
}));
authRouter.post('/forgot-password', wrap(async (req, res) => {
  const email = String(req.body?.email || '').toLowerCase();
  const user = (await list('users', { where: { email } }))[0];
  if (user) {
    const token = crypto.randomBytes(24).toString('hex');
    await update('users', user.id, { resetTokenHash: hashToken(token), resetExpiresAt: new Date(Date.now() + 3600e3).toISOString() });
    await sendEmail(email, 'Reset your Test Hub password', `Reset your password within 1 hour: ${frontend()}/reset-password?token=${token}`);
  }
  return ok(res, { message: 'If an account exists for that email, a reset link has been sent.' }); // no account enumeration
}));
authRouter.post('/reset-password', wrap(async (req, res) => {
  const body = z.object({ token: z.string().min(10), password: z.string().min(8).max(128) }).parse(req.body);
  const user = (await list('users', { where: { resetTokenHash: hashToken(body.token) } }))[0];
  if (!user || new Date(user.resetExpiresAt || 0) < new Date()) return fail(res, 400, 'Reset link is invalid or expired.');
  await update('users', user.id, { passwordHash: await bcrypt.hash(body.password, 12), resetTokenHash: '', resetExpiresAt: '' });
  await revokeAllSessions(user.id); // a reset must kill every old session
  return ok(res, { reset: true });
}));
authRouter.get('/google', (_req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) return fail(res, 501, 'Google sign-in is not configured. Set GOOGLE_CLIENT_ID and implement the OAuth callback with your Google Cloud credentials.');
  return ok(res, { clientIdConfigured: true, note: 'Use Google Identity Services on the frontend and POST the ID token to /api/auth/google/verify.' });
});
authRouter.patch('/profile', auth(), wrap(async (req: any, res) => {
  const body = z.object({ name: z.string().min(2).max(80).optional(), preferences: z.record(z.any()).optional() }).parse(req.body);
  const user = await update('users', req.user.sub, body);
  return ok(res, publicUser(user));
}));
authRouter.post('/change-password', auth(), wrap(async (req: any, res) => {
  const body = z.object({ currentPassword: z.string(), newPassword: z.string().min(8).max(128) }).parse(req.body);
  const user = (await list('users', { where: { id: req.user.sub } }))[0];
  if (!user || !(await bcrypt.compare(body.currentPassword, user.passwordHash))) return fail(res, 401, 'Current password is incorrect.');
  await update('users', user.id, { passwordHash: await bcrypt.hash(body.newPassword, 12) });
  await revokeAllSessions(user.id);
  return ok(res, { changed: true, message: 'Password changed. Please log in again on all devices.' });
}));
authRouter.get('/export', auth(), wrap(async (req: any, res) => {
  const [user, attempts, bookmarks, typing] = await Promise.all([
    list('users', { where: { id: req.user.sub } }), list('testAttempts', { where: { userId: req.user.sub } }),
    list('bookmarks', { where: { userId: req.user.sub } }), list('typingAttempts', { where: { userId: req.user.sub } })]);
  return ok(res, { user: publicUser(user[0]), attempts, bookmarks, typing, exportedAt: new Date().toISOString() });
}));
authRouter.delete('/account', auth(), wrap(async (req: any, res) => {
  await audit(req.user.sub, 'account.delete', 'users', {});
  // Remove personal data with the account. Orders/payments are kept as financial records
  // (required for JazzCash reconciliation/refunds) but detached from the login identity.
  for (const coll of ['refreshTokens', 'bookmarks', 'notifications', 'typingAttempts', 'guessPapers', 'entitlements'] as const)
    for (const row of await list(coll, { where: { userId: req.user.sub } })) await remove(coll, row.id);
  await remove('users', req.user.sub);
  return ok(res, { deleted: true });
}));
