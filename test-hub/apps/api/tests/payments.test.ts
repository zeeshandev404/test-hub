import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { seedMemory, list } from '../src/store';
import { secureHash, verifySecureHash, GUESS_PAPER_PRICE_PAISA } from '../src/services/jazzcash';

const app = createApp();
const SALT = 'test-integrity-salt';
let seq = 0;
async function registerStudent() {
  const email = `buyer-${Date.now()}-${seq++}@example.com`;
  const reg = await request(app).post('/api/auth/register').send({ name: 'Buyer', email, password: 'password123' });
  expect(reg.status).toBe(201);
  return reg.body.data.accessToken as string;
}
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
function jazzCashResponse(order: any, code: string, amount = GUESS_PAPER_PRICE_PAISA) {
  const fields: Record<string, string> = {
    pp_MerchantID: 'MC-TEST', pp_TxnRefNo: order.txnRefNo, pp_Amount: String(amount),
    pp_TxnCurrency: 'PKR', pp_ResponseCode: code,
    pp_ResponseMessage: code === '000' ? 'Transaction Successful' : 'Transaction Failed',
    ppmpf_1: order.id,
  };
  fields.pp_SecureHash = secureHash(fields, SALT);
  return fields;
}

beforeAll(() => {
  seedMemory();
  process.env.JAZZCASH_MERCHANT_ID = 'MC-TEST';
  process.env.JAZZCASH_PASSWORD = 'test-password';
  process.env.JAZZCASH_INTEGRITY_SALT = SALT;
  process.env.JAZZCASH_ENV = 'sandbox';
  process.env.FRONTEND_URL = 'http://localhost:3000';
  delete process.env.PAYMENTS_TEST_MODE;
});
afterAll(() => {
  delete process.env.JAZZCASH_MERCHANT_ID; delete process.env.JAZZCASH_PASSWORD;
  delete process.env.JAZZCASH_INTEGRITY_SALT; delete process.env.JAZZCASH_ENV;
  delete process.env.PAYMENTS_TEST_MODE;
});

describe('JazzCash secure hash', () => {
  it('signs sorted non-empty pp fields and verifies; tampering fails', () => {
    const fields = { pp_B: '2', pp_A: '1', pp_Empty: '', pp_SecureHash: 'ignored' };
    const hash = secureHash(fields, SALT);
    expect(verifySecureHash({ ...fields, pp_SecureHash: hash }, SALT)).toBe(true);
    expect(verifySecureHash({ ...fields, pp_A: '999', pp_SecureHash: hash }, SALT)).toBe(false);
    expect(verifySecureHash({ ...fields, pp_SecureHash: '' }, SALT)).toBe(false);
  });
});

