import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  listEmployerPositions,
  normalizePositionState,
  publishEmployerPosition,
  validatePositionInput,
  type EmployerPosition,
} from '../services/positions';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('positions service', () => {
  it('validates title, city, and salary range bounds', () => {
    expect(
      validatePositionInput({
        title: { en: 'Backend Engineer', id: 'Backend Engineer' },
        city: 'Jakarta',
        salary_min: 10_000_000,
        salary_max: 20_000_000,
      }),
    ).toBeNull();

    expect(
      validatePositionInput({
        title: { en: '   ', id: '' },
        city: 'Jakarta',
      }),
    ).toBe('titleRequired');

    expect(
      validatePositionInput({
        title: { en: 'Backend Engineer', id: '' },
        city: '  ',
      }),
    ).toBe('cityRequired');

    expect(
      validatePositionInput({
        title: { en: 'Backend Engineer', id: '' },
        city: 'Jakarta',
        salary_min: 30_000_000,
        salary_max: 20_000_000,
      }),
    ).toBe('salaryRangeInvalid');
  });

  it('normalizes position state from explicit state or legacy status', () => {
    const base: EmployerPosition = {
      id: 'pos-1',
      title: { en: 'Engineer', id: 'Engineer' },
      city: 'Jakarta',
    };
    expect(normalizePositionState({ ...base, state: 'live' })).toBe('live');
    expect(normalizePositionState({ ...base, state: 'recycled' })).toBe('recycled');
    expect(normalizePositionState({ ...base, status: 'open' })).toBe('live');
    expect(normalizePositionState({ ...base, status: 'closed' })).toBe('to_publish');
  });

  it('calls /employer/positions with query filters and publish action', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [],
            total: 0,
            page: 1,
            pageSize: 10,
            totalPages: 1,
            counts: { live: 0, to_publish: 0, recycled: 0 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'job_1',
            title: { en: 'Go', id: 'Go' },
            city: 'Jakarta',
            state: 'live',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    await listEmployerPositions({ state: 'live', search: 'Go', page: 2, pageSize: 10 });
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      '/employer/positions?state=live&search=Go&page=2&pageSize=10',
    );

    const published = await publishEmployerPosition('job_1');
    expect(published.state).toBe('live');
    expect(String(fetchMock.mock.calls[1][0])).toContain('/employer/positions/job_1/publish');
    expect(fetchMock.mock.calls[1][1]?.method).toBe('POST');
  });
});
