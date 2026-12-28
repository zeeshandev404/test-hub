'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, XCircle, AlertTriangle, Sparkles, RotateCcw } from 'lucide-react';
import { Card, Badge, btnPrimary, btnGhost } from './ui';
import { apiClient, token } from '@/lib/api';

export function PaymentResult() {
  const params = useSearchParams();
  const status = params.get('status') || '';
  const orderId = params.get('orderId') || '';
  const [order, setOrder] = useState<any>(null);
  useEffect(() => {
    if (orderId && token()) apiClient(`/orders/${orderId}`).then(setOrder).catch(() => {});
  }, [orderId]);
  const success = status === 'success' || order?.status === 'paid';
  const failed = !success && status === 'failed';
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <Card className="px-6 py-10 text-center sm:px-10">
        <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${success ? 'bg-green-50 text-green-600' : failed ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'}`}>
          {success ? <CheckCircle2 size={34} aria-hidden /> : failed ? <XCircle size={34} aria-hidden /> : <AlertTriangle size={34} aria-hidden />}
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-navy">
          {success ? 'Payment successful — guess paper unlocked' : failed ? 'Payment was not completed' : 'We could not verify this payment'}
        </h1>
        <p className="mx-auto mt-3 max-w-md leading-7 text-slate-500">
          {success
            ? 'Thank you. Your full guess paper with answers and explanations is now unlocked on your account. It is a syllabus and past-paper-pattern prediction for practice — not a leaked or guaranteed paper.'
            : failed
              ? 'JazzCash did not complete this payment, so nothing was unlocked and you should not have been charged. You can try again from the guess paper page.'
              : 'The payment result could not be verified. If money left your JazzCash account, contact us with your transaction reference and we will check the order. See the refund policy.'}
        </p>
        {order && (
          <dl className="mx-auto mt-6 grid max-w-md gap-2 rounded-xl2 bg-mist p-4 text-left text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Post</dt><dd className="font-semibold text-navy">{order.jobTitle}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Amount</dt><dd className="font-semibold text-navy">Rs. {order.amountRupees}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Order</dt><dd className="break-all font-mono text-xs text-slate-600">{order.id}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-slate-500">Status</dt>
              <dd><Badge tone={order.status === 'paid' ? 'green' : order.status === 'failed' ? 'red' : 'amber'}>{order.status}</Badge></dd></div>
          </dl>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <Link href="/guess-paper-generator" className={btnPrimary}>
            {success ? <><Sparkles size={16} /> Open My Guess Paper</> : <><RotateCcw size={15} /> Back to Guess Papers</>}
          </Link>
          <Link href="/refund-policy" className={btnGhost}>Refund Policy</Link>
          {!success && <Link href="/contact" className={btnGhost}>Contact Support</Link>}
        </div>
        {success && (
          <p className="mt-5 text-xs leading-5 text-slate-400">
            Tip: generate the paper again from the generator page — it will open unlocked, with the full
            question set, answers and explanations.
          </p>
        )}
      </Card>
    </div>
  );
}
