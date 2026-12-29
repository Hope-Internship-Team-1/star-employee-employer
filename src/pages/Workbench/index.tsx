import { useEffect, useState } from 'react';
import { Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocale, useMessages } from '../../i18n/context';
import {
  formatHeadingDate,
  formatInterviewWhen,
  formatSalaryCompact,
  initials,
  lastSevenDays,
  localizedTitle,
  wibDayKey,
  wibHour,
} from '../../lib/format';
import { ApiError } from '../../services/client';
import {
  getDirectCandidates,
  getWorkbench,
  type DirectCandidatesResult,
  type LatestApplication,
  type RecentInterview,
  type WorkbenchResponse,
} from '../../services/employer';
import { useEmployerSession } from '../../session/sessionContext';

type DashboardData = {
  workbench: WorkbenchResponse;
  candidates: DirectCandidatesResult | null;
};

type LoadState =
  { status: 'loading' } | { status: 'ready'; data: DashboardData } | { status: 'error' };

type InterviewWhen = NonNullable<ReturnType<typeof formatInterviewWhen>>;

export default function WorkbenchPage() {
  const t = useMessages();
  const { refresh } = useEmployerSession();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let active = true;

    Promise.all([getWorkbench(), getDirectCandidates().catch(() => null)])
      .then(([workbench, candidates]) => {
        if (active) setState({ status: 'ready', data: { workbench, candidates } });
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
  }, [attempt, refresh]);

  if (state.status === 'loading') {
    return (
      <div
        role="status"
        className="flex flex-1 items-center justify-center py-24 font-mono text-mono-md text-on-surface-variant"
      >
        {t.common.loadingWorkbench}
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-md py-24 text-center">
        <h1 className="font-headline text-headline-lg text-on-surface">
          {t.common.loadErrorTitle}
        </h1>
        <p className="max-w-md font-body text-body-md text-on-surface-variant">
          {t.common.loadErrorBody}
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

  return <Dashboard data={state.data} />;
}

function Dashboard({ data }: { data: DashboardData }) {
  const t = useMessages();
  const { locale } = useLocale();
  const { session } = useEmployerSession();
  if (!session) return null;

  const { company } = session;
  const { workbench, candidates } = data;
  const now = new Date();
  const counts = workbench.counts;
  const applications = workbench.latest_applications ?? [];
  const candidateCounts = candidates?.counts ?? null;

  const salaryById = new Map<string, number>(
    (candidates?.items ?? []).map((candidate) => [candidate.id, candidate.expected_salary]),
  );

  const interviewRows = (workbench.recent_interviews ?? []).flatMap((interview) => {
    const when = interview.scheduled_at
      ? formatInterviewWhen(interview.scheduled_at, now, locale)
      : null;
    return when ? [{ interview, when }] : [];
  });
  interviewRows.sort((a, b) => a.when.sort - b.when.sort);

  const days = lastSevenDays(now, locale);
  const volumeByDay = new Map<string, number>(days.map((day) => [day.key, 0]));
  for (const candidate of candidates?.items ?? []) {
    if (!candidate.applied_on) continue;
    const applied = new Date(candidate.applied_on);
    if (Number.isNaN(applied.getTime())) continue;
    const key = wibDayKey(applied);
    if (volumeByDay.has(key)) volumeByDay.set(key, (volumeByDay.get(key) ?? 0) + 1);
  }
  const volume = days.map((day) => ({ ...day, count: volumeByDay.get(day.key) ?? 0 }));
  const volumeTotal = volume.reduce((total, day) => total + day.count, 0);
  const volumeToday = volume.find((day) => day.isToday)?.count ?? 0;
  const volumeMax = Math.max(1, ...volume.map((day) => day.count));

  const hour = wibHour(now);
  const greetingTemplate =
    hour < 11
      ? t.workbench.greetingMorning
      : hour < 18
        ? t.workbench.greetingAfternoon
        : t.workbench.greetingEvening;
  const greeting = greetingTemplate.replace('{company}', company.name);
  const dateLine = `${formatHeadingDate(now, locale)} · ${company.city} HQ`;

  const poolBadge = candidateCounts
    ? t.workbench.poolBadge.replace('{count}', String(candidateCounts.all))
    : null;
  const shortlistedHint = candidateCounts
    ? candidateCounts.shortlisted > 0
      ? t.workbench.kpiShortlisted.replace('{count}', String(candidateCounts.shortlisted))
      : t.workbench.kpiShortlistedEmpty
    : '';

  const kpis = [
    {
      label: t.workbench.kpiPublished,
      value: counts.published_positions,
      hint: t.workbench.kpiPublishedHint,
    },
    {
      label: t.workbench.kpiResumes,
      value: counts.resumes_received,
      hint: t.workbench.kpiResumesHint,
    },
    {
      label: t.workbench.kpiInterviews,
      value: counts.interviews_booked,
      hint: t.workbench.kpiInterviewsHint,
    },
    {
      label: t.workbench.kpiNewToday,
      value: counts.new_today,
      hint: shortlistedHint,
    },
  ];

  const viewAllLabel =
    counts.new_today > 0
      ? t.workbench.viewAllNew.replace('{count}', String(counts.new_today))
      : t.workbench.viewAll;
  const reviewNewLabel =
    counts.new_today > 0
      ? t.workbench.reviewNew.replace('{count}', String(counts.new_today))
      : t.workbench.reviewNewZero;
  const interviewCountLabel =
    interviewRows.length === 1
      ? t.workbench.interviewCountOne.replace('{count}', '1')
      : t.workbench.interviewCount.replace('{count}', String(interviewRows.length));

  return (
    <div className="flex flex-1 flex-col gap-xl">
      <section className="flex flex-wrap items-end justify-between gap-md">
        <div>
          <h1 className="mb-xs font-headline text-headline-lg text-on-surface">{greeting}</h1>
          <p className="font-mono text-mono-md tabular-nums text-on-surface-variant">{dateLine}</p>
        </div>
        {poolBadge && (
          <span
            role="status"
            className="inline-flex items-center gap-sm rounded-full bg-secondary-container px-md py-xs text-on-secondary-container"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            <span className="font-mono text-mono-sm tabular-nums">{poolBadge}</span>
          </span>
        )}
      </section>

      <section
        aria-label={t.workbench.metricsLabel}
        className="grid grid-cols-1 divide-y divide-outline border-y border-outline md:grid-cols-4 md:divide-x md:divide-y-0"
      >
        {kpis.map((kpi, index) => (
          <div
            key={kpi.label}
            className={[
              'flex flex-col gap-xs py-md md:px-lg',
              index === 0 ? 'md:pl-0' : '',
              index === kpis.length - 1 ? 'md:pr-0' : '',
            ].join(' ')}
          >
            <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
              {kpi.label}
            </span>
            <div className="flex flex-wrap items-baseline gap-sm">
              <span className="font-kpi text-kpi-numeral-mobile tabular-nums text-on-surface md:text-kpi-numeral">
                {kpi.value}
              </span>
              {kpi.hint && (
                <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                  {kpi.hint}
                </span>
              )}
            </div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 items-start gap-xl lg:grid-cols-12">
        <div className="flex flex-col gap-xl lg:col-span-8">
          <section aria-labelledby="latest-applications-heading">
            <div className="flex items-baseline justify-between gap-md border-b border-outline pb-sm">
              <h2
                id="latest-applications-heading"
                className="font-headline text-headline-md text-on-surface"
              >
                {t.workbench.latestApplications}
              </h2>
              <Link
                to="/candidates"
                className="shrink-0 font-mono text-mono-sm text-on-surface-variant transition-colors duration-state-change hover:text-primary"
              >
                {viewAllLabel}
              </Link>
            </div>

            {applications.length === 0 ? (
              <div className="py-lg">
                <p className="font-label text-label-lg text-on-surface">
                  {t.workbench.noApplicationsTitle}
                </p>
                <p className="mt-xs max-w-md font-body text-body-sm text-on-surface-variant">
                  {t.workbench.noApplicationsBody}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-outline">
                {applications.map((application) => (
                  <ApplicationRow
                    key={application.application_id}
                    application={application}
                    salary={candidates ? salaryById.get(application.candidate_id) : undefined}
                    now={now}
                  />
                ))}
              </ul>
            )}
          </section>

          <section className="border-t border-outline pt-md">
            <div className="mb-lg flex items-baseline justify-between gap-md">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.workbench.volumeEyebrow}
              </span>
              {candidates && (
                <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                  {t.workbench.volumeSummary
                    .replace('{total}', String(volumeTotal))
                    .replace('{today}', String(volumeToday))}
                </span>
              )}
            </div>

            {candidates ? (
              <div className="grid h-28 grid-cols-7 items-end gap-md pt-sm">
                {volume.map((day) => {
                  const height =
                    day.count === 0 ? 3 : Math.max(6, Math.round((day.count / volumeMax) * 80));
                  return (
                    <div
                      key={day.key}
                      className="flex h-full flex-col items-center justify-end gap-xs"
                    >
                      <span
                        className={[
                          'font-mono text-mono-sm tabular-nums',
                          day.isToday ? 'font-medium text-primary' : 'text-on-surface-variant',
                        ].join(' ')}
                      >
                        {day.count}
                      </span>
                      <div
                        aria-hidden="true"
                        style={{ height: `${height}px` }}
                        className={[
                          'w-6 rounded-t',
                          day.isToday
                            ? 'bg-primary'
                            : day.count > 0
                              ? 'bg-secondary'
                              : 'bg-outline',
                        ].join(' ')}
                      />
                      <span
                        className={[
                          'font-mono text-mono-sm',
                          day.isToday ? 'font-medium text-on-surface' : 'text-on-surface-variant',
                        ].join(' ')}
                      >
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="pb-md font-body text-body-sm text-on-surface-variant">
                {t.workbench.volumeUnavailable}
              </p>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-xl lg:col-span-4">
          <section aria-labelledby="schedule-heading">
            <div className="mb-lg flex items-baseline justify-between gap-md border-b border-outline pb-sm">
              <h2
                id="schedule-heading"
                className="font-headline text-headline-md text-on-surface lg:text-[17px] lg:leading-[22px] xl:text-headline-md"
              >
                {t.workbench.upcomingInterviews}
              </h2>
              <span className="shrink-0 whitespace-nowrap font-mono text-mono-sm tabular-nums text-on-surface-variant">
                {interviewCountLabel}
              </span>
            </div>

            {interviewRows.length === 0 ? (
              <div className="py-sm">
                <p className="font-label text-label-lg text-on-surface">
                  {t.workbench.noInterviewsTitle}
                </p>
                <p className="mt-xs max-w-md font-body text-body-sm text-on-surface-variant">
                  {t.workbench.noInterviewsBody}
                </p>
              </div>
            ) : (
              <div className="relative flex flex-col gap-lg border-l border-outline pl-lg">
                {interviewRows.map(({ interview, when }) => (
                  <InterviewItem
                    key={interview.application_id}
                    interview={interview}
                    when={when}
                    now={now}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="border-t border-outline pt-md">
            <span className="mb-sm block font-mono text-eyebrow-mono uppercase text-on-surface-variant">
              {t.workbench.quickActions}
            </span>
            <div className="grid grid-cols-3 gap-sm">
              <QuickAction to="/positions/new" label={t.workbench.postPosition} />
              <QuickAction to="/candidates" label={reviewNewLabel} />
              <QuickAction to="/candidates?source=recommended" label={t.workbench.searchTalent} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function QuickAction({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="group flex min-h-16 flex-col justify-between rounded bg-surface-recessed p-sm text-left transition-colors duration-state-change hover:bg-secondary-container"
    >
      <span className="font-label text-label-sm text-on-surface">{label}</span>
      <span className="mt-sm font-mono text-mono-sm text-on-surface-variant transition-colors group-hover:text-primary">
        →
      </span>
    </Link>
  );
}

function ApplicationRow({
  application,
  salary,
  now,
}: {
  application: LatestApplication;
  salary: number | undefined;
  now: Date;
}) {
  const t = useMessages();
  const { locale } = useLocale();

  const name = application.candidate_name || t.workbench.stateUnknown;
  const position = localizedTitle(application.position_title, locale);
  const meta = [position, application.city].filter(Boolean).join(' · ');
  const salaryLabel =
    salary === undefined
      ? ''
      : salary > 0
        ? formatSalaryCompact(salary, locale)
        : t.workbench.salaryUnset;

  let appliedLabel = '';
  const appliedAt = new Date(application.applied_at);
  if (!Number.isNaN(appliedAt.getTime())) {
    const diff = Math.max(0, now.getTime() - appliedAt.getTime());
    if (diff < 60_000) appliedLabel = t.workbench.appliedJustNow;
    else if (diff < 3_600_000)
      appliedLabel = t.workbench.appliedMinutes.replace('{n}', String(Math.floor(diff / 60_000)));
    else if (diff < 86_400_000)
      appliedLabel = t.workbench.appliedHours.replace('{n}', String(Math.floor(diff / 3_600_000)));
    else
      appliedLabel = t.workbench.appliedDays.replace('{n}', String(Math.floor(diff / 86_400_000)));
  }

  let badgeClass = 'bg-surface-recessed text-on-surface-variant';
  let dotClass = 'bg-on-surface-variant';
  let stateLabel = t.workbench.stateUnknown;
  if (application.state === 'new') {
    badgeClass = 'bg-primary-container text-on-primary-container';
    dotClass = 'bg-primary';
    stateLabel = t.workbench.stateNew;
  } else if (application.state === 'shortlisted') {
    badgeClass = 'bg-secondary-container text-on-secondary-container';
    dotClass = 'bg-on-surface';
    stateLabel = t.workbench.stateShortlisted;
  } else if (application.state === 'interview_invited') {
    badgeClass = 'bg-primary-container text-on-primary-container';
    dotClass = 'bg-primary';
    stateLabel = t.workbench.stateInterviewInvited;
  } else if (application.state === 'not_suitable') {
    badgeClass = 'bg-surface-recessed text-on-surface-variant';
    dotClass = 'bg-on-surface-variant';
    stateLabel = t.workbench.stateNotSuitable;
  }

  return (
    <li className="group -mx-sm rounded px-sm py-md transition-colors duration-state-change hover:bg-surface-recessed">
      <div className="flex flex-col gap-sm sm:flex-row sm:items-center sm:justify-between sm:gap-md">
        <div className="flex min-w-0 items-center gap-md">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary-container font-mono text-mono-sm text-on-secondary-container">
            {initials(name)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-body text-body-md font-medium text-on-surface">{name}</p>
            <p className="truncate font-body text-body-sm text-on-surface-variant">{meta}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-md sm:justify-end sm:gap-lg">
          <div className="text-left sm:text-right">
            {salaryLabel && (
              <p className="font-mono text-mono-md tabular-nums text-on-surface">{salaryLabel}</p>
            )}
            {appliedLabel && (
              <p className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                <time dateTime={application.applied_at}>{appliedLabel}</time>
              </p>
            )}
          </div>
          <span
            className={[
              'inline-flex items-center gap-xs rounded-full px-sm py-xs',
              badgeClass,
            ].join(' ')}
          >
            <span className={['h-1.5 w-1.5 rounded-full', dotClass].join(' ')} aria-hidden="true" />
            <span className="font-label text-label-sm">{stateLabel}</span>
          </span>
        </div>
      </div>
    </li>
  );
}

function InterviewItem({
  interview,
  when,
  now,
}: {
  interview: RecentInterview;
  when: InterviewWhen;
  now: Date;
}) {
  const t = useMessages();
  const { locale } = useLocale();

  const name = interview.candidate_name || t.workbench.stateUnknown;
  const position = localizedTitle(interview.position_title, locale) || t.workbench.interview;
  const headline = `${name} · ${position}`;

  const rawFormat = interview.format?.trim().toLowerCase() ?? '';
  const formatLabel =
    rawFormat === 'online'
      ? t.workbench.online
      : rawFormat === 'onsite'
        ? t.workbench.onsite
        : rawFormat
          ? interview.format.trim()
          : t.workbench.interview;
  const location = interview.location?.trim() ?? '';
  const locationIsUrl = /^https?:\/\//i.test(location);
  const meta = [formatLabel, location && !locationIsUrl ? location : '']
    .filter(Boolean)
    .join(' · ');
  const past = when.sort < now.getTime();

  if (when.isLive) {
    return (
      <div className="relative">
        <span
          className="absolute -left-[31px] top-3 h-3 w-3 rounded-full bg-primary ring-4 ring-primary-container"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-sm rounded bg-primary p-md text-on-primary">
          <div className="flex flex-wrap items-center justify-between gap-sm border-b border-white-hairline pb-sm">
            <span className="inline-flex items-center gap-xs font-mono text-eyebrow-mono font-medium uppercase tabular-nums text-on-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-surface" aria-hidden="true" />
              {t.workbench.liveNow} · {when.label}
            </span>
            {meta && <span className="font-mono text-mono-sm text-on-surface-dark">{meta}</span>}
          </div>
          <div>
            <p className="font-body text-body-md font-medium text-on-primary">{headline}</p>
            {interview.note && (
              <p className="mb-sm font-body text-body-sm text-on-surface-dark">{interview.note}</p>
            )}
            {locationIsUrl && (
              <a
                href={location}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-xs rounded bg-surface px-sm py-xs font-label text-label-sm font-medium text-primary transition-colors duration-state-change hover:bg-primary-container"
              >
                <Video size={14} aria-hidden="true" />
                {t.workbench.joinInterview}
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <span
        className={[
          'absolute -left-[29px] top-1.5 h-2 w-2 rounded-full',
          past ? 'bg-secondary' : 'bg-on-surface',
        ].join(' ')}
        aria-hidden="true"
      />
      <div className="mb-xs flex flex-wrap items-center justify-between gap-sm">
        <span className="font-mono text-mono-sm tabular-nums text-on-surface">{when.label}</span>
        {meta && <span className="font-mono text-mono-sm text-on-surface-variant">{meta}</span>}
      </div>
      <p className="font-body text-body-md font-medium text-on-surface">{headline}</p>
      {interview.note && (
        <p className="font-body text-body-sm text-on-surface-variant">{interview.note}</p>
      )}
      {locationIsUrl && (
        <a
          href={location}
          target="_blank"
          rel="noreferrer"
          className="mt-xs inline-flex items-center gap-xs font-mono text-mono-sm text-primary underline-offset-4 hover:underline"
        >
          <Video size={14} aria-hidden="true" />
          {t.workbench.joinInterview}
        </a>
      )}
    </div>
  );
}
