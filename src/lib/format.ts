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

function extractYearLabel(value: string | number | null | undefined, locale: Locale): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return value > 0 ? String(value) : '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^\d{4}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', {
      timeZone: WIB,
      month: 'short',
      year: 'numeric',
    }).format(parsed);
  }
  const yearMatch = trimmed.match(/\b(19|20)\d{2}\b/);
  return yearMatch ? yearMatch[0] : trimmed;
}

export function formatTimelineRange(
  start: string | number | null | undefined,
  end: string | number | null | undefined,
  presentLabel: string,
  locale: Locale,
): string {
  const startLabel = extractYearLabel(start, locale);
  const endLabel = extractYearLabel(end, locale);
  if (!startLabel && !endLabel) return '—';
  if (!startLabel) return endLabel;
  return `${startLabel} – ${endLabel || presentLabel}`;
}

export function wibDateTimeToIso(dateKey: string, timeHHMM: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !/^\d{2}:\d{2}$/.test(timeHHMM)) {
    return null;
  }
  const parsed = new Date(`${dateKey}T${timeHHMM}:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export interface WibInterviewSlot {
  date: string;
  time: string;
  chipLabel: string;
  previewLabel: string;
}

export function upcomingWibSlots(now: Date, locale: Locale): WibInterviewSlot[] {
  const specs = [
    { dayOffset: 1, time: '10:00' },
    { dayOffset: 1, time: '14:00' },
    { dayOffset: 2, time: '11:00' },
  ];
  const loc = locale === 'id' ? 'id-ID' : 'en-GB';
  const shortFmt = new Intl.DateTimeFormat(loc, {
    timeZone: WIB,
    weekday: 'short',
    day: 'numeric',
  });
  const longFmt = new Intl.DateTimeFormat(loc, {
    timeZone: WIB,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  return specs.map(({ dayOffset, time }) => {
    const target = new Date(now.getTime() + dayOffset * DAY_MS);
    const date = wibDayKey(target);
    return {
      date,
      time,
      chipLabel: `${shortFmt.format(target)} · ${time}`,
      previewLabel: `${longFmt.format(target)} · ${time} WIB`,
    };
  });
}

export function formatWibSlotPreview(dateKey: string, timeHHMM: string, locale: Locale): string {
  const iso = wibDateTimeToIso(dateKey, timeHHMM);
  if (!iso) return '';
  const loc = locale === 'id' ? 'id-ID' : 'en-GB';
  const dayPart = new Intl.DateTimeFormat(loc, {
    timeZone: WIB,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(iso));
  return `${dayPart} · ${timeHHMM} WIB`;
}

export function extractResumeFileName(
  resumeUrl: string | null | undefined,
  candidateName: string,
): string {
  if (resumeUrl) {
    const clean = resumeUrl.split('?')[0].split('#')[0];
    const last = clean.split('/').pop()?.trim();
    if (last && !last.includes('*')) {
      try {
        return decodeURIComponent(last);
      } catch {
        return last;
      }
    }
  }
  const stem = candidateName
    .trim()
    .replace(/\*+/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${stem || 'Candidate'}_CV.pdf`;
}