describe('Rs. 100 guess paper payments', () => {
  it('reports price/config and limits unpaid users to a 5-question preview without answers', async () => {
    const cfg = await request(app).get('/api/payments/config');
    expect(cfg.body.data).toMatchObject({ priceRupees: 100, pricePaisa: 10000, configured: true, previewQuestions: 5 });
    const token = await registerStudent();
    const preview = await request(app).post('/api/guess-papers/generate').set(auth(token))
      .send({ mode: 'job', jobSlug: 'nccia-inspector', totalQuestions: 25, durationMinutes: 30 });
    expect(preview.status).toBe(200);
    expect(preview.body.data.locked).toBe(true);
    expect(preview.body.data.questions).toHaveLength(5);
    expect(JSON.stringify(preview.body.data.questions)).not.toContain('correctIndex');
    expect(preview.body.data.disclaimer).toContain('not a leaked paper');
    const access = await request(app).get('/api/guess-papers/nccia-inspector/access').set(auth(token));
    expect(access.body.data.entitled).toBe(false);
    expect((await request(app).post('/api/orders').send({ jobSlug: 'nccia-inspector' })).status).toBe(401);
  });

  it('creates a signed JazzCash order, unlocks on verified callback, and is idempotent', async () => {
    const token = await registerStudent();
    const created = await request(app).post('/api/orders').set(auth(token)).send({ jobSlug: 'nccia-inspector', totalQuestions: 25 });
    expect(created.status).toBe(201);
    const { order, jazzcash } = created.body.data;
    expect(order).toMatchObject({ status: 'pending', amountPaisa: 10000, amountRupees: 100 });
    expect(jazzcash.actionUrl).toContain('sandbox.jazzcash.com.pk');
    expect(jazzcash.fields.pp_Amount).toBe('10000');
    expect(jazzcash.fields.pp_TxnRefNo).toBe(order.txnRefNo);
    expect(verifySecureHash(jazzcash.fields, SALT)).toBe(true);

    const callback = jazzCashResponse(order, '000');
    const ipn = await request(app).post('/api/payments/jazzcash/ipn').send(callback);
    expect(ipn.status).toBe(200);
    expect(ipn.body.data).toMatchObject({ outcome: 'paid', alreadyPaid: false });
    const duplicate = await request(app).post('/api/payments/jazzcash/ipn').send(callback);
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.data.alreadyPaid).toBe(true);
    const entitlements = (await list('entitlements')).filter(e => e.jobSlug === 'nccia-inspector' && e.orderId === order.id);
    expect(entitlements).toHaveLength(1);

    const full = await request(app).post('/api/guess-papers/generate').set(auth(token))
      .send({ mode: 'job', jobSlug: 'nccia-inspector', totalQuestions: 25, durationMinutes: 30 });
    expect(full.body.data.locked).toBe(false);
    expect(full.body.data.questions.length).toBeGreaterThan(5);
    expect(full.body.data.questions[0]).toHaveProperty('correctIndex');
    const again = await request(app).post('/api/orders').set(auth(token)).send({ jobSlug: 'nccia-inspector' });
    expect(again.body.data.alreadyEntitled).toBe(true);
  });

  it('redirects the browser return to the payment result page', async () => {
    const token = await registerStudent();
    const created = await request(app).post('/api/orders').set(auth(token)).send({ jobSlug: 'fpsc-assistant' }).catch(() => null);
    const order = created?.body?.data?.order;
    if (!order) { // job slug may differ in seed data; use a known one
      const fallback = await request(app).post('/api/orders').set(auth(token)).send({ jobSlug: 'nccia-inspector' });
      expect(fallback.status).toBe(201);
      const res = await request(app).post('/api/payments/jazzcash/return').type('form')
        .send(jazzCashResponse(fallback.body.data.order, '000')).redirects(0);
      expect(res.status).toBe(302);
      expect(res.headers.location).toContain('/payment-result?status=success');
      return;
    }
    const res = await request(app).post('/api/payments/jazzcash/return').type('form')
      .send(jazzCashResponse(order, '000')).redirects(0);
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('/payment-result?status=success');
  });

  it('rejects bad hashes and amount mismatches, and records failed payments without unlocking', async () => {
    const token = await registerStudent();
    const created = await request(app).post('/api/orders').set(auth(token)).send({ jobSlug: 'nccia-inspector' });
    const order = created.body.data.order;
    const badHash = { ...jazzCashResponse(order, '000'), pp_SecureHash: 'DEADBEEF' };
    expect((await request(app).post('/api/payments/jazzcash/ipn').send(badHash)).status).toBe(400);
    expect((await request(app).post('/api/payments/jazzcash/ipn').send(jazzCashResponse(order, '000', 100))).status).toBe(400);
    const failed = await request(app).post('/api/payments/jazzcash/ipn').send(jazzCashResponse(order, '124'));
    expect(failed.body.data.outcome).toBe('failed');
    const access = await request(app).get('/api/guess-papers/nccia-inspector/access').set(auth(token));
    expect(access.body.data.entitled).toBe(false);
    const mine = await request(app).get(`/api/orders/${order.id}`).set(auth(token));
    expect(mine.body.data.status).toBe('failed');
  });

  it('reports payments as not configured instead of faking success, and test mode is env-gated', async () => {
    const token = await registerStudent();
    delete process.env.JAZZCASH_MERCHANT_ID; delete process.env.JAZZCASH_PASSWORD; delete process.env.JAZZCASH_INTEGRITY_SALT;
    try {
      const cfg = await request(app).get('/api/payments/config');
      expect(cfg.body.data.configured).toBe(false);
      const created = await request(app).post('/api/orders').set(auth(token)).send({ jobSlug: 'nccia-inspector' });
      expect(created.status).toBe(503);
      expect(created.body.error.message).toContain('not configured');
      expect((await request(app).post('/api/payments/test/complete').set(auth(token)).send({ orderId: 'x' })).status).toBe(403);

      process.env.PAYMENTS_TEST_MODE = 'true';
      const testOrder = await request(app).post('/api/orders').set(auth(token)).send({ jobSlug: 'nccia-inspector' });
      expect(testOrder.status).toBe(201);
      expect(testOrder.body.data.testMode).toBe(true);
      const completed = await request(app).post('/api/payments/test/complete').set(auth(token)).send({ orderId: testOrder.body.data.order.id });
      expect(completed.body.data.entitled).toBe(true);
    } finally {
      delete process.env.PAYMENTS_TEST_MODE;
      process.env.JAZZCASH_MERCHANT_ID = 'MC-TEST';
      process.env.JAZZCASH_PASSWORD = 'test-password';
      process.env.JAZZCASH_INTEGRITY_SALT = SALT;
    }
  });
});
