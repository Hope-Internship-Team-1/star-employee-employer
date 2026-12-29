import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Award, Bookmark, ExternalLink, FileText, Lock, LockOpen, Search, X } from 'lucide-react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useLocale, useMessages } from '../../i18n/context';
import {
  extractResumeFileName,
  formatInterviewWhen,
  formatSalaryCompact,
  formatTimelineRange,
  formatWibSlotPreview,
  initials,
  localizedTitle,
  upcomingWibSlots,
  wibDateTimeToIso,
} from '../../lib/format';
import { ApiError } from '../../services/client';
import {
  getCandidateDetail,
  inviteCandidateToInterview,
  listEmployerCandidates,
  listEmployerPositions,
  markCandidateNotSuitable,
  unlockCandidateResume,
  updateCandidateTags,
  type CandidateCounts,
  type CandidateListItem,
  type CandidateResumeDetail,
  type CandidateSource,
  type CandidateStateFilter,
  type EmployerPosition,
  type LocalizedText,
  type PaginatedCandidatesResult,
} from '../../services/employer';
import { useEmployerSession } from '../../session/sessionContext';

const DEFAULT_EDUCATIONS = ['S1', 'S2', 'D4', 'D3', 'SMK', 'SMA'];
const VALID_SOURCES: readonly CandidateSource[] = ['all', 'direct', 'recommended'];
const VALID_STATES: readonly CandidateStateFilter[] = [
  'all',
  'new',
  'shortlisted',
  'interview_invited',
  'not_suitable',
];

function parseSource(raw: string | null): CandidateSource {
  return VALID_SOURCES.includes(raw as CandidateSource) ? (raw as CandidateSource) : 'all';
}

function parseStateFilter(raw: string | null): CandidateStateFilter {
  return VALID_STATES.includes(raw as CandidateStateFilter) ? (raw as CandidateStateFilter) : 'all';
}

function formatTextOrLocalized(
  value: LocalizedText | string | null | undefined,
  locale: 'en' | 'id',
): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return localizedTitle(value, locale);
}

function formatJobStatus(raw: string): string {
  if (!raw) return '';
  return raw.replace(/_/g, ' ');
}

