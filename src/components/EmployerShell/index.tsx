import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  Bell,
  Briefcase,
  Building2,
  CalendarDays,
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useMessages } from '../../i18n/context';
import { initials } from '../../lib/format';
import { useEmployerSession } from '../../session/sessionContext';
import LocaleToggle from '../LocaleToggle';

const NAV = [
  { to: '/workbench', labelKey: 'workbench', icon: LayoutDashboard, end: true },
  { to: '/positions', labelKey: 'positions', icon: Briefcase, end: false },
  { to: '/candidates', labelKey: 'resumes', icon: FileText, end: false },
  { to: '/interviews', labelKey: 'interviews', icon: CalendarDays, end: false },
  { to: '/company', labelKey: 'company', icon: Building2, end: false },
] as const;

export default function EmployerShell() {
  const { session } = useEmployerSession();
  if (!session) return null;

  return (
    <div className="flex min-h-screen bg-surface text-on-surface">
      <Rail />
      <div className="flex min-w-0 flex-1 flex-col lg:pl-rail">
        <Topbar />
        <main className="mx-auto flex w-full max-w-[1380px] flex-1 flex-col px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-8 lg:pt-6">
          <div className="page-enter flex flex-1 flex-col">
            <Outlet />
          </div>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}

function Rail() {
  const t = useMessages();
  return (
    <aside className="group fixed inset-y-0 left-0 z-30 hidden w-rail flex-col justify-between overflow-hidden bg-primary py-md text-on-surface-dark transition-[width,box-shadow] duration-surface-enter ease-surface-enter hover:w-60 hover:shadow-xl has-[:focus-visible]:w-60 has-[:focus-visible]:shadow-xl lg:flex">
      <div className="flex w-full flex-col gap-md">
        <div className="flex w-full border-b border-rail-hairline px-[14px] pb-md">
          <Link
            to="/workbench"
            aria-label="Employment Star Workbench"
            className="flex w-full items-center gap-sm overflow-hidden rounded"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-surface font-mono text-mono-sm font-medium tracking-tight text-primary">
              ES
            </span>
            <span className="whitespace-nowrap font-headline text-title-md text-on-surface-dark opacity-0 transition-opacity duration-state-change group-hover:opacity-100 group-has-[:focus-visible]:opacity-100">
              Employment Star
            </span>
          </Link>
        </div>
        <nav aria-label={t.nav.primary} className="flex w-full flex-col gap-sm pt-xs">
          {NAV.map((item) => (
            <RailLink
              key={item.to}
              to={item.to}
              label={t.nav[item.labelKey]}
              icon={item.icon}
              end={item.end}
            />
          ))}
        </nav>
      </div>
      <div className="flex w-full border-t border-rail-hairline pt-md">
        <RailLink to="/settings" label={t.nav.settings} icon={Settings} end={false} />
      </div>
    </aside>
  );
}

function RailLink({
  to,
  label,
  icon: Icon,
  end,
}: {
  to: string;
  label: string;
  icon: LucideIcon;
  end: boolean;
}) {
  return (
    <NavLink to={to} end={end} aria-label={label} className="flex w-full px-[14px] py-xs">
      {({ isActive }) => (
        <span
          className={[
            'flex h-9 w-full items-center gap-sm overflow-hidden rounded transition-colors duration-state-change',
            isActive ? 'bg-surface text-primary' : 'text-on-surface-dark hover-rail',
          ].join(' ')}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center">
            <Icon size={20} aria-hidden="true" />
          </span>
          <span className="whitespace-nowrap pr-3 font-label text-label-lg opacity-0 transition-opacity duration-state-change group-hover:opacity-100 group-has-[:focus-visible]:opacity-100">
            {label}
          </span>
        </span>
      )}
    </NavLink>
  );
}

function MobileNav() {
  const t = useMessages();
  return (
    <nav
      aria-label={t.nav.primary}
      className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t border-outline bg-surface px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {NAV.map((item) => {
        const Icon = item.icon;
        const label = item.labelKey === 'company' ? t.nav.companyShort : t.nav[item.labelKey];
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            aria-label={t.nav[item.labelKey]}
            className={({ isActive }) =>
              [
                'flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-2',
                isActive ? 'text-primary' : 'text-on-surface-variant',
              ].join(' ')
            }
          >
            <Icon size={20} aria-hidden="true" />
            <span className="max-w-full truncate text-[10px] font-medium leading-none">
              {label}
            </span>
          </NavLink>
        );
      })}
    </nav>
  );
}

function useDismiss(open: boolean, close: () => void, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) close();
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, close, ref]);
}

