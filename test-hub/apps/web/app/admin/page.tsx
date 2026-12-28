import type { Metadata } from 'next';
import { Breadcrumbs, wrap } from '@/components/ui';
import { AdminPanel } from '@/components/admin';

export const metadata: Metadata = {
  title: 'Admin Panel',
  description: 'Test Hub administration: overview, revenue, content modules, orders and payments.',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Admin' }]} />
      <div className={`${wrap} py-8`}><AdminPanel /></div>
    </>
  );
}