export default function ResumesPage() {
  const { id } = useParams<{ id?: string }>();
  const [positions, setPositions] = useState<EmployerPosition[]>([]);

  useEffect(() => {
    let active = true;
    listEmployerPositions('all')
      .then((items) => {
        if (active) setPositions(items);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  if (id) {
    return <CandidateDetailView key={id} candidateId={id} positions={positions} />;
  }

  return <CandidatesListView positions={positions} />;
}

function StateBadge({ state }: { state: string }) {
  const t = useMessages();
  let badgeClass = 'bg-surface-recessed text-on-surface-variant';
  let dotClass = 'bg-on-surface-variant';
  let label = t.workbench.stateUnknown;

  if (state === 'new') {
    badgeClass = 'bg-primary-container text-on-primary-container';
    dotClass = 'bg-primary';
    label = t.workbench.stateNew;
  } else if (state === 'shortlisted') {
    badgeClass = 'bg-secondary-container text-on-secondary-container';
    dotClass = 'bg-on-surface';
    label = t.workbench.stateShortlisted;
  } else if (state === 'interview_invited') {
    badgeClass = 'bg-primary-container text-on-primary-container';
    dotClass = 'bg-primary';
    label = t.workbench.stateInterviewInvited;
  } else if (state === 'not_suitable') {
    badgeClass = 'bg-surface-recessed text-on-surface-variant';
    dotClass = 'bg-on-surface-variant';
    label = t.workbench.stateNotSuitable;
  }

  return (
    <span
      className={['inline-flex items-center gap-xs rounded-full px-sm py-xs', badgeClass].join(' ')}
    >
      <span className={['h-1.5 w-1.5 rounded-full', dotClass].join(' ')} aria-hidden="true" />
      <span className="font-label text-label-sm">{label}</span>
    </span>
  );
}

type ListFetchState =
  | { key: string; status: 'ready'; data: PaginatedCandidatesResult }
  | { key: string; status: 'error' };

function CandidatesListView({ positions }: { positions: EmployerPosition[] }) {
  const t = useMessages();
  const { locale } = useLocale();
  const { refresh } = useEmployerSession();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const source = parseSource(searchParams.get('source'));
  const stateFilter = parseStateFilter(searchParams.get('state'));
  const positionId = searchParams.get('position_id') ?? '';
  const city = searchParams.get('city') ?? '';
  const education = searchParams.get('education') ?? '';
  const skills = searchParams.get('skills') ?? '';
  const urlSearch = searchParams.get('search') ?? '';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const [searchDraft, setSearchDraft] = useState(urlSearch);
  const [skillsDraft, setSkillsDraft] = useState(skills);
  const [retryTick, setRetryTick] = useState(0);
  const [fetched, setFetched] = useState<ListFetchState | null>(null);

  const queryKey = `${source}|${stateFilter}|${positionId}|${city}|${education}|${skills}|${urlSearch}|${page}|${retryTick}`;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchDraft.trim() === urlSearch.trim()) return;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (searchDraft.trim()) next.set('search', searchDraft.trim());
          else next.delete('search');
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchDraft, urlSearch, setSearchParams]);

  useEffect(() => {
    let active = true;

    listEmployerCandidates({
      source,
      state: stateFilter,
      position_id: positionId,
      city,
      education,
      skills,
      search: urlSearch,
      page,
      pageSize: 12,
    })
      .then((data) => {
        if (active) setFetched({ key: queryKey, status: 'ready', data });
      })
      .catch((caught: unknown) => {
        if (!active) return;
        if (caught instanceof ApiError && caught.status === 401) {
          refresh().catch(() => undefined);
          return;
        }
        setFetched({ key: queryKey, status: 'error' });
      });

    return () => {
      active = false;
    };
  }, [
    queryKey,
    source,
    stateFilter,
    positionId,
    city,
    education,
    skills,
    urlSearch,
    page,
    refresh,
  ]);

  function updateParam(key: string, value: string) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value && value !== 'all') next.set(key, value);
      else next.delete(key);
      if (key !== 'page') next.delete('page');
      return next;
    });
  }

  function clearAllFilters() {
    setSearchDraft('');
    setSkillsDraft('');
    setSearchParams((prev) => {
      const next = new URLSearchParams();
      const currentSource = prev.get('source');
      if (currentSource && currentSource !== 'all') next.set('source', currentSource);
      return next;
    });
  }

  const loading = fetched?.key !== queryKey;
  const error = fetched?.key === queryKey && fetched.status === 'error';
  const data = fetched?.status === 'ready' ? fetched.data : null;

  const counts: CandidateCounts = data?.counts ?? {
    all: 0,
    new: 0,
    shortlisted: 0,
    interview_invited: 0,
    not_suitable: 0,
  };

  const positionMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const pos of positions) {
      map.set(pos.id, localizedTitle(pos.title, locale));
    }
    if (data) {
      for (const pos of data.filters.positions) {
        if (!map.has(pos.id)) {
          map.set(pos.id, formatTextOrLocalized(pos.title, locale));
        }
      }
    }
    return map;
  }, [positions, data, locale]);

  const cityOptions = useMemo(() => {
    const set = new Set<string>(data?.filters.cities ?? []);
    if (city) set.add(city);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data, city]);

  const educationOptions = useMemo(() => {
    const base = data?.filters.educations.length ? data.filters.educations : DEFAULT_EDUCATIONS;
    const set = new Set<string>(base);
    if (education) set.add(education);
    return Array.from(set);
  }, [data, education]);

  const hasFilters = Boolean(
    stateFilter !== 'all' || positionId || city || education || skills || urlSearch,
  );

  const stateTabs: Array<{ key: CandidateStateFilter; label: string; count: number }> = [
    { key: 'all', label: t.resumes.tabAll, count: counts.all },
    { key: 'new', label: t.resumes.tabNew, count: counts.new },
    { key: 'shortlisted', label: t.resumes.tabShortlisted, count: counts.shortlisted },
    { key: 'interview_invited', label: t.resumes.tabInvited, count: counts.interview_invited },
    { key: 'not_suitable', label: t.resumes.tabNotSuitable, count: counts.not_suitable },
  ];

  const sourceTabs: Array<{ key: CandidateSource; label: string }> = [
    { key: 'all', label: t.resumes.sourceAll },
    { key: 'direct', label: t.resumes.sourceDirect },
    { key: 'recommended', label: t.resumes.sourceRecommended },
  ];

  const now = new Date();
  const backTo = `${location.pathname}${location.search}`;

  return (
    <div className="flex flex-1 flex-col gap-lg">
      <section className="flex flex-wrap items-end justify-between gap-md">
        <div>
          <p className="mb-xs font-mono text-eyebrow-mono uppercase text-on-surface-variant">
            {t.resumes.eyebrow}
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface">{t.resumes.title}</h1>
          <p className="mt-xs font-body text-body-sm text-on-surface-variant">
            {source === 'direct' ? t.resumes.subtitleDirect : t.resumes.subtitleTalent}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t.resumes.eyebrow}
          className="inline-flex rounded border border-outline bg-surface-recessed p-xs"
        >
          {sourceTabs.map((tab) => {
            const active = source === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => updateParam('source', tab.key)}
                className={[
                  'rounded px-md py-xs font-label text-label-sm transition-colors duration-state-change',
                  active
                    ? 'bg-surface-elevated text-on-surface shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-xs border-y border-outline py-sm">
        {stateTabs.map((tab) => {
          const active = stateFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => updateParam('state', tab.key)}
              className={[
                'inline-flex items-center gap-xs rounded-full px-md py-xs font-label text-label-sm transition-colors duration-state-change',
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-recessed text-on-surface-variant hover:bg-secondary-container hover:text-on-surface',
              ].join(' ')}
            >
              <span>{tab.label}</span>
              <span
                className={[
                  'font-mono text-mono-sm tabular-nums',
                  active ? 'text-on-surface-dark' : 'text-on-surface-variant',
                ].join(' ')}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <section className="grid grid-cols-1 gap-sm sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative flex items-center lg:col-span-4">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 text-on-surface-variant"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            placeholder={t.resumes.searchPlaceholder}
            aria-label={t.resumes.searchPlaceholder}
            className="w-full rounded border border-outline bg-surface-elevated py-xs pl-9 pr-sm font-body text-body-sm text-on-surface outline-none transition-colors duration-state-change placeholder:text-ink-muted focus:border-primary"
          />
        </div>

        <select
          value={positionId}
          onChange={(event) => updateParam('position_id', event.target.value)}
          aria-label={t.resumes.allPositions}
          className="w-full rounded border border-outline bg-surface-elevated px-sm py-xs font-body text-body-sm text-on-surface outline-none transition-colors duration-state-change focus:border-primary lg:col-span-3"
        >
          <option value="">{t.resumes.allPositions}</option>
          {Array.from(positionMap.entries()).map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>

        <select
          value={city}
          onChange={(event) => updateParam('city', event.target.value)}
          aria-label={t.resumes.allCities}
          className="w-full rounded border border-outline bg-surface-elevated px-sm py-xs font-body text-body-sm text-on-surface outline-none transition-colors duration-state-change focus:border-primary lg:col-span-2"
        >
          <option value="">{t.resumes.allCities}</option>
          {cityOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <select
          value={education}
          onChange={(event) => updateParam('education', event.target.value)}
          aria-label={t.resumes.allEducations}
          className="w-full rounded border border-outline bg-surface-elevated px-sm py-xs font-body text-body-sm text-on-surface outline-none transition-colors duration-state-change focus:border-primary lg:col-span-1"
        >
          <option value="">{t.resumes.allEducations}</option>
          {educationOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            updateParam('skills', skillsDraft.trim());
          }}
          className="flex items-center gap-xs lg:col-span-2"
        >
          <input
            type="text"
            value={skillsDraft}
            onChange={(event) => setSkillsDraft(event.target.value)}
            onBlur={() => {
              if (skillsDraft.trim() !== skills) updateParam('skills', skillsDraft.trim());
            }}
            placeholder={t.resumes.skillsPlaceholder}
            aria-label={t.resumes.skillsPlaceholder}
            className="w-full rounded border border-outline bg-surface-elevated px-sm py-xs font-mono text-mono-sm text-on-surface outline-none transition-colors duration-state-change placeholder:text-ink-muted focus:border-primary"
          />
        </form>
      </section>

      {(hasFilters || (data && data.filters.skills.length > 0)) && (
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div className="flex flex-wrap items-center gap-xs">
            {(data?.filters.skills ?? []).slice(0, 8).map((skill) => {
              const activeList = skills
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
              const isSelected = activeList.some((s) => s.toLowerCase() === skill.toLowerCase());
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => {
                    const next = isSelected
                      ? activeList.filter((s) => s.toLowerCase() !== skill.toLowerCase())
                      : [...activeList, skill];
                    const joined = next.join(',');
                    setSkillsDraft(joined);
                    updateParam('skills', joined);
                  }}
                  className={[
                    'rounded px-sm py-xs font-mono text-mono-sm transition-colors duration-state-change',
                    isSelected
                      ? 'border border-primary bg-primary-container text-primary'
                      : 'bg-surface-recessed text-on-surface-variant hover:text-on-surface',
                  ].join(' ')}
                >
                  {skill}
                </button>
              );
            })}
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="font-mono text-mono-sm text-primary underline-offset-4 hover:underline"
            >
              {t.resumes.clearFilters}
            </button>
          )}
        </div>
      )}

      {error ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-md rounded-lg border border-outline bg-surface-elevated py-20 text-center">
          <h2 className="font-headline text-headline-md text-on-surface">
            {t.resumes.loadListError}
          </h2>
          <p className="max-w-md font-body text-body-sm text-on-surface-variant">
            {t.common.loadErrorBody}
          </p>
          <button
            type="button"
            onClick={() => setRetryTick((value) => value + 1)}
            className="inline-flex items-center justify-center rounded bg-primary px-md py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-primary-hover"
          >
            {t.common.retry}
          </button>
        </div>
      ) : loading && !data ? (
        <div
          role="status"
          className="flex flex-1 items-center justify-center py-24 font-mono text-mono-md text-on-surface-variant"
        >
          {t.resumes.loadingList}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-sm rounded-lg border border-outline bg-surface-elevated px-md py-20 text-center">
          <p className="font-headline text-headline-md text-on-surface">{t.resumes.emptyTitle}</p>
          <p className="max-w-md font-body text-body-sm text-on-surface-variant">
            {t.resumes.emptyBody}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-sm rounded border border-outline bg-surface px-md py-xs font-label text-label-sm text-on-surface transition-colors duration-state-change hover:bg-surface-recessed"
            >
              {t.resumes.clearFilters}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
              {data.total === 1
                ? t.resumes.resultSummaryOne
                : t.resumes.resultSummary.replace('{total}', String(data.total))}
            </span>
            {loading && (
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {t.common.loading}
              </span>
            )}
          </div>

          <ul className="divide-y divide-outline overflow-hidden rounded-lg border border-outline bg-surface-elevated">
            {data.items.map((candidate) => (
              <CandidateListRow
                key={candidate.id}
                candidate={candidate}
                appliedTitle={
                  (candidate.applied_position_title &&
                    formatTextOrLocalized(candidate.applied_position_title, locale)) ||
                  (candidate.applied_position_id
                    ? (positionMap.get(candidate.applied_position_id) ?? '')
                    : '')
                }
                backTo={backTo}
                now={now}
              />
            ))}
          </ul>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between pt-xs">
              <button
                type="button"
                disabled={data.page <= 1}
                onClick={() => updateParam('page', String(data.page - 1))}
                className="rounded border border-outline bg-surface-elevated px-md py-xs font-label text-label-sm text-on-surface transition-colors duration-state-change hover:bg-surface-recessed disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.resumes.prevPage}
              </button>
              <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                {t.resumes.pageIndicator
                  .replace('{page}', String(data.page))
                  .replace('{totalPages}', String(data.totalPages))}
              </span>
              <button
                type="button"
                disabled={data.page >= data.totalPages}
                onClick={() => updateParam('page', String(data.page + 1))}
                className="rounded border border-outline bg-surface-elevated px-md py-xs font-label text-label-sm text-on-surface transition-colors duration-state-change hover:bg-surface-recessed disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.resumes.nextPage}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CandidateListRow({
  candidate,
  appliedTitle,
  backTo,
  now,
}: {
  candidate: CandidateListItem;
  appliedTitle: string;
  backTo: string;
  now: Date;
}) {
  const t = useMessages();
  const { locale } = useLocale();

  const name = candidate.name || t.workbench.stateUnknown;
  const roleLabel = appliedTitle || candidate.position;
  const metaParts = [roleLabel, candidate.city, candidate.education].filter(Boolean);

  const salaryLabel =
    candidate.expected_salary > 0
      ? `${formatSalaryCompact(candidate.expected_salary, locale)} ${t.resumes.perMonth}`
      : t.workbench.salaryUnset;

  let appliedLabel = '';
  if (candidate.applied_on) {
    const appliedAt = new Date(candidate.applied_on);
    if (!Number.isNaN(appliedAt.getTime())) {
      const diff = Math.max(0, now.getTime() - appliedAt.getTime());
      if (diff < 60_000) appliedLabel = t.workbench.appliedJustNow;
      else if (diff < 3_600_000)
        appliedLabel = t.workbench.appliedMinutes.replace('{n}', String(Math.floor(diff / 60_000)));
      else if (diff < 86_400_000)
        appliedLabel = t.workbench.appliedHours.replace(
          '{n}',
          String(Math.floor(diff / 3_600_000)),
        );
      else
        appliedLabel = t.workbench.appliedDays.replace(
          '{n}',
          String(Math.floor(diff / 86_400_000)),
        );
    }
  }

  return (
    <li>
      <Link
        to={`/candidates/${encodeURIComponent(candidate.id)}`}
        state={{ backTo }}
        className="flex flex-col gap-sm px-md py-md transition-colors duration-state-change hover:bg-surface-recessed sm:flex-row sm:items-center sm:justify-between sm:gap-md"
      >
        <div className="flex min-w-0 items-start gap-md">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-dark font-mono text-mono-sm text-on-surface-dark">
            {initials(name)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-sm">
              <p className="truncate font-title text-title-md text-on-surface">{name}</p>
              {candidate.unlocked && (
                <span className="inline-flex items-center gap-1 rounded bg-surface-recessed px-1.5 py-0.5 font-mono text-mono-sm text-on-surface-variant">
                  <LockOpen size={12} aria-hidden="true" />
                  {t.resumes.contactUnlockedBadge}
                </span>
              )}
              {candidate.saved && (
                <Bookmark
                  size={14}
                  className="shrink-0 fill-primary text-primary"
                  aria-hidden="true"
                />
              )}
            </div>
            {metaParts.length > 0 && (
              <p className="truncate font-body text-body-sm text-on-surface-variant">
                {metaParts.join(' · ')}
              </p>
            )}
            {(candidate.skills.length > 0 || candidate.tags.length > 0) && (
              <div className="mt-xs flex flex-wrap gap-xs">
                {candidate.skills.slice(0, 5).map((skill) => (
                  <span
                    key={skill}
                    className="rounded bg-surface-recessed px-sm py-0.5 font-mono text-mono-sm text-on-surface"
                  >
                    {skill}
                  </span>
                ))}
                {candidate.tags.slice(0, 3).map((tag) => (
                  <span
                    key={`tag-${tag}`}
                    className="rounded-full border border-outline px-sm py-0.5 font-mono text-mono-sm text-on-surface-variant"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-md sm:justify-end sm:gap-lg">
          <div className="text-left sm:text-right">
            <p className="font-mono text-mono-md tabular-nums text-on-surface">{salaryLabel}</p>
            <p className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
              {appliedLabel
                ? `${t.resumes.appliedPrefix} ${appliedLabel}`
                : t.resumes.talentPoolBadge}
            </p>
          </div>
          <StateBadge state={candidate.state} />
        </div>
      </Link>
    </li>
  );
}

type DetailLoadState =
  | { status: 'loading' }
  | { status: 'ready'; detail: CandidateResumeDetail }
  | { status: 'not_found' }
  | { status: 'error' };

function CandidateDetailView({
  candidateId,
  positions,
}: {
  candidateId: string;
  positions: EmployerPosition[];
}) {
  const t = useMessages();
  const { locale } = useLocale();
  const { refresh } = useEmployerSession();
  const location = useLocation();
  const backTo = (location.state as { backTo?: string } | null)?.backTo || '/candidates';

  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DetailLoadState>({ status: 'loading' });
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [notSuitableBusy, setNotSuitableBusy] = useState(false);
  const [tagBusy, setTagBusy] = useState(false);
  const [addingTag, setAddingTag] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getCandidateDetail(candidateId)
      .then((detail) => {
        if (active) setState({ status: 'ready', detail });
      })
      .catch((caught: unknown) => {
        if (!active) return;
        if (caught instanceof ApiError && caught.status === 401) {
          refresh().catch(() => undefined);
          return;
        }
        if (caught instanceof ApiError && caught.status === 404) {
          setState({ status: 'not_found' });
          return;
        }
        setState({ status: 'error' });
      });

    return () => {
      active = false;
    };
  }, [candidateId, attempt, refresh]);

  if (state.status === 'loading') {
    return (
      <div
        role="status"
        className="flex flex-1 items-center justify-center py-24 font-mono text-mono-md text-on-surface-variant"
      >
        {t.resumes.loadingDetail}
      </div>
    );
  }

  if (state.status === 'not_found') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-md py-24 text-center">
        <h1 className="font-headline text-headline-lg text-on-surface">
          {t.resumes.notFoundTitle}
        </h1>
        <p className="max-w-md font-body text-body-md text-on-surface-variant">
          {t.resumes.notFoundBody}
        </p>
        <Link
          to={backTo}
          className="inline-flex items-center gap-xs rounded bg-primary px-md py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-primary-hover"
        >
          <span aria-hidden="true">←</span>
          {t.resumes.backToResumes}
        </Link>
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

  const { detail } = state;
  const displayName = detail.name || t.workbench.stateUnknown;
  const subtitle = [detail.position, detail.city].filter(Boolean).join(' · ') || detail.education;
  const salaryLabel =
    detail.expectedSalary > 0
      ? `${formatSalaryCompact(detail.expectedSalary, locale)} ${t.resumes.perMonth}`
      : t.workbench.salaryUnset;

  async function handleUnlock() {
    if (unlockBusy || detail.unlocked) return;
    setUnlockBusy(true);
    setActionError(null);
    try {
      const result = await unlockCandidateResume(detail.id);
      const refreshed = await getCandidateDetail(detail.id).catch(() => null);
      if (refreshed) {
        setState({
          status: 'ready',
          detail: {
            ...refreshed,
            unlocked: true,
            pointsLeft:
              result.points_left ?? result.remaining_points ?? refreshed.pointsLeft ?? null,
          },
        });
      } else {
        setState({
          status: 'ready',
          detail: {
            ...detail,
            unlocked: true,
            name: result.contact?.name || detail.name,
            email: result.contact?.email || detail.email,
            phone: result.contact?.phone || detail.phone,
            address: result.contact?.address || detail.address,
            resumeUrl: result.contact?.resume_url || detail.resumeUrl,
            pointsLeft: result.points_left ?? result.remaining_points ?? detail.pointsLeft,
          },
        });
      }
    } catch {
      setActionError(t.resumes.actionError);
    } finally {
      setUnlockBusy(false);
    }
  }

  async function handleToggleSave() {
    if (saveBusy) return;
    setSaveBusy(true);
    setActionError(null);
    try {
      const nextSaved = !detail.saved;
      const result = await updateCandidateTags(detail.id, { saved: nextSaved });
      setState({
        status: 'ready',
        detail: {
          ...detail,
          saved: result.saved,
          tags: Array.isArray(result.tags) ? result.tags : detail.tags,
          state: result.state || (nextSaved ? 'shortlisted' : detail.state),
        },
      });
    } catch {
      setActionError(t.resumes.actionError);
    } finally {
      setSaveBusy(false);
    }
  }

  async function handleMarkNotSuitable() {
    if (notSuitableBusy || detail.state === 'not_suitable') return;
    setNotSuitableBusy(true);
    setActionError(null);
    try {
      const primaryAppPos = detail.applications[0]?.position_id || undefined;
      const result = await markCandidateNotSuitable(detail.id, primaryAppPos);
      setState({
        status: 'ready',
        detail: {
          ...detail,
          state: result.state || 'not_suitable',
          saved: false,
        },
      });
    } catch {
      setActionError(t.resumes.actionError);
    } finally {
      setNotSuitableBusy(false);
    }
  }

  async function handleAddTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = newTag.trim();
    if (!cleaned || tagBusy) return;
    if (detail.tags.some((existing) => existing.toLowerCase() === cleaned.toLowerCase())) {
      setNewTag('');
      setAddingTag(false);
      return;
    }
    setTagBusy(true);
    setActionError(null);
    try {
      const result = await updateCandidateTags(detail.id, { add_tags: [cleaned] });
      setState({
        status: 'ready',
        detail: {
          ...detail,
          tags: Array.isArray(result.tags) ? result.tags : [...detail.tags, cleaned],
          saved: typeof result.saved === 'boolean' ? result.saved : detail.saved,
          state: result.state || detail.state,
        },
      });
      setNewTag('');
      setAddingTag(false);
    } catch {
      setActionError(t.resumes.actionError);
    } finally {
      setTagBusy(false);
    }
  }

  async function handleRemoveTag(tagToRemove: string) {
    if (tagBusy) return;
    setTagBusy(true);
    setActionError(null);
    try {
      const result = await updateCandidateTags(detail.id, { remove_tags: [tagToRemove] });
      setState({
        status: 'ready',
        detail: {
          ...detail,
          tags: Array.isArray(result.tags)
            ? result.tags
            : detail.tags.filter((tag) => tag !== tagToRemove),
        },
      });
    } catch {
      setActionError(t.resumes.actionError);
    } finally {
      setTagBusy(false);
    }
  }

  const selfQuoteParts = [
    detail.selfEvaluation?.summary,
    detail.selfEvaluation?.strengths,
    detail.careerPlan?.plan,
  ].filter(Boolean);

  const hasAnyDossierModule = Boolean(
    detail.workHistories.length ||
    detail.internships.length ||
    detail.educations.length ||
    detail.projects.length ||
    detail.skills.length ||
    detail.languages.length ||
    detail.certificates.length ||
    detail.honours.length ||
    detail.courseBadges.length ||
    selfQuoteParts.length,
  );

  const cleanResumeUrl =
    detail.unlocked && detail.resumeUrl && !detail.resumeUrl.includes('*') ? detail.resumeUrl : '';
  const pdfFileName = extractResumeFileName(detail.resumeUrl, displayName);
  const now = new Date();

  const unlockCaption = detail.unlocked
    ? detail.pointsLeft !== null
      ? t.resumes.unlockedCaptionWithPoints.replace('{points}', String(detail.pointsLeft))
      : t.resumes.unlockedCaptionDefault
    : detail.pointsLeft !== null
      ? t.resumes.unlockCaptionWithPoints.replace('{points}', String(detail.pointsLeft))
      : t.resumes.unlockCaptionDefault;

  return (
    <div className="flex flex-1 flex-col gap-xl">
      <header className="flex flex-wrap items-center justify-between gap-md border-b border-outline pb-md">
        <div className="flex flex-wrap items-center gap-md sm:gap-lg">
          <Link
            to={backTo}
            className="inline-flex items-center gap-xs font-label text-label-sm text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
          >
            <span aria-hidden="true">←</span>
            <span>{t.resumes.backToResumes}</span>
          </Link>
          <span className="hidden text-outline sm:inline" aria-hidden="true">
            |
          </span>
          <div className="flex items-center gap-md">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-dark font-mono text-mono-sm text-on-surface-dark">
              {initials(displayName)}
            </div>
            <div>
              <h1 className="font-headline text-headline-md text-on-surface">{displayName}</h1>
              {subtitle && (
                <p className="font-body text-body-sm text-on-surface-variant">{subtitle}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-md">
          <span className="font-mono text-mono-md tabular-nums text-on-surface">{salaryLabel}</span>
          <StateBadge state={detail.state} />
        </div>
      </header>

      {banner && (
        <div
          role="status"
          className="flex items-center justify-between gap-md rounded border border-primary bg-primary-container px-md py-sm font-body text-body-sm text-on-primary-container"
        >
          <span>{banner}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label={t.common.close}
            className="text-on-surface-variant hover:text-on-surface"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {actionError && (
        <p
          role="alert"
          className="rounded border border-primary bg-primary-container px-md py-sm font-body text-body-sm text-primary"
        >
          {actionError}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-xl lg:grid-cols-12">
        <article className="flex flex-col gap-xl rounded-lg border border-outline bg-surface-elevated p-lg shadow-[0_8px_30px_rgba(36,33,29,0.06)] sm:p-2xl lg:col-span-8">
          {detail.applications.length > 0 && (
            <section className="flex flex-col gap-sm border-b border-outline pb-lg">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.resumes.applicationsSection}
              </span>
              <div className="flex flex-col gap-sm pt-xs">
                {detail.applications.map((app) => {
                  const posTitle =
                    formatTextOrLocalized(app.position_title, locale) ||
                    positions.find((p) => p.id === app.position_id)?.title[locale] ||
                    app.position_id;
                  const interviewWhen = app.interview_at
                    ? formatInterviewWhen(app.interview_at, now, locale)
                    : null;
                  return (
                    <div
                      key={app.id}
                      className="flex flex-col gap-xs rounded bg-surface-recessed px-md py-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-sm">
                        <span className="font-body text-body-sm font-medium text-on-surface">
                          {posTitle}
                        </span>
                        <StateBadge state={app.state || detail.state} />
                      </div>
                      {interviewWhen && (
                        <p className="font-mono text-mono-sm text-primary">
                          {t.resumes.interviewScheduled}: {interviewWhen.label}
                          {app.format ? ` · ${app.format}` : ''}
                          {app.location ? ` · ${app.location}` : ''}
                        </p>
                      )}
                      {app.message && (
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {app.message}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="flex flex-col gap-sm border-b border-outline pb-lg">
            <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
              {t.resumes.jobIntentionSection}
            </span>
            <div className="grid grid-cols-2 gap-md pt-xs md:grid-cols-4">
              <div>
                <span className="block font-mono text-mono-sm text-on-surface-variant">
                  {t.resumes.targetRole}
                </span>
                <span className="font-body text-body-sm font-medium text-on-surface">
                  {detail.jobIntention.targetRole || t.resumes.unsetValue}
                </span>
              </div>
              <div>
                <span className="block font-mono text-mono-sm text-on-surface-variant">
                  {t.resumes.preferredCity}
                </span>
                <span className="font-body text-body-sm font-medium text-on-surface">
                  {detail.jobIntention.preferredCity || t.resumes.unsetValue}
                </span>
              </div>
              <div>
                <span className="block font-mono text-mono-sm text-on-surface-variant">
                  {t.resumes.availability}
                </span>
                <span className="font-mono text-mono-sm text-on-surface">
                  {formatJobStatus(detail.jobIntention.availability) || t.resumes.unsetValue}
                </span>
              </div>
              <div>
                <span className="block font-mono text-mono-sm text-on-surface-variant">
                  {t.resumes.workMode}
                </span>
                <span className="font-body text-body-sm font-medium text-on-surface">
                  {detail.jobIntention.workMode || detail.education || t.resumes.unsetValue}
                </span>
              </div>
            </div>
          </section>

          {detail.workHistories.length > 0 && (
            <section className="flex flex-col gap-md border-b border-outline pb-lg">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.resumes.workHistorySection}
              </span>
              <div className="flex flex-col gap-lg">
                {detail.workHistories.map((work) => (
                  <div key={work.id} className="grid grid-cols-1 gap-md md:grid-cols-4">
                    <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                      {formatTimelineRange(
                        work.start_date,
                        work.end_date,
                        t.resumes.present,
                        locale,
                      )}
                    </span>
                    <div className="flex flex-col gap-xs md:col-span-3">
                      <h2 className="font-title text-title-md text-on-surface">
                        {[work.position, work.company_name].filter(Boolean).join(' · ')}
                      </h2>
                      {work.description && (
                        <p className="whitespace-pre-line font-body text-body-sm text-on-surface-variant">
                          {work.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {detail.internships.length > 0 && (
            <section className="flex flex-col gap-md border-b border-outline pb-lg">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.resumes.internshipsSection}
              </span>
              <div className="flex flex-col gap-lg">
                {detail.internships.map((intern) => (
                  <div key={intern.id} className="grid grid-cols-1 gap-md md:grid-cols-4">
                    <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                      {formatTimelineRange(
                        intern.start_date,
                        intern.end_date,
                        t.resumes.present,
                        locale,
                      )}
                    </span>
                    <div className="flex flex-col gap-xs md:col-span-3">
                      <h2 className="font-title text-title-md text-on-surface">
                        {[intern.position, intern.organisation].filter(Boolean).join(' · ')}
                      </h2>
                      {intern.description && (
                        <p className="whitespace-pre-line font-body text-body-sm text-on-surface-variant">
                          {intern.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {detail.educations.length > 0 && (
            <section className="flex flex-col gap-md border-b border-outline pb-lg">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.resumes.educationSection}
              </span>
              <div className="flex flex-col gap-md">
                {detail.educations.map((edu) => {
                  const degreeLine = [edu.level, edu.major].filter(Boolean).join(' ');
                  const gpaLine =
                    edu.gpa && edu.gpa > 0
                      ? t.resumes.gpaLabel.replace('{gpa}', edu.gpa.toFixed(2))
                      : '';
                  return (
                    <div key={edu.id} className="grid grid-cols-1 gap-md md:grid-cols-4">
                      <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                        {formatTimelineRange(
                          edu.start_year,
                          edu.end_year,
                          t.resumes.present,
                          locale,
                        )}
                      </span>
                      <div className="md:col-span-3">
                        <p className="font-body text-body-md font-medium text-on-surface">
                          {edu.school}
                        </p>
                        {(degreeLine || gpaLine) && (
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {[degreeLine, gpaLine].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {detail.projects.length > 0 && (
            <section className="flex flex-col gap-sm border-b border-outline pb-lg">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.resumes.projectsSection}
              </span>
              <div className="flex flex-col gap-md pt-xs">
                {detail.projects.map((proj) => (
                  <div key={proj.id} className="flex flex-col gap-xs">
                    <div className="flex flex-wrap items-center gap-sm">
                      <p className="font-body text-body-sm text-on-surface">
                        <span className="font-medium">
                          {[proj.name, proj.role].filter(Boolean).join(' · ')}
                          {proj.description ? ': ' : ''}
                        </span>
                        {proj.description}
                      </p>
                      {proj.link && /^https?:\/\//i.test(proj.link) && (
                        <a
                          href={proj.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-mono-sm text-primary hover:underline"
                        >
                          <ExternalLink size={12} aria-hidden="true" />
                          <span>Link</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(detail.skills.length > 0 ||
            detail.languages.length > 0 ||
            detail.certificates.length > 0) && (
            <section className="grid grid-cols-1 gap-xl border-b border-outline pb-lg md:grid-cols-2">
              <div className="flex flex-col gap-sm">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.resumes.skillsSection}
                </span>
                <div className="flex flex-wrap gap-xs">
                  {detail.skills.length === 0 ? (
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {t.resumes.unsetValue}
                    </span>
                  ) : (
                    detail.skills.map((skill) => (
                      <span
                        key={skill.id}
                        className="rounded bg-surface-recessed px-sm py-xs font-mono text-mono-sm text-on-surface"
                      >
                        {skill.name}
                        {skill.years ? ` · ${skill.years}y` : ''}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-sm">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.resumes.languagesCertsSection}
                </span>
                {detail.languages.length === 0 && detail.certificates.length === 0 ? (
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    {t.resumes.unsetValue}
                  </span>
                ) : (
                  <div className="grid grid-cols-2 gap-x-md gap-y-xs font-mono text-mono-sm text-on-surface">
                    {detail.languages.map((lang) => (
                      <div key={lang.id} className="contents">
                        <span className="truncate">{lang.language}</span>
                        <span className="truncate text-on-surface-variant">
                          {[lang.certificate, lang.score].filter(Boolean).join(' ') ||
                            t.resumes.unsetValue}
                        </span>
                      </div>
                    ))}
                    {detail.certificates.map((cert) => (
                      <div key={cert.id} className="contents">
                        <span className="truncate">{cert.name}</span>
                        <span className="truncate text-on-surface-variant">
                          {[cert.date?.slice(0, 4), cert.issuer].filter(Boolean).join(' · ') ||
                            t.resumes.unsetValue}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {(detail.honours.length > 0 || detail.courseBadges.length > 0) && (
            <section className="flex flex-col gap-sm border-b border-outline pb-lg">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.resumes.honoursSection}
              </span>
              <div className="flex flex-wrap gap-xs pt-xs">
                {detail.courseBadges.map((badge) => (
                  <span
                    key={badge.key}
                    className="inline-flex items-center gap-xs rounded-full bg-primary-container px-sm py-xs font-mono text-mono-sm text-on-primary-container"
                  >
                    <Award size={13} className="text-primary" aria-hidden="true" />
                    {formatTextOrLocalized(badge.title, locale)}
                  </span>
                ))}
                {detail.honours.map((honour) => (
                  <span
                    key={honour.id}
                    className="rounded bg-surface-recessed px-sm py-xs font-mono text-mono-sm text-on-surface"
                  >
                    {[honour.title, honour.issuer].filter(Boolean).join(' · ')}
                  </span>
                ))}
              </div>
            </section>
          )}

          {selfQuoteParts.length > 0 && (
            <section className="flex flex-col gap-sm border-b border-outline pb-lg">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.resumes.selfEvalSection}
              </span>
              <blockquote className="border-l-2 border-primary pl-md font-body text-body-md italic text-on-surface">
                &ldquo;{selfQuoteParts.join(' ')}&rdquo;
              </blockquote>
              {detail.careerPlan &&
                (detail.careerPlan.target_role || detail.careerPlan.timeline) && (
                  <p className="font-mono text-mono-sm text-on-surface-variant">
                    {t.resumes.careerTargetPrefix}{' '}
                    {[
                      detail.careerPlan.target_role,
                      detail.careerPlan.target_city,
                      detail.careerPlan.timeline,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
            </section>
          )}

          {!hasAnyDossierModule && (
            <section className="border-b border-outline pb-lg">
              <p className="font-body text-body-sm text-on-surface-variant">
                {t.resumes.emptyDossier}
              </p>
            </section>
          )}

          <div className="flex flex-wrap items-center justify-between gap-md pt-xs">
            <div className="flex items-center gap-sm">
              <FileText size={20} className="shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="font-body text-body-sm font-medium text-on-surface">{pdfFileName}</p>
                <p className="font-mono text-mono-sm text-on-surface-variant">
                  {!detail.unlocked
                    ? t.resumes.pdfLockedHint
                    : cleanResumeUrl
                      ? t.resumes.pdfUploaded
                      : t.resumes.pdfUnavailable}
                </p>
              </div>
            </div>
            {cleanResumeUrl ? (
              <a
                href={cleanResumeUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded border border-outline px-md py-xs font-label text-label-sm text-on-surface transition-colors duration-state-change hover:bg-surface-recessed"
              >
                {t.resumes.downloadPdf}
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded border border-outline px-md py-xs font-label text-label-sm text-on-surface opacity-50"
              >
                {t.resumes.downloadPdf}
              </button>
            )}
          </div>
        </article>

        <aside className="flex flex-col gap-lg lg:sticky lg:top-[68px] lg:col-span-4">
          <div className="flex flex-col gap-md rounded-lg bg-primary p-lg text-on-primary">
            <div className="flex items-center justify-between border-b border-white-hairline pb-sm">
              <span className="font-mono text-eyebrow-mono uppercase text-on-primary">
                {detail.unlocked ? t.resumes.contactUnlocked : t.resumes.contactLocked}
              </span>
              {detail.unlocked ? (
                <LockOpen size={18} aria-hidden="true" />
              ) : (
                <Lock size={18} aria-hidden="true" />
              )}
            </div>

            <div className="flex flex-col gap-sm border-b border-white-hairline py-xs pb-md">
              <div>
                <span className="block font-mono text-mono-sm text-on-surface-dark">
                  {t.resumes.emailLabel}
                </span>
                {detail.unlocked ? (
                  detail.email ? (
                    <a
                      href={`mailto:${detail.email}`}
                      className="break-all font-mono text-mono-md text-on-primary underline-offset-4 hover:underline"
                    >
                      {detail.email}
                    </a>
                  ) : (
                    <span className="font-mono text-mono-md text-on-surface-dark">
                      {t.resumes.contactNotProvided}
                    </span>
                  )
                ) : (
                  <span
                    aria-hidden="true"
                    className="select-none font-mono text-mono-md text-on-primary blur-[4px]"
                  >
                    {detail.email && !detail.email.includes('*')
                      ? detail.email
                      : 'raka.pratama@gmail.com'}
                  </span>
                )}
              </div>

              <div>
                <span className="block font-mono text-mono-sm text-on-surface-dark">
                  {t.resumes.whatsappLabel}
                </span>
                {detail.unlocked ? (
                  detail.phone ? (
                    <a
                      href={`https://wa.me/${detail.phone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-mono-md text-on-primary underline-offset-4 hover:underline"
                    >
                      {detail.phone}
                    </a>
                  ) : (
                    <span className="font-mono text-mono-md text-on-surface-dark">
                      {t.resumes.contactNotProvided}
                    </span>
                  )
                ) : (
                  <span
                    aria-hidden="true"
                    className="select-none font-mono text-mono-md text-on-primary blur-[4px]"
                  >
                    {detail.phone && !detail.phone.includes('*')
                      ? detail.phone
                      : '+62 812-8840-1920'}
                  </span>
                )}
              </div>

              {detail.unlocked && detail.address && (
                <div>
                  <span className="block font-mono text-mono-sm text-on-surface-dark">
                    {t.resumes.addressLabel}
                  </span>
                  <span className="font-body text-body-sm text-on-primary">{detail.address}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleUnlock}
              disabled={detail.unlocked || unlockBusy}
              className="w-full rounded bg-surface px-md py-sm font-label text-label-lg font-medium text-primary transition-colors duration-state-change hover:bg-primary-container disabled:cursor-default disabled:opacity-65"
            >
              {unlockBusy
                ? t.resumes.unlockingButton
                : detail.unlocked
                  ? t.resumes.unlockedButton
                  : detail.pointsLeft !== null
                    ? t.resumes.unlockButton
                    : t.resumes.unlockButtonNoPoints}
            </button>
            <p className="text-center font-mono text-mono-sm text-on-surface-dark">
              {unlockCaption}
            </p>
          </div>

          <div className="flex flex-col gap-sm">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="w-full rounded border border-primary px-md py-sm font-label text-label-lg text-primary transition-colors duration-state-change hover:bg-primary-container"
            >
              {t.resumes.inviteButton}
            </button>

            <button
              type="button"
              onClick={handleToggleSave}
              disabled={saveBusy}
              aria-pressed={detail.saved}
              className={[
                'inline-flex w-full items-center justify-center gap-xs rounded border px-md py-sm font-label text-label-lg transition-colors duration-state-change disabled:opacity-60',
                detail.saved
                  ? 'border-secondary bg-secondary-container text-on-secondary-container'
                  : 'border-outline bg-surface text-on-surface hover:bg-surface-recessed',
              ].join(' ')}
            >
              <Bookmark
                size={16}
                className={detail.saved ? 'fill-primary text-primary' : ''}
                aria-hidden="true"
              />
              {detail.saved ? t.resumes.savedButton : t.resumes.saveButton}
            </button>

            <button
              type="button"
              onClick={handleMarkNotSuitable}
              disabled={notSuitableBusy || detail.state === 'not_suitable'}
              className="w-full rounded px-md py-xs font-label text-label-sm text-on-surface-variant transition-colors duration-state-change hover:text-on-surface disabled:cursor-default disabled:opacity-50"
            >
              {detail.state === 'not_suitable'
                ? t.resumes.markedNotSuitable
                : t.resumes.notSuitableButton}
            </button>
          </div>

          <div className="flex flex-col gap-sm border-t border-outline pt-md">
            <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
              {t.resumes.internalTagsSection}
            </span>
            <div className="flex flex-wrap items-center gap-xs">
              {detail.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full bg-surface-recessed px-sm py-xs font-mono text-mono-sm text-on-surface"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    disabled={tagBusy}
                    onClick={() => handleRemoveTag(tag)}
                    aria-label={t.resumes.removeTagLabel.replace('{tag}', tag)}
                    className="text-on-surface-variant hover:text-primary"
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ))}

              {addingTag ? (
                <form onSubmit={handleAddTag} className="inline-flex items-center">
                  <input
                    autoFocus
                    type="text"
                    maxLength={40}
                    value={newTag}
                    onChange={(event) => setNewTag(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        setAddingTag(false);
                        setNewTag('');
                      }
                    }}
                    onBlur={() => {
                      if (!newTag.trim()) setAddingTag(false);
                    }}
                    placeholder={t.resumes.tagInputPlaceholder}
                    className="w-44 rounded-full border border-primary bg-surface-elevated px-sm py-xs font-mono text-mono-sm text-on-surface outline-none"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingTag(true)}
                  className="rounded-full border border-outline px-sm py-xs font-mono text-mono-sm text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
                >
                  {t.resumes.addTagButton}
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      {inviteOpen && (
        <InviteInterviewModal
          detail={detail}
          positions={positions}
          onClose={() => setInviteOpen(false)}
          onInvited={(result) => {
            setInviteOpen(false);
            setBanner(t.resumes.inviteSentBanner.replace('{name}', displayName));
            const matchingPos = positions.find((p) => p.id === result.position_id);
            const updatedApp = {
              id: result.application_id || `inv-${Date.now()}`,
              position_id: result.position_id,
              position_title: matchingPos ? matchingPos.title : result.position_id,
              applied_at: new Date().toISOString(),
              state: result.state || 'interview_invited',
              interview_at: result.interview_at,
              format: result.format,
              location: result.location,
              note: result.note,
              message: '',
              attachment_url: '',
            };
            const existingIdx = detail.applications.findIndex(
              (app) => app.position_id === result.position_id,
            );
            const nextApps =
              existingIdx >= 0
                ? detail.applications.map((app, i) =>
                    i === existingIdx ? { ...app, ...updatedApp } : app,
                  )
                : [updatedApp, ...detail.applications];

            setState({
              status: 'ready',
              detail: {
                ...detail,
                state: result.state || 'interview_invited',
                applications: nextApps,
              },
            });
          }}
        />
      )}
    </div>
  );
}

function InviteInterviewModal({
  detail,
  positions,
  onClose,
  onInvited,
}: {
  detail: CandidateResumeDetail;
  positions: EmployerPosition[];
  onClose: () => void;
  onInvited: (result: {
    application_id: string;
    position_id: string;
    state: string;
    interview_at: string;
    format: string;
    location: string;
    note: string;
  }) => void;
}) {
  const t = useMessages();
  const { locale } = useLocale();
  const { session } = useEmployerSession();

  const selectablePositions = useMemo(() => {
    const live = positions.filter((p) => p.state === 'live');
    return live.length > 0 ? live : positions.filter((p) => p.state !== 'recycled');
  }, [positions]);

  const slots = useMemo(() => upcomingWibSlots(new Date(), locale), [locale]);

  const initialPosId =
    detail.applications.find((app) => selectablePositions.some((p) => p.id === app.position_id))
      ?.position_id ??
    selectablePositions[0]?.id ??
    '';

  const defaultOnsite =
    selectablePositions.find((p) => p.id === initialPosId)?.address ||
    (session ? `${session.company.city} HQ` : '');

  const [positionId, setPositionId] = useState(initialPosId);
  const [dateKey, setDateKey] = useState(slots[0]?.date ?? '');
  const [timeHHMM, setTimeHHMM] = useState(slots[0]?.time ?? '10:00');
  const [format, setFormat] = useState<'online' | 'onsite'>('online');
  const [onlineUrl, setOnlineUrl] = useState('https://meet.google.com/');
  const [onsiteRoom, setOnsiteRoom] = useState(defaultOnsite);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting) onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const candidateName = detail.name || t.workbench.stateUnknown;
  const companyName = session?.company.name ?? 'Employment Star';
  const senderName = session?.user.name ?? '';

  const selectedPosition = selectablePositions.find((p) => p.id === positionId);
  const selectedPositionTitle = selectedPosition
    ? localizedTitle(selectedPosition.title, locale)
    : detail.position;

  const whenPreview = formatWibSlotPreview(dateKey, timeHHMM, locale) || `${dateKey} · ${timeHHMM}`;
  const activeLocation = format === 'online' ? onlineUrl.trim() : onsiteRoom.trim();
  const cleanOnlinePreview = (onlineUrl.trim() || 'meet.google.com').replace(/^https?:\/\//i, '');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const iso = wibDateTimeToIso(dateKey, timeHHMM);
    if (!positionId || !iso) {
      setError(t.resumes.inviteValidationError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const result = await inviteCandidateToInterview(detail.id, {
        position_id: positionId,
        interview_at: iso,
        format,
        location: activeLocation || undefined,
        note: note.trim() || undefined,
      });
      onInvited(result);
    } catch (caught) {
      if (caught instanceof ApiError) setError(caught.message);
      else setError(t.resumes.actionError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="presentation"
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-dark/30 p-4 sm:p-xl"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[760px] flex-col overflow-hidden rounded-lg border border-outline bg-surface-elevated shadow-[0_8px_30px_rgba(36,33,29,0.06)]"
      >
        <header className="flex items-center justify-between gap-md border-b border-outline px-lg py-md">
          <div className="flex min-w-0 items-center gap-md">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-dark font-mono text-mono-sm text-on-surface-dark">
              {initials(candidateName)}
            </div>
            <div className="min-w-0">
              <h2
                id="invite-modal-title"
                className="truncate font-title text-title-md text-on-surface"
              >
                {t.resumes.inviteModalTitle.replace('{name}', candidateName)}
              </h2>
              <p className="truncate font-body text-body-sm text-on-surface-variant">
                {[detail.position, detail.city].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={t.resumes.closeModal}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-on-surface-variant transition-colors duration-state-change hover:bg-surface-recessed hover:text-on-surface"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="grid grid-cols-1 divide-y divide-outline md:grid-cols-2 md:divide-x md:divide-y-0">
            <div className="flex flex-col gap-md p-lg">
              {selectablePositions.length === 0 ? (
                <div className="rounded border border-outline bg-surface-recessed p-sm font-body text-body-sm text-on-surface-variant">
                  <p>{t.resumes.noLivePositions}</p>
                  <Link
                    to="/positions/new"
                    className="mt-xs inline-block font-label text-label-sm text-primary hover:underline"
                  >
                    {t.resumes.createPositionLink}
                  </Link>
                </div>
              ) : (
                <label className="flex flex-col gap-xs">
                  <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                    {t.resumes.positionLabel}
                  </span>
                  <select
                    value={positionId}
                    onChange={(event) => {
                      const nextId = event.target.value;
                      setPositionId(nextId);
                      const nextAddr = selectablePositions.find((p) => p.id === nextId)?.address;
                      if (nextAddr && !onsiteRoom) setOnsiteRoom(nextAddr);
                    }}
                    className="w-full border-b border-outline bg-transparent px-0 py-xs font-body text-body-sm text-on-surface outline-none focus:border-primary"
                  >
                    {selectablePositions.map((pos) => (
                      <option key={pos.id} value={pos.id}>
                        {localizedTitle(pos.title, locale)}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.resumes.dateTimeLabel}
                </span>
                <div className="flex flex-wrap gap-xs pt-xs">
                  {slots.map((slot) => {
                    const selected = slot.date === dateKey && slot.time === timeHHMM;
                    return (
                      <button
                        key={`${slot.date}-${slot.time}`}
                        type="button"
                        onClick={() => {
                          setDateKey(slot.date);
                          setTimeHHMM(slot.time);
                        }}
                        className={[
                          'rounded border px-sm py-xs font-mono text-mono-sm transition-colors duration-state-change',
                          selected
                            ? 'border-primary bg-primary-container text-primary-hover'
                            : 'border-outline bg-surface-recessed text-on-surface-variant hover:text-on-surface',
                        ].join(' ')}
                      >
                        {slot.chipLabel}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-xs grid grid-cols-2 gap-sm">
                  <input
                    type="date"
                    required
                    aria-label={t.resumes.customDateLabel}
                    value={dateKey}
                    onChange={(event) => setDateKey(event.target.value)}
                    className="w-full border-b border-outline bg-transparent px-0 py-xs font-mono text-mono-sm text-on-surface outline-none focus:border-primary"
                  />
                  <input
                    type="time"
                    required
                    aria-label={t.resumes.customTimeLabel}
                    value={timeHHMM}
                    onChange={(event) => setTimeHHMM(event.target.value)}
                    className="w-full border-b border-outline bg-transparent px-0 py-xs font-mono text-mono-sm text-on-surface outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.resumes.formatLabel}
                </span>
                <div className="grid grid-cols-2 rounded border border-outline bg-surface-recessed p-xs">
                  <button
                    type="button"
                    onClick={() => setFormat('online')}
                    className={[
                      'rounded py-xs font-label text-label-sm transition-colors duration-state-change',
                      format === 'online'
                        ? 'bg-surface-elevated text-on-surface'
                        : 'text-on-surface-variant hover:text-on-surface',
                    ].join(' ')}
                  >
                    {t.resumes.formatOnline}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('onsite')}
                    className={[
                      'rounded py-xs font-label text-label-sm transition-colors duration-state-change',
                      format === 'onsite'
                        ? 'bg-surface-elevated text-on-surface'
                        : 'text-on-surface-variant hover:text-on-surface',
                    ].join(' ')}
                  >
                    {t.resumes.formatOnsite}
                  </button>
                </div>
              </div>

              {format === 'online' ? (
                <label className="flex flex-col gap-xs">
                  <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                    {t.resumes.onlineUrlLabel}
                  </span>
                  <input
                    type="url"
                    value={onlineUrl}
                    onChange={(event) => setOnlineUrl(event.target.value)}
                    placeholder={t.resumes.onlineUrlPlaceholder}
                    className="w-full border-b border-outline bg-transparent px-0 py-xs font-mono text-mono-sm text-on-surface outline-none placeholder:text-ink-muted focus:border-primary"
                  />
                </label>
              ) : (
                <label className="flex flex-col gap-xs">
                  <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                    {t.resumes.onsiteLocationLabel}
                  </span>
                  <input
                    type="text"
                    maxLength={255}
                    value={onsiteRoom}
                    onChange={(event) => setOnsiteRoom(event.target.value)}
                    placeholder={t.resumes.onsiteLocationPlaceholder}
                    className="w-full border-b border-outline bg-transparent px-0 py-xs font-body text-body-sm text-on-surface outline-none placeholder:text-ink-muted focus:border-primary"
                  />
                </label>
              )}

              <label className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.resumes.notesLabel}
                </span>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={t.resumes.notesPlaceholder}
                  className="w-full resize-none border-b border-outline bg-transparent px-0 py-xs font-body text-body-sm text-on-surface outline-none placeholder:text-ink-muted focus:border-primary"
                />
              </label>
            </div>

            <div className="flex flex-col gap-md bg-surface-recessed p-lg">
              <div className="flex items-center justify-between">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.resumes.previewEyebrow}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {t.resumes.previewChannels}
                </span>
              </div>

              <div className="flex flex-col gap-sm rounded-lg border border-outline bg-surface-elevated p-md">
                <p className="font-mono text-mono-sm text-on-surface-variant">
                  {t.resumes.previewTo.replace('{name}', candidateName)}
                </p>
                <p className="font-body text-body-sm font-medium text-on-surface">
                  {t.resumes.previewSubject.replace('{company}', companyName)}
                </p>
                <div className="flex flex-col gap-sm border-t border-outline pt-sm font-body text-body-sm text-on-surface">
                  <p>{t.resumes.previewGreeting.replace('{name}', candidateName)}</p>
                  <p>
                    {t.resumes.previewIntro}{' '}
                    <span className="font-medium">{selectedPositionTitle}</span>.
                  </p>
                  <div className="flex flex-col gap-xs rounded bg-surface-recessed p-sm font-mono text-mono-sm text-on-surface">
                    <span>{t.resumes.previewWhen.replace('{when}', whenPreview)}</span>
                    <span className="break-all">
                      {format === 'online'
                        ? t.resumes.previewWhereOnline.replace('{location}', cleanOnlinePreview)
                        : t.resumes.previewWhereOnsite.replace(
                            '{location}',
                            onsiteRoom.trim() || companyName,
                          )}
                    </span>
                  </div>
                  {note.trim() && (
                    <p className="whitespace-pre-line text-on-surface-variant">{note.trim()}</p>
                  )}
                  <p>
                    {t.resumes.previewSignoff}
                    <br />
                    {[senderName, companyName].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="px-lg pt-sm font-body text-body-sm text-primary">
              {error}
            </p>
          )}

          <footer className="flex items-center justify-end gap-sm border-t border-outline px-lg py-md">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded px-md py-sm font-label text-label-sm text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
            >
              {t.resumes.cancelButton}
            </button>
            <button
              type="submit"
              disabled={submitting || selectablePositions.length === 0}
              className="rounded bg-primary px-md py-sm font-label text-label-sm text-on-primary transition-colors duration-state-change hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? t.resumes.sendingInviteButton : t.resumes.sendInviteButton}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
