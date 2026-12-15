import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AdminApp } from '@/components/admin/admin-app';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Seller & owner dashboard',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <AdminApp />
    </Suspense>
  );
}
