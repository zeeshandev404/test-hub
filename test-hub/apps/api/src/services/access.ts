import { list, insert, update } from '../store';

// Entitlements are the single source of truth for paid access. They are granted only by the
// server after a verified JazzCash callback (or the env-gated local test path) — never by
// anything the frontend claims.
export const GUESS_PAPER_PRODUCT = 'guess-paper';

export async function findEntitlement(userId: string, jobSlug: string) {
  const rows = await list('entitlements', { where: { userId, jobSlug, product: GUESS_PAPER_PRODUCT, status: 'active' } });
  return rows[0] || null;
}
export const hasEntitlement = async (userId: string | undefined, jobSlug: string | undefined) =>
  Boolean(userId && jobSlug && (await findEntitlement(userId, jobSlug)));

/** Idempotent: granting twice returns the existing entitlement instead of duplicating it. */
export async function grantEntitlement(userId: string, jobSlug: string, orderId: string) {
  const existing = await findEntitlement(userId, jobSlug);
  if (existing) return existing;
  return insert('entitlements', { userId, jobSlug, product: GUESS_PAPER_PRODUCT, orderId, status: 'active', grantedAt: new Date().toISOString() });
}

/** Mark an order paid + grant access, exactly once no matter how many times the callback fires. */
export async function fulfilOrder(order: any, paymentPatch: Record<string, any>) {
  const payments = await list('payments', { where: { orderId: order.id } });
  const payment = payments[0];
  if (order.status === 'paid') {
    const entitlement = await grantEntitlement(order.userId, order.jobSlug, order.id);
    return { order, payment, entitlement, alreadyPaid: true };
  }
  const paidOrder = await update('orders', order.id, { status: 'paid', paidAt: new Date().toISOString() });
  const paidPayment = payment
    ? await update('payments', payment.id, { status: 'success', ...paymentPatch })
    : await insert('payments', { orderId: order.id, userId: order.userId, txnRefNo: order.txnRefNo, provider: 'jazzcash', amountPaisa: order.amountPaisa, status: 'success', ...paymentPatch });
  const entitlement = await grantEntitlement(order.userId, order.jobSlug, order.id);
  return { order: paidOrder, payment: paidPayment, entitlement, alreadyPaid: false };
}
