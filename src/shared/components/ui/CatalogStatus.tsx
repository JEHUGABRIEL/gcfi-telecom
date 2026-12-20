'use client';

import { useLang } from '@/shared/context/LanguageContext';
import LoadingState from './LoadingState';

type CatalogStatusProps =
  | { state: 'loading' }
  | { state: 'error'; onRetry: () => void };

export default function CatalogStatus(props: CatalogStatusProps) {
  const { t } = useLang();
  if (props.state === 'loading') return <LoadingState variant="catalog" />;

  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-4 py-8 text-center">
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
    </div>
  );
}
