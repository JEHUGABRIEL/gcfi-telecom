// Server Component — 'use client' must NOT be here so that
// dynamic = 'force-dynamic' is respected by Next.js.
export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false } };

import LoadingState from '@/shared/components/ui/LoadingState';
import { Suspense } from 'react';
import AdminLoginPage from '@/modules/admin/components/AdminLoginPage';

export default function AdminLoginRoute() {
  return (
    <Suspense fallback={<LoadingState />}>
      <AdminLoginPage />
    </Suspense>
  );
}
