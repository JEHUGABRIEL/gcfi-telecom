'use client';

import { useLang } from '@/shared/context/LanguageContext';

type CatalogStatusProps =
  | { state: 'loading' }
  | { state: 'error'; onRetry: () => void };

export default function CatalogStatus(props: CatalogStatusProps) {
  const { t } = useLang();

  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-4 py-8 text-center">
      {props.state === 'loading' ? (
        <div role="status" className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
          <span aria-hidden="true" className="h-5 w-5 rounded-full border-2 border-slate-200 border-t-[var(--accent)] motion-safe:animate-spin dark:border-slate-700 dark:border-t-[var(--accent)]" />
          {t.common.loading}
        </div>
      ) : (
        <>
          <p role="alert" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {t.common.error}
          </p>
          <button
            type="button"
            onClick={props.onRetry}
            className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            {t.common.error_retry}
          </button>
        </>
      )}
    </div>
  );
}
