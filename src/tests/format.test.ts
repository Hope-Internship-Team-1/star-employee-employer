import { describe, expect, it } from 'vitest';
import {
  formatInterviewWhen,
  formatSalaryCompact,
  initials,
  lastSevenDays,
  localizedTitle,
  wibDayKey,
} from '../lib/format';

describe('format helpers', () => {
  it('builds initials from real and masked names', () => {
    expect(initials('Yuni Purnama')).toBe('YP');
    expect(initials('X*** V*** A***')).toBe('XV');
    expect(initials('Raka')).toBe('RA');
    expect(initials('')).toBe('?');
  });

  it('uses the active locale for a localized title', () => {
    const title = { en: 'Maintenance Engineer', id: 'Teknisi Pemeliharaan' };
    expect(localizedTitle(title, 'en')).toBe('Maintenance Engineer');
    expect(localizedTitle(title, 'id')).toBe('Teknisi Pemeliharaan');
    expect(localizedTitle({ en: 'Fallback', id: '' }, 'id')).toBe('Fallback');
    expect(localizedTitle(null, 'en')).toBe('');
  });

  it('formats compact salary labels per locale', () => {
    expect(formatSalaryCompact(22_000_000, 'en')).toBe('IDR 22M');
    expect(formatSalaryCompact(22_000_000, 'id')).toBe('Rp 22 jt');
    expect(formatSalaryCompact(0, 'en')).toBe('');
  });

  it('groups WIB days correctly across the UTC boundary', () => {
    expect(wibDayKey(new Date('2026-12-25T16:59:00Z'))).toBe('2026-12-25');
    expect(wibDayKey(new Date('2026-12-25T17:01:00Z'))).toBe('2026-12-26');
  });

  it('returns seven WIB days ending today', () => {
    const days = lastSevenDays(new Date('2026-12-25T09:00:00Z'), 'en');
    expect(days).toHaveLength(7);
    expect(days[0].key).toBe('2026-12-19');
    expect(days[6].key).toBe('2026-12-25');
    expect(days[6].isToday).toBe(true);
    expect(days.filter((day) => day.isToday)).toHaveLength(1);
    expect(days[6].label).toBe('Fri');
  });

  it('marks an interview as live only for its first hour', () => {
    const now = new Date('2026-12-25T07:30:00Z');
    const live = formatInterviewWhen('2026-12-25T07:00:00Z', now, 'en');
    expect(live).not.toBeNull();
    expect(live?.isLive).toBe(true);
    expect(live?.isToday).toBe(true);
    expect(live?.label).toBe('14:00 WIB');

    const later = formatInterviewWhen('2026-12-25T05:00:00Z', now, 'en');
    expect(later?.isLive).toBe(false);
    expect(later?.label).toBe('12:00 WIB');

    expect(formatInterviewWhen('not-a-date', now, 'en')).toBeNull();
  });
});
