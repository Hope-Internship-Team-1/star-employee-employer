import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowRight, Briefcase, ExternalLink, MapPin, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import CompanyLogo from '../../components/CompanyLogo';
import { useLocale, useMessages } from '../../i18n/context';
import type { Locale } from '../../i18n/messages';
import { formatSalaryCompact, initials, localizedTitle } from '../../lib/format';
import { ApiError } from '../../services/client';
import { getCompanyProfile, type CompanyProfile } from '../../services/companies';
import {
  listEmployerPositions,
  type EmployerPosition,
  type EmployerPositionsResponse,
} from '../../services/positions';
import { useEmployerSession } from '../../session/sessionContext';

const POSITION_LIMIT = 6;
const CompanyMap = lazy(() => import('../../components/CompanyMap'));

type ProfileData = {
  profile: CompanyProfile;
  positions: EmployerPositionsResponse;
};

type LoadState =
  { status: 'loading' } | { status: 'ready'; data: ProfileData } | { status: 'error' };

function fill(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function salaryLabel(
  min: number | undefined,
  max: number | undefined,
  locale: Locale,
  unsetLabel: string,
): string {
  const low = min && min > 0 ? formatSalaryCompact(min, locale) : '';
  const high = max && max > 0 ? formatSalaryCompact(max, locale) : '';
  if (low && high) return `${low} – ${high}`;
  if (low) return `${low}+`;
  if (high) return high;
  return unsetLabel;
}

export default function CompanyPage() {
  const t = useMessages();
  const { session, refresh } = useEmployerSession();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const companyId = session?.company.id;

  useEffect(() => {
    if (!companyId) return;
    let active = true;

    Promise.all([
      getCompanyProfile(companyId),
      listEmployerPositions({ state: 'live', page: 1, pageSize: POSITION_LIMIT }),
    ])
      .then(([profile, positions]) => {
        if (active) setState({ status: 'ready', data: { profile, positions } });
      })
      .catch((caught: unknown) => {
        if (!active) return;
        if (caught instanceof ApiError && caught.status === 401) {
          refresh().catch(() => undefined);
          return;
        }
        setState({ status: 'error' });
      });

    return () => {
      active = false;
    };
  }, [attempt, companyId, refresh]);

  if (!session) return null;

  if (state.status === 'loading') {
    return (
      <div role="status" aria-busy="true" className="flex flex-1 flex-col gap-lg">
        <span className="sr-only">{t.company.loading}</span>
        <div className="animate-pulse overflow-hidden rounded-lg border border-outline bg-surface-elevated">
          <div className="flex flex-col gap-lg p-lg sm:p-xl">
            <div className="flex items-center gap-lg">
              <div className="h-16 w-16 rounded-lg bg-surface-recessed" />
              <div className="flex flex-1 flex-col gap-sm">
                <div className="h-7 w-64 max-w-full rounded bg-surface-recessed" />
                <div className="h-4 w-96 max-w-full rounded bg-surface-recessed" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-lg border-t border-outline pt-lg sm:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="flex flex-col gap-sm">
                  <div className="h-3 w-16 rounded bg-surface-recessed" />
                  <div className="h-4 w-24 rounded bg-surface-recessed" />
                </div>
              ))}
            </div>
          </div>
          <div className="h-11 border-t border-outline" />
        </div>
        <div className="h-72 animate-pulse rounded-lg border border-outline bg-surface-elevated" />
        <div className="h-44 animate-pulse rounded-lg border border-outline bg-surface-elevated" />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-md py-24 text-center">
        <h1 className="font-headline text-headline-lg text-on-surface">
          {t.company.loadErrorTitle}
        </h1>
        <p className="max-w-md font-body text-body-md text-on-surface-variant">
          {t.company.loadErrorBody}
        </p>
        <button
          type="button"
          onClick={() => {
            setState({ status: 'loading' });
            setAttempt((value) => value + 1);
          }}
          className="inline-flex items-center justify-center rounded bg-primary px-md py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-primary-hover"
        >
          {t.common.retry}
        </button>
      </div>
    );
  }

  return <Profile data={state.data} />;
}

