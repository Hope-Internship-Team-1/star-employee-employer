import { Link } from 'react-router-dom';
import { useMessages } from '../../i18n/context';

export type PlaceholderSection =
  'positions' | 'addPosition' | 'candidates' | 'interviews' | 'company' | 'settings';

export default function PlaceholderPage({ section }: { section: PlaceholderSection }) {
  const t = useMessages();
  const copy = t.placeholders[section];

  return (
    <div className="flex flex-1 flex-col items-start justify-center py-16">
      <p className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
        {t.placeholders.eyebrow}
      </p>
      <h1 className="mt-sm font-headline text-headline-lg text-on-surface">{copy.title}</h1>
      <p className="mt-md max-w-xl font-body text-body-md text-on-surface-variant">{copy.body}</p>
      <p className="mt-sm max-w-xl font-body text-body-sm text-on-surface-variant">
        {t.placeholders.body}
      </p>
      <Link
        to="/workbench"
        className="mt-xl inline-flex items-center gap-sm rounded bg-primary px-md py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-primary-hover"
      >
        <span aria-hidden="true">←</span>
        {t.common.backToWorkbench}
      </Link>
    </div>
  );
}
