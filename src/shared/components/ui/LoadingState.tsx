'use client';

import React from 'react';
import Image from 'next/image';
import { useLang } from '@/shared/context/LanguageContext';

export default function LoadingState({ variant = 'page' }: { variant?: 'page' | 'catalog' }) {
  const { t } = useLang();

  if (variant === 'catalog') {
    return (
      <div role="status" className="space-y-5 py-2">
        <span className="block text-sm font-medium text-slate-600 dark:text-slate-300">{t.common.loading}</span>
        <div aria-hidden="true" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map(index => (
            <div key={index} className="loading-skeleton rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
              <div className="h-40 rounded-xl bg-slate-100 dark:bg-slate-800" />
              <div className="mt-5 h-3 w-2/3 rounded-full bg-slate-100 dark:bg-slate-800" />
              <div className="mt-3 h-3 w-2/5 rounded-full bg-slate-100 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-[65svh] place-items-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <div role="status" className="flex w-full max-w-xs flex-col items-center gap-5 rounded-3xl border border-slate-200 bg-white px-8 py-9 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <Image src="/favicon.svg" alt="" width={48} height={48} unoptimized />
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t.common.loading}</span>
        <div aria-hidden="true" className="h-1 w-24 overflow-hidden rounded-full bg-red-100 dark:bg-red-950">
          <div className="loading-stripe h-full w-2/5 rounded-full bg-[var(--accent)]" />
        </div>
      </div>
    </div>
  );
}