function Profile({ data }: { data: ProfileData }) {
  const t = useMessages();
  const { locale } = useLocale();
  const { session } = useEmployerSession();
  if (!session) return null;

  const { profile, positions } = data;
  const company = session.company;
  const companyName = profile.name || company.name;
  const companyCity = profile.city || company.city;
  const logo = {
    initials: profile.initials || company.initials || initials(companyName),
    logoUrl: profile.logoUrl ?? company.logoUrl,
  };
  const about = localizedTitle(profile.about, locale);
  const jobs = positions.items.slice(0, POSITION_LIMIT);
  const liveCount = positions.counts?.live ?? positions.total;
  const industries: Record<string, string> = t.company.industries;
  const scales: Record<string, string> = t.company.scales;
  const industry = profile.industry
    ? (industries[profile.industry] ?? profile.industry)
    : t.company.notSet;
  const scale = profile.scale ? (scales[profile.scale] ?? profile.scale) : t.company.notSet;
  const facts = [
    { label: t.company.city, value: companyCity || t.company.notSet },
    { label: t.company.industry, value: industry },
    { label: t.company.scale, value: scale },
    { label: t.company.founded, value: profile.since || t.company.notSet },
  ];
  const tabs = [
    { href: '#open-positions', label: fill(t.company.tabPositions, { n: liveCount }) },
    { href: '#company-details', label: t.company.tabDetails },
    { href: '#location', label: t.company.tabLocation },
  ];
  const hasCoordinates =
    typeof profile.latitude === 'number' &&
    Number.isFinite(profile.latitude) &&
    typeof profile.longitude === 'number' &&
    Number.isFinite(profile.longitude);

  return (
    <div className="flex flex-1 flex-col gap-lg">
      <section className="overflow-hidden rounded-lg border border-outline bg-surface-elevated">
        <div className="flex flex-col gap-lg p-lg sm:p-xl">
          <div className="flex items-start gap-md sm:gap-lg">
            <CompanyLogo company={logo} size="lg" />
            <div className="flex min-w-0 flex-col gap-xs">
              <div className="flex flex-wrap items-center gap-sm">
                <h1 className="font-headline text-headline-lg text-on-surface">{companyName}</h1>
                <span className="rounded-full bg-primary-container px-sm py-0.5 font-mono text-mono-sm text-on-primary-container">
                  {t.company.badge}
                </span>
              </div>
              <p className="max-w-3xl font-body text-body-md text-on-surface-variant">
                {about || t.company.aboutEmpty}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-lg gap-y-md border-t border-outline pt-lg sm:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label} className="flex min-w-0 flex-col gap-xs">
                <dt className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {fact.label}
                </dt>
                <dd className="truncate font-body text-body-md text-on-surface">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <nav aria-label={t.company.profile} className="border-t border-outline">
          <div className="flex items-center gap-lg overflow-x-auto px-lg sm:px-xl">
            {tabs.map((tab, index) => (
              <a
                key={tab.href}
                href={tab.href}
                className={[
                  'whitespace-nowrap border-b-2 py-md font-label text-label-lg transition-colors duration-state-change',
                  index === 0
                    ? 'border-primary text-on-surface'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface',
                ].join(' ')}
              >
                {tab.label}
              </a>
            ))}
          </div>
        </nav>
      </section>

      <section
        id="open-positions"
        aria-labelledby="open-positions-heading"
        className="scroll-mt-24 overflow-hidden rounded-lg border border-outline bg-surface-elevated"
      >
        <div className="flex flex-wrap items-center justify-between gap-md border-b border-outline px-lg py-md sm:px-xl">
          <h2
            id="open-positions-heading"
            className="font-headline text-headline-md text-on-surface"
          >
            {fill(t.company.tabPositions, { n: liveCount })}
          </h2>
          <Link
            to="/positions"
            className="inline-flex items-center gap-xs font-label text-label-lg text-primary transition-colors duration-state-change hover:text-primary-hover"
          >
            {t.company.managePositions}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="p-lg sm:p-xl">
          {jobs.length === 0 ? (
            <div className="flex flex-col items-start gap-sm rounded-lg border border-outline bg-surface p-lg">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-container text-primary">
                <Briefcase size={18} aria-hidden="true" />
              </span>
              <h3 className="font-headline text-title-md text-on-surface">
                {t.company.noPositionsTitle}
              </h3>
              <p className="max-w-xl font-body text-body-md text-on-surface-variant">
                {t.company.noPositionsBody}
              </p>
              <Link
                to="/positions/new"
                className="mt-xs inline-flex items-center gap-sm rounded bg-primary px-md py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-primary-hover"
              >
                <Plus size={16} aria-hidden="true" />
                {t.company.postPosition}
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-md md:grid-cols-2 xl:grid-cols-3">
              {jobs.map((position) => (
                <PositionCard key={position.id} position={position} locale={locale} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        id="company-details"
        aria-labelledby="company-details-heading"
        className="scroll-mt-24 overflow-hidden rounded-lg border border-outline bg-surface-elevated"
      >
        <div className="border-b border-outline px-lg py-md sm:px-xl">
          <h2
            id="company-details-heading"
            className="font-headline text-headline-md text-on-surface"
          >
            {t.company.detailsTitle}
          </h2>
        </div>
        <div className="flex flex-col gap-sm p-lg sm:p-xl">
          <p className="max-w-4xl text-pretty font-body text-body-md text-on-surface-variant">
            {about || t.company.aboutEmpty}
          </p>
          <p className="font-mono text-mono-sm text-ink-muted">{t.company.detailsHint}</p>
        </div>
      </section>

      <section
        id="location"
        aria-labelledby="location-heading"
        className="scroll-mt-24 overflow-hidden rounded-lg border border-outline bg-surface-elevated"
      >
        <div className="border-b border-outline px-lg py-md sm:px-xl">
          <h2 id="location-heading" className="font-headline text-headline-md text-on-surface">
            {t.company.locationTitle}
          </h2>
        </div>
        <div className="flex flex-col gap-md p-lg sm:p-xl">
          <div className="flex items-center gap-sm font-body text-body-md text-on-surface">
            <MapPin size={17} className="shrink-0 text-primary" aria-hidden="true" />
            <span>
              {companyName} · {companyCity}
            </span>
          </div>

          {hasCoordinates ? (
            <>
              <div className="overflow-hidden rounded-lg border border-outline bg-surface-recessed">
                <Suspense
                  fallback={<div className="h-64 w-full animate-pulse bg-surface-recessed" />}
                >
                  <CompanyMap
                    latitude={profile.latitude as number}
                    longitude={profile.longitude as number}
                    label={companyName}
                    title={`${companyName} - ${t.company.locationTitle}`}
                  />
                </Suspense>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${profile.latitude},${profile.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-sm self-start font-label text-label-sm text-primary transition-colors duration-state-change hover:text-primary-hover"
              >
                {t.company.openInMaps}
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            </>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">
              {t.company.locationUnavailable}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function PositionCard({ position, locale }: { position: EmployerPosition; locale: Locale }) {
  const t = useMessages();
  const title = localizedTitle(position.title, locale);
  const typeKey = position.type?.replaceAll('-', '_') ?? '';
  const typeLabel = typeKey
    ? ((t.positions.types as Record<string, string>)[typeKey] ?? typeKey.replaceAll('_', ' '))
    : '';
  const siteLabel = position.site
    ? ((t.positions.sites as Record<string, string>)[position.site] ?? position.site)
    : '';
  const editHref = `/positions/${encodeURIComponent(position.id)}/edit`;
  const salary = salaryLabel(position.salaryMin, position.salaryMax, locale, t.company.salaryUnset);

  return (
    <article className="flex flex-col justify-between gap-md rounded-lg border border-outline bg-surface p-md transition-colors duration-state-change hover:border-primary">
      <div className="flex flex-col gap-sm">
        <div className="flex items-start justify-between gap-sm">
          <Link
            to={editHref}
            className="font-title text-title-md text-on-surface transition-colors duration-state-change hover:text-primary"
          >
            {title}
          </Link>
          <span className="shrink-0 font-mono text-mono-sm tabular-nums text-on-surface-variant">
            {salary}
          </span>
        </div>

        <div className="flex flex-wrap gap-xs">
          {siteLabel && (
            <span className="rounded-full border border-outline bg-surface-recessed px-sm py-0.5 font-mono text-mono-sm text-on-surface">
              {siteLabel}
            </span>
          )}
          {typeLabel && (
            <span className="rounded-full border border-outline bg-surface-recessed px-sm py-0.5 font-mono text-mono-sm text-on-surface">
              {typeLabel}
            </span>
          )}
          {position.language && (
            <span className="rounded-full border border-outline bg-surface-recessed px-sm py-0.5 font-mono text-mono-sm text-on-surface">
              {position.language.toUpperCase()}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-sm font-body text-body-sm text-on-surface-variant">
          <span className="inline-flex items-center gap-xs font-label text-label-sm text-on-surface">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            {t.company.liveBadge}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex min-w-0 items-center gap-xs">
            <MapPin size={14} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{position.city}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-sm border-t border-outline pt-sm">
        <span className="font-mono text-mono-sm text-on-surface-variant">
          {fill(t.positions.funnelMeta, {
            views: position.views ?? 0,
            applicants: position.applicants ?? 0,
          })}
        </span>
        <Link
          to={editHref}
          className="inline-flex items-center gap-xs font-label text-label-sm text-primary transition-colors duration-state-change hover:text-primary-hover"
        >
          {t.company.editPosition}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
