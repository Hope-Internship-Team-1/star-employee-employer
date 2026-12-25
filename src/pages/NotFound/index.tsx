import { Link } from 'react-router-dom';
import { useMessages } from '../../i18n/context';

export default function NotFoundPage() {
  const t = useMessages();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-md bg-surface px-6 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded bg-primary font-mono text-mono-sm font-medium text-on-primary">
        ES
      </span>
      <p className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
        Employment Star
      </p>
      <h1 className="font-headline text-headline-lg text-on-surface">{t.notFound.title}</h1>
      <p className="max-w-md font-body text-body-md text-on-surface-variant">{t.notFound.body}</p>
      <Link
        to="/workbench"
        className="mt-sm inline-flex items-center justify-center rounded bg-primary px-md py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-primary-hover"
      >
        {t.common.backToWorkbench}
      </Link>
    </div>
  );
}
