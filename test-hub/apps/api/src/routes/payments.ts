import { Router } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { list, get, insert, update, audit } from '../store';
import { ok, fail, wrap, auth } from '../services/core';
import { GUESS_PAPER_PRODUCT, findEntitlement, fulfilOrder } from '../services/access';
import {
  GUESS_PAPER_PRICE_PAISA, GUESS_PAPER_PRICE_RUPEES, PREVIEW_QUESTIONS,
  jazzCashConfig, paymentsConfigured, paymentsTestMode, buildCheckoutFields, verifySecureHash,
} from '../services/jazzcash';

export const paymentsRouter = Router();
const frontendUrl = () => (process.env.FRONTEND_URL || 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '');
const publicOrder = (o: any) => o && ({
  id: o.id, jobSlug: o.jobSlug, jobTitle: o.jobTitle, product: o.product, status: o.status,
  amountPaisa: o.amountPaisa, amountRupees: o.amountPaisa / 100, currency: o.currency,
  txnRefNo: o.txnRefNo, createdAt: o.createdAt, paidAt: o.paidAt || null,
});

paymentsRouter.get('/payments/config', (_req, res) => ok(res, {
  provider: 'jazzcash', product: GUESS_PAPER_PRODUCT,
  pricePaisa: GUESS_PAPER_PRICE_PAISA, priceRupees: GUESS_PAPER_PRICE_RUPEES,
  previewQuestions: PREVIEW_QUESTIONS,
  configured: paymentsConfigured(), testMode: paymentsTestMode(),
  environment: jazzCashConfig()?.env || null,
  message: paymentsConfigured()
    ? 'Pay with JazzCash to unlock the full guess paper.'
    : paymentsTestMode()
      ? 'Payments test mode is on (local only). No real money moves.'
      : 'Online payments are not configured yet. The free preview is available.',
}));

paymentsRouter.get('/guess-papers/:jobSlug/access', auth(), wrap(async (req: any, res) => {
  const entitlement = await findEntitlement(req.user.sub, req.params.jobSlug);
  return ok(res, { jobSlug: req.params.jobSlug, entitled: Boolean(entitlement), priceRupees: GUESS_PAPER_PRICE_RUPEES });
}));

// Create an order for one job's guess paper (Rs. 100) and return the signed JazzCash form
// fields for the browser to POST to JazzCash's hosted checkout page.
paymentsRouter.post('/orders', auth(), wrap(async (req: any, res) => {
  const body = z.object({
    jobSlug: z.string().min(1),
    totalQuestions: z.number().int().min(5).max(200).default(50),
    durationMinutes: z.number().int().min(5).max(300).default(60),
    difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']).default('mixed'),
  }).parse(req.body);
  const job = await get('jobs', body.jobSlug);
  if (!job) return fail(res, 404, 'Job not found.');
  const existing = await findEntitlement(req.user.sub, body.jobSlug);
  if (existing) return ok(res, { alreadyEntitled: true, jobSlug: body.jobSlug, message: 'You already own this guess paper.' });
  const cfg = jazzCashConfig();
  if (!cfg && !paymentsTestMode()) {
    return fail(res, 503, 'Online payments are not configured yet, so this guess paper cannot be bought right now. The free preview is available. (Site owner: set the JAZZCASH_* environment variables — see docs/PAYMENTS-JAZZCASH.md.)');
  }
  const txnRefNo = `T${Date.now()}${crypto.randomInt(1000, 9999)}`;
  const order = await insert('orders', {
    userId: req.user.sub, jobSlug: body.jobSlug, jobTitle: job.title, product: GUESS_PAPER_PRODUCT,
    amountPaisa: GUESS_PAPER_PRICE_PAISA, currency: 'PKR', txnRefNo, status: 'pending',
    totalQuestions: body.totalQuestions, durationMinutes: body.durationMinutes, difficulty: body.difficulty,
  });
  await insert('payments', {
    orderId: order.id, userId: req.user.sub, txnRefNo, provider: cfg ? 'jazzcash' : 'test',
    amountPaisa: GUESS_PAPER_PRICE_PAISA, currency: 'PKR', status: 'initiated',
    environment: cfg?.env || 'test',
  });
  await audit(req.user.sub, 'order.create', 'orders', { orderId: order.id, jobSlug: body.jobSlug, amountPaisa: GUESS_PAPER_PRICE_PAISA });
  if (!cfg) return ok(res, { order: publicOrder(order), testMode: true, message: 'Test mode: confirm this order with POST /payments/test/complete. No real money moves.' }, 201);
  return ok(res, {
    order: publicOrder(order),
    jazzcash: { actionUrl: cfg.actionUrl, method: 'POST', fields: buildCheckoutFields(cfg, { id: order.id, txnRefNo, amountPaisa: GUESS_PAPER_PRICE_PAISA, jobTitle: job.title }) },
  }, 201);
}));

