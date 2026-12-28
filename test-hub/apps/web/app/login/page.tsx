import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthForm } from '@/components/tools';
import { Breadcrumbs, LoadingState, wrap } from '@/components/ui';
export const metadata: Metadata = { title: 'Login', description: 'Log in to your Test Hub account to see your dashboard, saved papers and progress.', robots: { index: false, follow: false } };
export default function Page() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Login' }]} />
      <div className={`${wrap} py-10 sm:py-14`}>
        <Suspense fallback={<div className="mx-auto max-w-md"><LoadingState label="Loading…" /></div>}>
          <AuthForm mode="login" />
        </Suspense>
      </div>
    </>
  );
}
