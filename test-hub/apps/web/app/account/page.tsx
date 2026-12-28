import type { Metadata } from 'next';
import { Breadcrumbs, wrap } from '@/components/ui';
import { Dashboard } from '@/components/tools';

export const metadata: Metadata = {
  title: 'My Account & Dashboard',
  description: 'Your Test Hub dashboard: test scores, weak subjects, bookmarks, saved guess papers and typing history.',
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'My Account' }]} />
      <div className={`${wrap} py-8`}><Dashboard /></div>
    </>
  );
}