paymentsRouter.get('/orders', auth(), wrap(async (req: any, res) =>
  ok(res, (await list('orders', { where: { userId: req.user.sub }, sortDesc: 'createdAt' })).map(publicOrder))));
paymentsRouter.get('/orders/:id', auth(), wrap(async (req: any, res) => {
  const order = await get('orders', req.params.id);
  if (!order || order.userId !== req.user.sub) return fail(res, 404, 'Order not found.');
  const entitlement = order.status === 'paid' ? await findEntitlement(req.user.sub, order.jobSlug) : null;
  return ok(res, { ...publicOrder(order), entitled: Boolean(entitlement) });
}));

// Local-only test completion (PAYMENTS_TEST_MODE=true, never in production — see jazzcash.ts).
paymentsRouter.post('/payments/test/complete', auth(), wrap(async (req: any, res) => {
  if (!paymentsTestMode()) return fail(res, 403, 'Payments test mode is off.');
  const orderId = String(req.body?.orderId || '');
  const order = await get('orders', orderId);
  if (!order || order.userId !== req.user.sub) return fail(res, 404, 'Order not found.');
  const result = await fulfilOrder(order, { provider: 'test', responseCode: 'TEST', responseMessage: 'Completed via local test mode. No real money moved.' });
  return ok(res, { order: publicOrder(result.order), entitled: true, alreadyPaid: result.alreadyPaid, testMode: true });
}));

// JazzCash posts the result back here (browser return) and may also call it server-to-server.
// We trust nothing until the secure hash, transaction reference and amount all match our order.
async function handleJazzCashCallback(fields: Record<string, any>) {
  delete fields.pp_Password; // never persist credentials, even if a callback echoes them
  const cfg = jazzCashConfig();
  if (!cfg) return { outcome: 'not-configured' as const, order: null as any };
  if (!verifySecureHash(fields, cfg.integritySalt)) return { outcome: 'invalid-hash' as const, order: null as any };
  const txnRefNo = String(fields.pp_TxnRefNo || '');
  const orders = await list('orders', { where: { txnRefNo } });
  const order = orders[0] || (fields.ppmpf_1 ? await get('orders', String(fields.ppmpf_1)) : null);
  if (!order || order.txnRefNo !== txnRefNo) return { outcome: 'unknown-order' as const, order: null as any };
  if (Number(fields.pp_Amount) !== order.amountPaisa) return { outcome: 'amount-mismatch' as const, order };
  const responseCode = String(fields.pp_ResponseCode || '');
  if (responseCode === '000') {
    const result = await fulfilOrder(order, {
      provider: 'jazzcash', responseCode, responseMessage: String(fields.pp_ResponseMessage || ''),
      jazzCashTxnId: String(fields.pp_RetreivalReferenceNo || fields.pp_TxnId || ''), rawResponse: fields,
    });
    await audit(order.userId, 'order.paid', 'orders', { orderId: order.id, txnRefNo, alreadyPaid: result.alreadyPaid });
    return { outcome: 'paid' as const, order: result.order, alreadyPaid: result.alreadyPaid };
  }
  if (order.status !== 'paid') {
    await update('orders', order.id, { status: 'failed', failureCode: responseCode, failureMessage: String(fields.pp_ResponseMessage || '') });
    const payments = await list('payments', { where: { orderId: order.id } });
    if (payments[0]) await update('payments', payments[0].id, { status: 'failed', responseCode, responseMessage: String(fields.pp_ResponseMessage || ''), rawResponse: fields });
  }
  return { outcome: 'failed' as const, order };
}

paymentsRouter.post('/payments/jazzcash/return', wrap(async (req: any, res) => {
  const result = await handleJazzCashCallback(req.body || {});
  const status = result.outcome === 'paid' ? 'success' : result.outcome === 'failed' ? 'failed' : 'invalid';
  const params = new URLSearchParams({ status });
  if (result.order) { params.set('orderId', result.order.id); params.set('jobSlug', result.order.jobSlug); }
  return res.redirect(302, `${frontendUrl()}/payment-result?${params.toString()}`);
}));
paymentsRouter.post('/payments/jazzcash/ipn', wrap(async (req: any, res) => {
  const result = await handleJazzCashCallback(req.body || {});
  if (result.outcome === 'not-configured') return fail(res, 503, 'Payments are not configured on this server.');
  if (result.outcome === 'invalid-hash' || result.outcome === 'unknown-order' || result.outcome === 'amount-mismatch') {
    return fail(res, 400, `Callback rejected: ${result.outcome}.`);
  }
  return ok(res, { outcome: result.outcome, order: publicOrder(result.order), alreadyPaid: Boolean((result as any).alreadyPaid) });
}));