function Topbar() {
  const t = useMessages();
  const { session } = useEmployerSession();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!session) return null;
  const { company } = session;

  return (
    <header className="sticky top-0 z-20 flex h-topbar shrink-0 items-center justify-between gap-md border-b border-outline bg-surface px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-sm">
        <Link
          to="/workbench"
          aria-label="Employment Star Workbench"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-primary font-mono text-mono-sm font-medium text-on-primary lg:hidden"
        >
          ES
        </Link>
        <Link
          to="/company"
          className="inline-flex min-w-0 items-center gap-sm rounded-full border border-outline bg-surface-recessed px-sm py-xs transition-colors duration-state-change hover:bg-secondary-container"
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-dark font-mono text-mono-sm text-on-surface-dark">
            {company.initials || initials(company.name)}
          </span>
          <span className="max-w-[128px] truncate font-label text-label-sm text-on-surface sm:max-w-[220px]">
            {company.name}
          </span>
          <ChevronDown
            size={16}
            className="hidden shrink-0 text-on-surface-variant sm:block"
            aria-hidden="true"
          />
        </Link>
      </div>

      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className="hidden w-full max-w-96 items-center justify-between gap-xl rounded border border-outline bg-surface-recessed px-md py-xs text-on-surface-variant transition-colors duration-state-change hover:border-on-surface-variant md:flex"
      >
        <span className="inline-flex items-center gap-sm">
          <Search size={16} aria-hidden="true" />
          <span className="font-body text-body-sm">{t.nav.search}</span>
        </span>
        <kbd className="font-mono text-mono-sm">⌘K</kbd>
      </button>

      <div className="flex shrink-0 items-center gap-sm sm:gap-md">
        <NotificationsMenu />
        <div className="hidden sm:block">
          <LocaleToggle />
        </div>
        <AccountMenu />
      </div>

      {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}
    </header>
  );
}

function NotificationsMenu() {
  const t = useMessages();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), ref);

  return (
    <div ref={ref} className="relative hidden sm:block">
      <button
        type="button"
        aria-label={t.nav.notifications}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-8 w-8 items-center justify-center rounded text-on-surface-variant transition-colors duration-state-change hover:bg-surface-recessed hover:text-on-surface"
      >
        <Bell size={20} aria-hidden="true" />
        <span
          className="absolute right-1.5 top-1.5 h-1 w-1 rounded-full bg-primary"
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-sm w-64 rounded-lg border border-outline bg-surface-elevated p-md shadow-lg">
          <p className="font-headline text-title-md text-on-surface">{t.nav.notifications}</p>
          <p className="mt-xs font-body text-body-sm text-on-surface-variant">
            {t.nav.notificationsEmpty}
          </p>
        </div>
      )}
    </div>
  );
}

function AccountMenu() {
  const t = useMessages();
  const navigate = useNavigate();
  const { session, signOut } = useEmployerSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), ref);

  if (!session) return null;
  const { user } = session;

  async function handleLogout() {
    setBusy(true);
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={t.nav.account}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary-container font-mono text-mono-sm font-medium text-on-secondary-container transition-colors duration-state-change hover:bg-secondary"
      >
        {initials(user.name)}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-sm w-64 rounded-lg border border-outline bg-surface-elevated p-2 shadow-lg">
          <div className="px-2 py-2">
            <p className="truncate font-label text-label-lg text-on-surface">{user.name}</p>
            {user.email && (
              <p className="truncate font-body text-body-sm text-on-surface-variant">
                {user.email}
              </p>
            )}
          </div>
          <div className="my-1 h-px bg-outline" />
          <Link
            to="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-sm rounded px-2 py-2 font-label text-label-sm text-on-surface transition-colors hover:bg-surface-recessed"
          >
            <Settings size={16} aria-hidden="true" />
            {t.nav.settings}
          </Link>
          <div className="flex items-center justify-between px-2 py-2">
            <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
              {t.common.localeLabel}
            </span>
            <LocaleToggle />
          </div>
          <div className="my-1 h-px bg-outline" />
          <button
            type="button"
            onClick={handleLogout}
            disabled={busy}
            className="flex w-full items-center gap-sm rounded px-2 py-2 text-left font-label text-label-sm text-on-surface transition-colors hover:bg-surface-recessed disabled:opacity-60"
          >
            <LogOut size={16} aria-hidden="true" />
            {busy ? t.nav.loggingOut : t.nav.logout}
          </button>
        </div>
      )}
    </div>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const t = useMessages();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const items: Array<{ to: string; label: string }> = [
    ...NAV.map((item) => ({ to: item.to, label: t.nav[item.labelKey] })),
    { to: '/settings', label: t.nav.settings },
  ];
  const needle = query.trim().toLowerCase();
  const results = items.filter((item) => item.label.toLowerCase().includes(needle));

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-surface-dark/30 px-4 pt-24"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.nav.searchTitle}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-lg border border-outline bg-surface-elevated shadow-xl"
      >
        <div className="flex items-center gap-sm border-b border-outline px-md py-sm">
          <Search size={18} className="shrink-0 text-on-surface-variant" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.nav.search}
            aria-label={t.nav.searchTitle}
            className="w-full bg-transparent py-xs font-body text-body-md text-on-surface outline-none placeholder:text-ink-muted"
          />
          <kbd className="font-mono text-mono-sm text-on-surface-variant">Esc</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {results.map((item) => (
            <li key={item.to}>
              <button
                type="button"
                onClick={() => {
                  navigate(item.to);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded px-2 py-2 text-left font-label text-label-lg text-on-surface transition-colors hover:bg-surface-recessed"
              >
                {item.label}
                <span aria-hidden="true" className="font-mono text-mono-sm text-on-surface-variant">
                  →
                </span>
              </button>
            </li>
          ))}
          {results.length === 0 && (
            <li className="px-2 py-4 font-body text-body-sm text-on-surface-variant">
              {t.nav.searchEmpty}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
