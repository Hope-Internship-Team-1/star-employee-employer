import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import CountUp from '../../components/CountUp';
import LocaleToggle from '../../components/LocaleToggle';
import { FullPageLoader } from '../../components/StateScreens';
import { useLocale, useMessages } from '../../i18n/context';
import { dictionaries } from '../../i18n/messages';
import { ApiError } from '../../services/client';
import { loginEmployer } from '../../services/employer';
import { useEmployerSession } from '../../session/sessionContext';

const JOB_SEEKER_URL = import.meta.env.VITE_JOB_SEEKER_URL || 'https://xeyla.site';

type HelpTopic = 'forgot' | 'access' | null;

export default function LoginPage() {
  const t = useMessages();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const location = useLocation();
  const { session, error: sessionError, refresh, signOut } = useEmployerSession();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [help, setHelp] = useState<HelpTopic>(null);

  if (session === undefined && !sessionError) return <FullPageLoader />;
  if (session) return <Navigate to="/workbench" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    setHelp(null);

    try {
      await loginEmployer(email.trim(), password);
      try {
        const next = await refresh();
        if (!next) {
          setError(t.login.errors.generic);
          return;
        }
        const from = (location.state as { from?: string } | null)?.from;
        navigate(from && from.startsWith('/') ? from : '/workbench', { replace: true });
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 403) {
          await signOut();
          setError(t.login.errors.notEmployer);
          return;
        }
        throw caught;
      }
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (caught.status === 401) setError(t.login.errors.invalid);
        else if (caught.status === 429) setError(t.login.errors.rate);
        else if (caught.status === 403) setError(t.login.errors.notEmployer);
        else setError(t.login.errors.generic);
      } else if (caught instanceof TypeError) {
        setError(t.login.errors.network);
      } else {
        setError(t.login.errors.generic);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const stats = [
    {
      key: 'talent',
      label: t.login.statTalent,
      value: t.login.statTalentValue,
      suffix: t.login.statTalentSuffix,
      decimals: 0,
    },
    {
      key: 'teams',
      label: t.login.statTeams,
      value: t.login.statTeamsValue,
      suffix: t.login.statTeamsSuffix,
      decimals: 0,
    },
    {
      key: 'speed',
      label: t.login.statSpeed,
      value: t.login.statSpeedValue,
      suffix: t.login.statSpeedSuffix,
      decimals: 1,
    },
  ];

  return (
    <div className="grid min-h-screen grid-cols-1 bg-surface lg:grid-cols-10">
      <section className="login-poster relative flex flex-col justify-between overflow-hidden bg-primary p-lg text-on-surface-dark sm:p-2xl lg:col-span-6 lg:min-h-screen lg:p-2xl">
        <div className="login-ambient" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="swiss-hairline absolute inset-x-0 top-[14%]" />
          <div className="swiss-hairline absolute inset-x-0 top-[76%] hidden lg:block" />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-md">
          <span className="font-mono text-[10px] font-medium uppercase leading-[14px] tracking-[0.1em]">
            {t.login.eyebrow}
          </span>
          <span className="hidden font-mono text-[10px] uppercase leading-[14px] tracking-[0.1em] sm:block">
            {t.login.cities}
          </span>
        </div>

        <div className="relative z-10 my-auto py-10 lg:py-xl">
          <h1 className="poster-display select-none" aria-label={t.login.brandName}>
            <span className="reveal-line">
              <span className="reveal-word" style={{ animationDelay: '100ms' }}>
                {t.login.brandLineOne}
              </span>
            </span>
            <span className="reveal-line">
              <span className="reveal-word" style={{ animationDelay: '220ms' }}>
                {t.login.brandLineTwo}
              </span>
            </span>
          </h1>
          <p className="login-subline mt-xl grid max-w-md text-pretty font-headline text-headline-md text-on-surface-dark">
            <span className="col-start-1 row-start-1">{t.login.tagline}</span>
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              {locale === 'en' ? dictionaries.id.login.tagline : dictionaries.en.login.tagline}
            </span>
          </p>
        </div>

        <div className="relative z-10 hidden w-full sm:block">
          <div className="grid grid-cols-3 gap-lg">
            {stats.map((stat, index) => (
              <div
                key={stat.key}
                className="login-stat flex flex-col gap-xs border-t border-white-hairline pt-md"
                style={{ animationDelay: `${780 + index * 90}ms` }}
              >
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-dark">
                  {stat.label}
                </span>
                <span className="whitespace-nowrap font-mono text-mono-md tabular-nums text-on-primary">
                  <CountUp
                    to={stat.value}
                    decimals={stat.decimals}
                    locale={locale}
                    delay={820 + index * 90}
                  />
                  {stat.suffix}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <main className="flex flex-col bg-surface px-lg py-xl sm:p-2xl lg:col-span-4 lg:min-h-screen lg:p-2xl">
        <header className="flex items-center justify-end gap-md sm:gap-lg">
          <LocaleToggle />
          <a
            href={JOB_SEEKER_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-xs font-label text-label-sm text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
          >
            {t.login.forJobSeekers}
            <span aria-hidden="true">→</span>
          </a>
        </header>

        <div className="page-enter mx-auto my-auto w-full max-w-sm py-xl lg:py-2xl">
          <div className="mb-2xl">
            <p className="mb-sm font-mono text-eyebrow-mono uppercase text-on-surface-variant">
              {t.login.workspaceAccess}
            </p>
            <h2 className="font-headline text-headline-lg text-on-surface">
              {t.login.signInTitle}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-xl">
            <label htmlFor="login-email" className="group flex flex-col gap-xs">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant transition-colors duration-state-change group-focus-within:text-primary">
                {t.login.emailLabel}
              </span>
              <span className="group relative block">
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  inputMode="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={t.login.emailPlaceholder}
                  className="login-field w-full border-b border-outline bg-transparent px-0 py-sm font-body text-body-md text-on-surface transition-colors duration-state-change placeholder:text-ink-muted"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5 origin-center scale-x-0 bg-primary transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-focus-within:scale-x-100"
                />
              </span>
            </label>

            <div className="group flex flex-col gap-xs">
              <div className="flex items-center justify-between gap-md">
                <label
                  htmlFor="login-password"
                  className="font-mono text-eyebrow-mono uppercase text-on-surface-variant transition-colors duration-state-change group-focus-within:text-primary"
                >
                  {t.login.passwordLabel}
                </label>
                <button
                  type="button"
                  onClick={() => setHelp(help === 'forgot' ? null : 'forgot')}
                  className="font-label text-label-sm text-on-surface-variant transition-colors duration-state-change hover:text-primary"
                >
                  {t.login.forgot}
                </button>
              </div>
              <div className="group relative flex items-center border-b border-outline">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="login-field w-full bg-transparent px-0 py-sm pr-xl font-body text-body-md text-on-surface"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? t.login.hidePassword : t.login.showPassword}
                  aria-pressed={showPassword}
                  className="absolute right-0 p-xs text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
                >
                  {showPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5 origin-center scale-x-0 bg-primary transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-focus-within:scale-x-100"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="font-body text-body-sm text-primary">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="group inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-md py-md text-on-primary transition-colors duration-state-change hover:bg-primary-hover disabled:cursor-wait disabled:opacity-70"
            >
              <span className="font-label text-label-lg">
                {submitting ? t.login.submitting : t.login.submit}
              </span>
              {submitting ? (
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight
                  size={18}
                  aria-hidden="true"
                  className="transition-transform duration-200 ease-state-change group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                />
              )}
            </button>
          </form>

          <div className="mt-xl flex flex-col gap-sm border-t border-outline pt-lg">
            <p className="text-pretty font-body text-body-sm text-on-surface-variant">
              {t.login.ssoNote}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant">
              {t.login.onboarding}{' '}
              <button
                type="button"
                onClick={() => setHelp(help === 'access' ? null : 'access')}
                className="text-on-surface underline underline-offset-4 transition-colors duration-state-change hover:text-primary"
              >
                {t.login.requestAccess}
              </button>
            </p>
            {help && (
              <p
                role="status"
                className="rounded border border-outline bg-surface-recessed px-sm py-sm font-body text-body-sm text-on-surface-variant"
              >
                {help === 'forgot' ? t.login.forgotMessage : t.login.requestAccessMessage}
              </p>
            )}
          </div>
        </div>

        <footer className="font-mono text-mono-sm text-on-surface-variant">
          {t.login.copyright}
        </footer>
      </main>
    </div>
  );
}
