import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { createApp } from './app';
import { connectDb, list, insert } from './store';

async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL, password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  if ((await list('users', { where: { email: email.toLowerCase() } }))[0]) return;
  await insert('users', { name: process.env.ADMIN_NAME || 'Administrator', email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), role: 'admin', emailVerified: true, status: 'active' });
  console.log(`[admin] Created admin account for ${email}. Remove ADMIN_PASSWORD from env after first boot.`);
}
function productionGuard() {
  if (process.env.NODE_ENV !== 'production') return;
  const problems: string[] = [];
  for (const name of ['JWT_SECRET', 'REFRESH_TOKEN_SECRET']) {
    const v = process.env[name] || '';
    if (v.length < 32 || v.includes('change-me')) problems.push(`${name} must be set to a long random value (32+ characters) in production.`);
  }
  if (problems.length) throw new Error(`Refusing to start with insecure production config:\n- ${problems.join('\n- ')}\nSee docs/PRODUCTION-SETUP.md.`);
  if (!process.env.MONGODB_URI) console.warn('[warn] MONGODB_URI is not set in production — running on the in-memory demo store. ALL data (users, orders, payments) will be lost on restart. Connect free MongoDB Atlas before taking real payments.');
  if (!process.env.FRONTEND_URL) console.warn('[warn] FRONTEND_URL is not set — CORS/email links will point at localhost.');
}
async function main() {
  productionGuard();
  await connectDb();
  await ensureAdmin();
  const port = Number(process.env.PORT) || 4000;
  createApp().listen(port, () => console.log(`[api] Test Hub API listening on http://localhost:${port} (docs: /api/docs)`));
}
main().catch(err => { console.error(err); process.exit(1); });
