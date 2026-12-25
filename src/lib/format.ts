import type { Locale } from '../i18n/messages';
import type { LocalizedText } from '../services/employer';

const WIB = 'Asia/Jakarta';
const DAY_MS = 24 * 60 * 60 * 1000;

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function localizedTitle(title: LocalizedText | null | undefined, locale: Locale): string {
  if (!title) return '';
  return title[locale] || title.en || title.id || '';
}

export function wibDayKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: WIB,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function wibHour(date: Date): number {
  return Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: WIB,
      hour: 'numeric',
      hourCycle: 'h23',
    }).format(date),
  );
}

export function formatHeadingDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    timeZone: WIB,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function lastSevenDays(
  now: Date,
  locale: Locale,
): Array<{ key: string; label: string; isToday: boolean }> {
  const todayKey = wibDayKey(now);
  const weekday = new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    timeZone: WIB,
    weekday: 'short',
  });
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getTime() - (6 - index) * DAY_MS);
    const key = wibDayKey(date);
    return { key, label: weekday.format(date), isToday: key === todayKey };
  });
}

export function formatInterviewWhen(
  iso: string,
  now: Date,
  locale: Locale,
): { label: string; isLive: boolean; isToday: boolean; sort: number } | null {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return null;
  const time = new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
    timeZone: WIB,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(when);
  const isToday = wibDayKey(when) === wibDayKey(now);
  const label = isToday
    ? `${time} WIB`
    : `${new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
        timeZone: WIB,
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }).format(when)} · ${time} WIB`;
  const isLive = now.getTime() >= when.getTime() && now.getTime() < when.getTime() + 60 * 60 * 1000;
  return { label, isLive, isToday, sort: when.getTime() };
}

export function formatSalaryCompact(value: number, locale: Locale): string {
  if (value <= 0) return '';
  const compact = new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
  return (locale === 'id' ? `Rp ${compact}` : `IDR ${compact}`).replace(/\u00a0/g, ' ');
}
