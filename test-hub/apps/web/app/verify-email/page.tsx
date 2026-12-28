import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthForm } from '@/components/tools';
import { Breadcrumbs, LoadingState, wrap } from '@/components/ui';
export const metadata: Metadata = { title: 'Verify Email', description: 'Verify your Test Hub account email address.', robots: { index: false, follow: false } };
export default function Page() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Verify Email' }]} />
      <div className={`${wrap} py-10 sm:py-14`}>
        <Suspense fallback={<div className="mx-auto max-w-md"><LoadingState label="Loading…" /></div>}>
          <AuthForm mode="verify" />
        </Suspense>
      </div>
    </>
  );
}
