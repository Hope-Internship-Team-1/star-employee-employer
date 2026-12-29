import { useEffect, useState } from 'react';
import { Copy, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useLocale, useMessages } from '../../i18n/context';
import { formatSalaryCompact, initials, localizedTitle } from '../../lib/format';
import { ApiError } from '../../services/client';
import {
  copyEmployerPosition,
  deleteEmployerPosition,
  listEmployerPositions,
  normalizePositionState,
  publishEmployerPosition,
  refreshEmployerPosition,
  takeDownEmployerPosition,
  type EmployerPosition,
  type EmployerPositionsCounts,
  type EmployerPositionsResponse,
  type PositionState,
} from '../../services/positions';
import { useEmployerSession } from '../../session/sessionContext';

const PAGE_SIZE = 10;

const EMPTY_COUNTS: EmployerPositionsCounts = {
  live: 0,
  to_publish: 0,
  recycled: 0,
};

type SalaryFilter = 'all' | 'under10' | '10to20' | 'over20';

function fill(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function formatSalaryRange(
  min: number | undefined,
  max: number | undefined,
  locale: 'en' | 'id',
  unsetLabel: string,
): string {
  const a = min && min > 0 ? formatSalaryCompact(min, locale) : '';
  const b = max && max > 0 ? formatSalaryCompact(max, locale) : '';
  if (a && b) return `${a} – ${b}`;
  if (a) return `${a}+`;
  if (b) return b;
  return unsetLabel;
}

function formatShortDate(iso: string | undefined, locale: 'en' | 'id'): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

function matchesSalary(position: EmployerPosition, filter: SalaryFilter): boolean {
  if (filter === 'all') return true;
  const max = position.salaryMax ?? position.salaryMin ?? 0;
  if (max <= 0) return false;
  if (filter === 'under10') return max < 10_000_000;
  if (filter === '10to20') return max >= 10_000_000 && max <= 20_000_000;
  return max > 20_000_000;
}

export default function PositionsPage() {
  const t = useMessages();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const { session, refresh } = useEmployerSession();

  const [tab, setTab] = useState<PositionState>('live');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [salaryFilter, setSalaryFilter] = useState<SalaryFilter>('all');
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [response, setResponse] = useState<EmployerPositionsResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerDismissed, setDrawerDismissed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(handle);
  }, [search]);

  const requestKey = `${tab}|${debouncedSearch}|${page}|${reloadTick}`;

  useEffect(() => {
    let active = true;
    listEmployerPositions({
      state: tab,
      search: debouncedSearch,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((data) => {
        if (!active) return;
        setResponse(data);
        setLoadedKey(requestKey);
        setLoadError(false);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        if (caught instanceof ApiError && caught.status === 401) {
          refresh().catch(() => undefined);
          return;
        }
        setLoadedKey(requestKey);
        setLoadError(true);
      });

    return () => {
      active = false;
    };
  }, [tab, debouncedSearch, page, reloadTick, requestKey, refresh]);

  const loading = loadedKey !== requestKey;
  const counts = response?.counts ?? EMPTY_COUNTS;
  const rawItems = response?.items ?? [];

  const cities = Array.from(new Set(rawItems.map((item) => item.city).filter(Boolean))).sort();
  const visibleItems = rawItems.filter((item) => {
    if (cityFilter !== 'all' && item.city !== cityFilter) return false;
    if (typeFilter !== 'all' && (item.type ?? '') !== typeFilter) return false;
    if (!matchesSalary(item, salaryFilter)) return false;
    return true;
  });

  const activeItem = drawerDismissed
    ? null
    : (visibleItems.find((item) => item.id === selectedId) ?? visibleItems[0] ?? null);

  function handleTabChange(nextTab: PositionState) {
    setTab(nextTab);
    setPage(1);
    setSelectedId(null);
    setDrawerDismissed(false);
    setFeedback(null);
  }

  function resetFilters() {
    setSearch('');
    setDebouncedSearch('');
    setCityFilter('all');
    setTypeFilter('all');
    setSalaryFilter('all');
    setPage(1);
  }

  async function runRowAction(id: string, action: () => Promise<unknown>, successMessage: string) {
    setBusyId(id);
    setFeedback(null);
    try {
      await action();
      setFeedback({ kind: 'ok', text: successMessage });
      setReloadTick((n) => n + 1);
    } catch {
      setFeedback({ kind: 'err', text: t.positions.actionError });
    } finally {
      setBusyId(null);
    }
  }

  function formatTypeLabel(raw: string | undefined): string {
    if (!raw) return '';
    const map = t.positions.types as Record<string, string>;
    return map[raw] ?? raw.replaceAll('_', ' ');
  }

  function formatSiteLabel(raw: string | undefined): string {
    if (!raw) return '';
    const map = t.positions.sites as Record<string, string>;
    return map[raw] ?? raw;
  }

  const companyName = session?.company.name ?? '';
  const companyInitials = session?.company.initials || initials(companyName);
  const totalPages = Math.max(1, response?.totalPages ?? 1);
  const total = response?.total ?? 0;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  const tabs: Array<{ key: PositionState; label: string }> = [
    { key: 'live', label: fill(t.positions.tabLive, { count: counts.live }) },
    { key: 'to_publish', label: fill(t.positions.tabToPublish, { count: counts.to_publish }) },
    { key: 'recycled', label: fill(t.positions.tabRecycled, { count: counts.recycled }) },
  ];

  const hasActiveFilters =
    search.trim().length > 0 ||
    cityFilter !== 'all' ||
    typeFilter !== 'all' ||
    salaryFilter !== 'all';

  return (
    <div className="flex flex-1 flex-col gap-lg">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <h1 className="font-headline text-headline-lg text-on-surface">{t.positions.title}</h1>
        <Link
          to="/positions/new"
          className="inline-flex items-center justify-center gap-sm rounded bg-primary px-md py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-primary-hover"
        >
          <Plus size={18} aria-hidden="true" />
          <span>{t.positions.newPosition}</span>
        </Link>
      </div>

      {feedback && (
        <div
          role="status"
          className={[
            'flex items-center justify-between rounded border px-md py-sm font-body text-body-sm',
            feedback.kind === 'ok'
              ? 'border-outline bg-secondary-container text-on-secondary-container'
              : 'border-primary bg-primary-container text-on-primary-container',
          ].join(' ')}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label={t.common.close}
            className="p-xs text-on-surface-variant hover:text-on-surface"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-lg xl:flex-row xl:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-lg">
          <div
            role="tablist"
            aria-label={t.positions.tabsAria}
            className="flex items-center gap-lg overflow-x-auto border-b border-outline"
          >
            {tabs.map((item) => {
              const selected = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleTabChange(item.key)}
                  className={[
                    '-mb-px whitespace-nowrap border-b-2 pb-sm font-label text-label-lg transition-colors duration-state-change',
                    selected
                      ? 'border-primary text-on-surface'
                      : 'border-transparent text-on-surface-variant hover:text-on-surface',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-md">
            <label className="flex w-full items-center gap-sm border-b border-outline py-xs focus-within:border-primary sm:w-64">
              <Search size={16} className="shrink-0 text-on-surface-variant" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t.positions.searchPlaceholder}
                className="w-full border-0 bg-transparent p-0 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
              />
            </label>

            <div className="flex flex-wrap items-center gap-sm">
              <select
                aria-label={t.positions.cityAll}
                value={cityFilter}
                onChange={(event) => setCityFilter(event.target.value)}
                className="rounded-full border border-outline bg-surface-recessed px-sm py-xs font-label text-label-sm text-on-surface hover:bg-secondary-container focus:border-primary focus:outline-none"
              >
                <option value="all">{t.positions.cityAll}</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>

              <select
                aria-label={t.positions.typeAll}
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className="rounded-full border border-outline bg-surface-recessed px-sm py-xs font-label text-label-sm text-on-surface hover:bg-secondary-container focus:border-primary focus:outline-none"
              >
                <option value="all">{t.positions.typeAll}</option>
                <option value="full_time">{t.positions.types.full_time}</option>
                <option value="contract">{t.positions.types.contract}</option>
                <option value="part_time">{t.positions.types.part_time}</option>
                <option value="internship">{t.positions.types.internship}</option>
              </select>

              <select
                aria-label={t.positions.salaryAll}
                value={salaryFilter}
                onChange={(event) => setSalaryFilter(event.target.value as SalaryFilter)}
                className="rounded-full border border-outline bg-surface-recessed px-sm py-xs font-label text-label-sm text-on-surface hover:bg-secondary-container focus:border-primary focus:outline-none"
              >
                <option value="all">{t.positions.salaryAll}</option>
                <option value="under10">{t.positions.salaryUnder10}</option>
                <option value="10to20">{t.positions.salary10to20}</option>
                <option value="over20">{t.positions.salaryOver20}</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-mono text-mono-sm text-primary hover:underline"
                >
                  {t.positions.resetFilters}
                </button>
              )}
            </div>
          </div>

          {loadError ? (
            <div className="flex flex-col items-start gap-sm border-t border-outline py-xl">
              <h2 className="font-headline text-headline-md text-on-surface">
                {t.positions.loadErrorTitle}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                {t.positions.loadErrorBody}
              </p>
              <button
                type="button"
                onClick={() => setReloadTick((n) => n + 1)}
                className="rounded bg-primary px-md py-xs font-label text-label-sm text-on-primary hover:bg-primary-hover"
              >
                {t.common.retry}
              </button>
            </div>
          ) : loading && !response ? (
            <div
              role="status"
              className="border-t border-outline py-xl font-mono text-mono-md text-on-surface-variant"
            >
              {t.positions.loading}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="flex flex-col items-start gap-sm border-t border-outline py-xl">
              <h2 className="font-headline text-title-md text-on-surface">
                {t.positions.emptyTitle}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                {t.positions.emptyBody}
              </p>
            </div>
          ) : (
            <>
              <div className="w-full overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-outline">
                      <th
                        scope="col"
                        className="py-sm pr-md font-mono text-eyebrow-mono uppercase text-on-surface-variant"
                      >
                        {t.positions.colRoleCity}
                      </th>
                      <th
                        scope="col"
                        className="px-sm py-sm font-mono text-eyebrow-mono uppercase text-on-surface-variant"
                      >
                        {t.positions.colSalary}
                      </th>
                      <th
                        scope="col"
                        className="px-sm py-sm font-mono text-eyebrow-mono uppercase text-on-surface-variant"
                      >
                        {t.positions.colHeadcount}
                      </th>
                      <th
                        scope="col"
                        className="px-sm py-sm font-mono text-eyebrow-mono uppercase text-on-surface-variant"
                      >
                        {t.positions.colFunnel}
                      </th>
                      <th
                        scope="col"
                        className="px-sm py-sm font-mono text-eyebrow-mono uppercase text-on-surface-variant"
                      >
                        {t.positions.colRefreshed}
                      </th>
                      <th
                        scope="col"
                        className="px-sm py-sm font-mono text-eyebrow-mono uppercase text-on-surface-variant"
                      >
                        {t.positions.colState}
                      </th>
                      <th
                        scope="col"
                        className="py-sm pl-sm text-right font-mono text-eyebrow-mono uppercase text-on-surface-variant"
                      >
                        {t.positions.colActions}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {visibleItems.map((item) => {
                      const state = normalizePositionState(item);
                      const isSelected = activeItem?.id === item.id;
                      const isBusy = busyId === item.id;
                      const title = localizedTitle(item.title, locale) || t.positionEditor.untitled;
                      const views = item.views ?? 0;
                      const applicants = item.applicants ?? 0;
                      const appRatio =
                        views > 0
                          ? Math.min(100, Math.round((applicants / views) * 100))
                          : applicants > 0
                            ? 100
                            : 0;
                      const subMeta = [
                        item.city,
                        formatTypeLabel(item.type),
                        formatSiteLabel(item.site),
                      ]
                        .filter(Boolean)
                        .join(' · ');

                      return (
                        <tr
                          key={item.id}
                          aria-selected={isSelected}
                          onClick={() => {
                            setSelectedId(item.id);
                            setDrawerDismissed(false);
                          }}
                          className={[
                            'cursor-pointer transition-colors duration-state-change',
                            isSelected
                              ? 'border-l-2 border-primary bg-primary-container'
                              : 'hover:bg-surface-recessed',
                          ].join(' ')}
                        >
                          <td className="py-md pl-sm pr-md">
                            <p className="font-body text-body-md font-medium text-on-surface">
                              {title}
                            </p>
                            <p className="font-body text-body-sm text-on-surface-variant">
                              {subMeta}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-sm py-md font-mono text-mono-sm tabular-nums text-on-surface">
                            {formatSalaryRange(
                              item.salaryMin,
                              item.salaryMax,
                              locale,
                              t.workbench.salaryUnset,
                            )}
                          </td>
                          <td className="px-sm py-md font-mono text-mono-sm tabular-nums text-on-surface">
                            {item.headcount ?? 1}
                          </td>
                          <td className="px-sm py-md">
                            <div className="flex min-w-[140px] flex-col gap-1">
                              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-secondary-container">
                                <div
                                  className="h-full bg-secondary"
                                  style={{ width: views > 0 ? '100%' : '0%' }}
                                />
                                {appRatio > 0 && (
                                  <div
                                    className="h-full bg-primary"
                                    style={{ width: `${Math.max(12, appRatio)}%` }}
                                  />
                                )}
                              </div>
                              <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                                {views} → {applicants}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-sm py-md font-mono text-mono-sm tabular-nums text-on-surface-variant">
                            {formatShortDate(
                              item.postedAt ?? item.updatedAt ?? item.createdAt,
                              locale,
                            )}
                          </td>
                          <td className="px-sm py-md">
                            <span
                              className={[
                                'inline-flex items-center gap-xs rounded-full px-sm py-0.5 font-label text-label-sm',
                                isSelected
                                  ? 'bg-surface-elevated text-on-surface'
                                  : 'bg-secondary-container text-on-secondary-container',
                              ].join(' ')}
                            >
                              <span
                                className={[
                                  'h-1.5 w-1.5 rounded-full',
                                  state === 'live'
                                    ? 'bg-primary'
                                    : state === 'to_publish'
                                      ? 'bg-on-surface-variant'
                                      : 'bg-ink-muted',
                                ].join(' ')}
                              />
                              <span>
                                {state === 'live'
                                  ? t.positions.stateLive
                                  : state === 'to_publish'
                                    ? t.positions.stateDraft
                                    : t.positions.stateRecycled}
                              </span>
                            </span>
                          </td>
                          <td
                            className="whitespace-nowrap py-md pl-sm text-right"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-xs">
                              {state === 'live' ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    runRowAction(
                                      item.id,
                                      () => takeDownEmployerPosition(item.id),
                                      t.positions.actionSuccessTakeDown,
                                    )
                                  }
                                  className="px-xs py-0.5 font-label text-label-sm text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                                >
                                  {t.positions.actionTakeDown}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    runRowAction(
                                      item.id,
                                      () => publishEmployerPosition(item.id),
                                      t.positions.actionSuccessPublish,
                                    )
                                  }
                                  className="px-xs py-0.5 font-label text-label-sm text-primary hover:text-primary-hover disabled:opacity-50"
                                >
                                  {t.positions.actionPublish}
                                </button>
                              )}

                              <button
                                type="button"
                                aria-label={t.positions.actionEdit}
                                title={t.positions.actionEdit}
                                onClick={() => navigate(`/positions/${item.id}/edit`)}
                                className="p-1 text-on-surface-variant hover:text-on-surface"
                              >
                                <Pencil size={15} />
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                aria-label={t.positions.actionCopy}
                                title={t.positions.actionCopy}
                                onClick={() =>
                                  runRowAction(
                                    item.id,
                                    () => copyEmployerPosition(item.id),
                                    t.positions.actionSuccessCopy,
                                  )
                                }
                                className="p-1 text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                              >
                                <Copy size={15} />
                              </button>

                              {state === 'live' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  aria-label={t.positions.actionRefresh}
                                  title={t.positions.actionRefresh}
                                  onClick={() =>
                                    runRowAction(
                                      item.id,
                                      () => refreshEmployerPosition(item.id),
                                      t.positions.actionSuccessRefresh,
                                    )
                                  }
                                  className="p-1 text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                                >
                                  <RefreshCw size={15} />
                                </button>
                              )}

                              {state !== 'recycled' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  aria-label={t.positions.actionDelete}
                                  title={t.positions.actionDelete}
                                  onClick={() =>
                                    runRowAction(
                                      item.id,
                                      () => deleteEmployerPosition(item.id),
                                      t.positions.actionSuccessDelete,
                                    )
                                  }
                                  className="p-1 text-on-surface-variant hover:text-primary disabled:opacity-50"
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <footer className="flex flex-wrap items-center justify-between gap-sm border-t border-outline pt-md font-mono text-mono-sm text-on-surface-variant">
                  <span className="tabular-nums">
                    {fill(t.positions.showing, { from, to, total })}
                  </span>
                  <div className="flex items-center gap-sm">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded border border-outline px-sm py-xs hover:bg-surface-recessed disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {t.positions.prev}
                    </button>
                    <span className="tabular-nums text-on-surface">
                      {String(page).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="rounded border border-outline px-sm py-xs hover:bg-surface-recessed disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {t.positions.next}
                    </button>
                  </div>
                </footer>
              )}
            </>
          )}
        </div>

        {activeItem && (
          <aside className="flex w-full shrink-0 flex-col gap-lg rounded-lg border border-outline bg-surface-elevated p-lg shadow-sm xl:sticky xl:top-[72px] xl:w-96">
            <div className="flex items-center justify-between border-b border-outline pb-md">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.positions.previewEyebrow}
              </span>
              <button
                type="button"
                aria-label={t.positions.closePreview}
                onClick={() => setDrawerDismissed(true)}
                className="rounded p-xs text-on-surface-variant hover:bg-surface-recessed hover:text-on-surface"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col gap-md">
              <div className="flex items-center gap-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-surface-dark font-mono text-mono-sm text-on-surface-dark">
                  {companyInitials}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-label text-label-sm text-on-surface">{companyName}</p>
                  <p className="truncate font-mono text-mono-sm text-on-surface-variant">
                    {activeItem.city}
                  </p>
                </div>
              </div>

              <h2 className="font-headline text-headline-md text-on-surface">
                {localizedTitle(activeItem.title, locale) || t.positionEditor.untitled}
              </h2>

              <div className="flex flex-wrap items-center gap-sm">
                <span className="rounded-full bg-secondary-container px-sm py-xs font-mono text-mono-sm tabular-nums text-on-secondary-container">
                  {formatSalaryRange(
                    activeItem.salaryMin,
                    activeItem.salaryMax,
                    locale,
                    t.workbench.salaryUnset,
                  )}
                </span>
                {activeItem.type && (
                  <span className="rounded-full bg-surface-recessed px-sm py-xs font-mono text-mono-sm text-on-surface">
                    {formatTypeLabel(activeItem.type)}
                  </span>
                )}
                {localizedTitle(activeItem.experience, locale) && (
                  <span className="rounded-full bg-surface-recessed px-sm py-xs font-mono text-mono-sm text-on-surface">
                    {localizedTitle(activeItem.experience, locale)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-sm border-t border-outline pt-md">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.positions.aboutRole}
              </span>
              <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">
                {localizedTitle(activeItem.description, locale) || t.positions.noDescription}
              </p>
            </div>

            {activeItem.skills && activeItem.skills.length > 0 && (
              <div className="flex flex-col gap-sm border-t border-outline pt-md">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positions.skills}
                </span>
                <div className="flex flex-wrap gap-xs">
                  {activeItem.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded bg-surface-recessed px-sm py-0.5 font-mono text-mono-sm text-on-surface"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-auto flex items-center justify-between gap-sm border-t border-outline pt-md">
              <Link
                to={`/positions/${activeItem.id}/edit`}
                className="flex-1 rounded border border-outline py-sm text-center font-label text-label-sm text-on-surface transition-colors hover:bg-surface-recessed"
              >
                {t.positions.editPosition}
              </Link>
              <Link
                to={`/candidates?position_id=${encodeURIComponent(activeItem.id)}`}
                className="flex-1 rounded bg-primary py-sm text-center font-label text-label-sm text-on-primary transition-colors hover:bg-primary-hover"
              >
                {(activeItem.applicants ?? 0) > 0
                  ? fill(t.positions.viewApplicants, { count: activeItem.applicants ?? 0 })
                  : t.positions.viewApplicantsZero}
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
