import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthForm } from '@/components/tools';
import { Breadcrumbs, LoadingState, wrap } from '@/components/ui';
export const metadata: Metadata = { title: 'Forgot Password', description: 'Request a password reset link for your Test Hub account.', robots: { index: false, follow: false } };
export default function Page() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Forgot Password' }]} />
      <div className={`${wrap} py-10 sm:py-14`}>
        <Suspense fallback={<div className="mx-auto max-w-md"><LoadingState label="Loading…" /></div>}>
          <AuthForm mode="forgot" />
        </Suspense>
      </div>
    </>
  );
}
