import { useLocale, useMessages } from '../../i18n/context';
import type { Locale } from '../../i18n/messages';

const options: Locale[] = ['en', 'id'];

export default function LocaleToggle() {
  const { locale, setLocale } = useLocale();
  const t = useMessages();

  return (
    <div
      role="group"
      aria-label={t.common.localeLabel}
      className="inline-flex items-center rounded-full border border-outline bg-surface-recessed p-xs"
    >
      {options.map((option) => {
        const active = locale === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => setLocale(option)}
            className={[
              'rounded-full px-sm py-xs font-mono text-mono-sm transition-colors duration-state-change',
              active
                ? 'bg-surface-elevated font-medium text-on-surface'
                : 'text-on-surface-variant hover:text-on-surface',
            ].join(' ')}
          >
            {option.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
