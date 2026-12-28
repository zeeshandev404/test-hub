import crypto from 'crypto';

// JazzCash Hosted Checkout (Page Redirection) — zero-cost integration: no SDK, no paid service.
// Signing scheme (JazzCash integration guide): take every non-empty pp_* field except
// pp_SecureHash, sort alphabetically by field name, join the VALUES with '&', prepend the
// Integrity Salt ('salt&value1&value2…'), then HMAC-SHA256 with the salt as key, uppercase hex.
// The same scheme verifies JazzCash's response posted back to the return URL.
export const GUESS_PAPER_PRICE_PAISA = 10000; // Rs. 100
export const GUESS_PAPER_PRICE_RUPEES = 100;
export const PREVIEW_QUESTIONS = 5;

export interface JazzCashConfig {
  merchantId: string; password: string; integritySalt: string;
  env: 'sandbox' | 'production'; returnUrl: string; actionUrl: string;
}
export function jazzCashConfig(): JazzCashConfig | null {
  const merchantId = process.env.JAZZCASH_MERCHANT_ID || '';
  const password = process.env.JAZZCASH_PASSWORD || '';
  const integritySalt = process.env.JAZZCASH_INTEGRITY_SALT || '';
  if (!merchantId || !password || !integritySalt) return null;
  const env = process.env.JAZZCASH_ENV === 'production' ? 'production' : 'sandbox';
  const apiBase = (process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 4000}`).replace(/\/$/, '');
  return {
    merchantId, password, integritySalt, env,
    returnUrl: process.env.JAZZCASH_RETURN_URL || `${apiBase}/api/payments/jazzcash/return`,
    actionUrl: env === 'production'
      ? 'https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/'
      : 'https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/',
  };
}
export const paymentsConfigured = () => Boolean(jazzCashConfig());
/** Local/manual test checkout. Off by default and hard-disabled in production so it can never
 *  be abused to unlock papers for free on the live site. */
export const paymentsTestMode = () =>
  process.env.PAYMENTS_TEST_MODE === 'true' && process.env.JAZZCASH_ENV !== 'production' && process.env.NODE_ENV !== 'production';

export function secureHash(fields: Record<string, string>, integritySalt: string): string {
  const values = Object.keys(fields)
    .filter(k => k.startsWith('pp') && k !== 'pp_SecureHash' && fields[k] !== '' && fields[k] !== undefined && fields[k] !== null)
    .sort()
    .map(k => String(fields[k]));
  const message = `${integritySalt}&${values.join('&')}`;
  return crypto.createHmac('sha256', integritySalt).update(message).digest('hex').toUpperCase();
}
export function verifySecureHash(fields: Record<string, any>, integritySalt: string): boolean {
  const received = String(fields.pp_SecureHash || '');
  if (!received) return false;
  const expected = secureHash(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, String(v ?? '')])), integritySalt);
  const a = Buffer.from(received.toUpperCase()); const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
/** JazzCash timestamps are yyyyMMddHHmmss in Pakistan time. */
export function jazzCashDateTime(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t: string) => parts.find(p => p.type === t)?.value || '00';
  return `${get('year')}${get('month')}${get('day')}${get('hour')}${get('minute')}${get('second')}`;
}
export function buildCheckoutFields(cfg: JazzCashConfig, order: { id: string; txnRefNo: string; amountPaisa: number; jobTitle: string }): Record<string, string> {
  const now = new Date();
  const fields: Record<string, string> = {
    pp_Version: '1.1',
    pp_TxnType: 'MWALLET',
    pp_Language: 'EN',
    pp_MerchantID: cfg.merchantId,
    pp_Password: cfg.password,
    pp_TxnRefNo: order.txnRefNo,
    pp_Amount: String(order.amountPaisa),
    pp_TxnCurrency: 'PKR',
    pp_TxnDateTime: jazzCashDateTime(now),
    pp_BillReference: order.id,
    pp_Description: `Test Hub guess paper: ${order.jobTitle}`.slice(0, 100),
    pp_ReturnURL: cfg.returnUrl,
    pp_TxnExpiryDateTime: jazzCashDateTime(new Date(now.getTime() + 60 * 60e3)),
    ppmpf_1: order.id,
    ppmpf_2: '', ppmpf_3: '', ppmpf_4: '', ppmpf_5: '',
  };
  fields.pp_SecureHash = secureHash(fields, cfg.integritySalt);
  return fields;
}
