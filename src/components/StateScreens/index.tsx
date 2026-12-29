import { useMessages } from '../../i18n/context';

export function FullPageLoader() {
  const t = useMessages();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-md bg-surface px-6 text-center">
      <span className="flex h-10 w-10 animate-pulse items-center justify-center rounded bg-primary font-mono text-mono-sm font-medium text-on-primary">
        ES
      </span>
      <p role="status" className="font-mono text-mono-md text-on-surface-variant">
        {t.common.loadingWorkbench}
      </p>
    </div>
  );
}

export function FullPageError({ onRetry }: { onRetry: () => void }) {
  const t = useMessages();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-md bg-surface px-6 text-center">
      <p className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
        Employment Star
      </p>
      <h1 className="font-headline text-headline-lg text-on-surface">{t.common.loadErrorTitle}</h1>
      <p className="max-w-sm font-body text-body-md text-on-surface-variant">
        {t.common.loadErrorBody}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center rounded bg-primary px-md py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-primary-hover"
      >
        {t.common.retry}
      </button>
    </div>
  );
}
