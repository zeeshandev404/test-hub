import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PaymentResult } from '@/components/payment-result';
import { Breadcrumbs, LoadingState } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Payment Result',
  description: 'Result of your JazzCash payment for a Test Hub guess paper.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Guess Paper Generator', href: '/guess-paper-generator' }, { label: 'Payment Result' }]} />
      <Suspense fallback={<div className="mx-auto w-full max-w-md px-4 py-12"><LoadingState label="Checking your payment…" /></div>}>
        <PaymentResult />
      </Suspense>
    </>
  );
}
