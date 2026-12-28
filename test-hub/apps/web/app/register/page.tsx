import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthForm } from '@/components/tools';
import { Breadcrumbs, LoadingState, wrap } from '@/components/ui';
export const metadata: Metadata = { title: 'Register', description: 'Create a free Test Hub account to save progress, bookmarks, guess papers and typing history.', robots: { index: false, follow: false } };
export default function Page() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Register' }]} />
      <div className={`${wrap} py-10 sm:py-14`}>
        <Suspense fallback={<div className="mx-auto max-w-md"><LoadingState label="Loading…" /></div>}>
          <AuthForm mode="register" />
        </Suspense>
      </div>
    </>
  );
}
