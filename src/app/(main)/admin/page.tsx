// Server Component — 'use client' must NOT be here so that
// dynamic = 'force-dynamic' is respected by Next.js.
export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false } };

import LoadingState from '@/shared/components/ui/LoadingState';
import { Suspense } from 'react';
import AdminModule from '@/modules/admin/components/AdminModule';

export default function AdminPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <AdminModule />
    </Suspense>
  );
}
