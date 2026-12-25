import { Navigate, Outlet } from 'react-router-dom';
import { useMessages } from '../../i18n/context';
import { useEmployerSession } from '../../session/sessionContext';
import { FullPageError, FullPageLoader } from '../StateScreens';

export function RequireEmployer() {
  const { session, error, refresh } = useEmployerSession();

  if (session === undefined) {
    if (error) {
      return (
        <FullPageError
          onRetry={() => {
            refresh().catch(() => undefined);
          }}
        />
      );
    }
    return <FullPageLoader />;
  }

  if (session === null) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function RouteErrorPage() {
  const t = useMessages();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-md bg-surface px-6 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded bg-primary font-mono text-mono-sm font-medium text-on-primary">
        ES
      </span>
      <h1 className="font-headline text-headline-lg text-on-surface">{t.errorPage.title}</h1>
      <p className="max-w-md font-body text-body-md text-on-surface-variant">{t.errorPage.body}</p>
      <a
        href="/workbench"
        className="inline-flex items-center justify-center rounded bg-primary px-md py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-primary-hover"
      >
        {t.common.backToWorkbench}
      </a>
    </div>
  );
}
