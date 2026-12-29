import { apiFetch } from './client';
import type { LocalizedText } from './employer';

export type PositionState = 'live' | 'to_publish' | 'recycled';

export interface EmployerPosition {
  id: string;
  companyId?: string;
  title: LocalizedText;
  city: string;
  provinceId?: string;
  address?: string;
  type?: string;
  site?: string;
  language?: string;
  salaryMin?: number;
  salaryMax?: number;
  headcount?: number;
  education?: LocalizedText;
  experience?: LocalizedText;
  deadline?: string;
  description?: LocalizedText;
  responsibilities?: LocalizedText[];
  requirements?: LocalizedText[];
  skills?: string[];
  highlights?: string[];
  welfare?: string[];
  state?: PositionState | string;
  status?: string;
  views?: number;
  applicants?: number;
  postedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmployerPositionsCounts {
  live: number;
  to_publish: number;
  recycled: number;
}

export interface EmployerPositionsResponse {
  items: EmployerPosition[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  counts: EmployerPositionsCounts;
}

export interface EmployerPositionInput {
  title: LocalizedText;
  city: string;
  province_id?: string;
  address?: string;
  employment_type?: string;
  type?: string;
  site?: string;
  language?: string;
  salary_min?: number;
  salary_max?: number;
  headcount?: number;
  education?: LocalizedText;
  experience?: LocalizedText;
  deadline?: string;
  description?: LocalizedText;
  responsibilities?: LocalizedText[];
  requirements?: LocalizedText[];
  skills?: string[];
  highlights?: string[];
  welfare?: string[];
}

export type PositionValidationError = 'titleRequired' | 'cityRequired' | 'salaryRangeInvalid';

export function validatePositionInput(
  input: EmployerPositionInput,
): PositionValidationError | null {
  const hasTitle = Boolean(input.title.en.trim() || input.title.id.trim());
  if (!hasTitle) return 'titleRequired';
  if (!input.city.trim()) return 'cityRequired';
  if (
    input.salary_min != null &&
    input.salary_max != null &&
    input.salary_min > 0 &&
    input.salary_max > 0 &&
    input.salary_min > input.salary_max
  ) {
    return 'salaryRangeInvalid';
  }
  return null;
}

export function normalizePositionState(position: EmployerPosition): PositionState {
  if (
    position.state === 'live' ||
    position.state === 'to_publish' ||
    position.state === 'recycled'
  ) {
    return position.state;
  }
  if (position.status === 'open') return 'live';
  return 'to_publish';
}

export function listEmployerPositions(
  params: {
    state?: PositionState | 'all';
    search?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<EmployerPositionsResponse> {
  const query = new URLSearchParams();
  if (params.state) query.set('state', params.state);
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.page) query.set('page', String(params.page));
  if (params.pageSize) query.set('pageSize', String(params.pageSize));
  const qs = query.toString();
  return apiFetch<EmployerPositionsResponse>(`/employer/positions${qs ? `?${qs}` : ''}`);
}

export function getEmployerPosition(id: string): Promise<EmployerPosition> {
  return apiFetch<EmployerPosition>(`/employer/positions/${encodeURIComponent(id)}`);
}

export function createEmployerPosition(body: EmployerPositionInput): Promise<EmployerPosition> {
  return apiFetch<EmployerPosition>('/employer/positions', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateEmployerPosition(
  id: string,
  body: Partial<EmployerPositionInput>,
): Promise<EmployerPosition> {
  return apiFetch<EmployerPosition>(`/employer/positions/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export function publishEmployerPosition(id: string): Promise<EmployerPosition> {
  return apiFetch<EmployerPosition>(`/employer/positions/${encodeURIComponent(id)}/publish`, {
    method: 'POST',
  });
}

export function takeDownEmployerPosition(id: string): Promise<EmployerPosition> {
  return apiFetch<EmployerPosition>(`/employer/positions/${encodeURIComponent(id)}/take-down`, {
    method: 'POST',
  });
}

export function copyEmployerPosition(id: string): Promise<EmployerPosition> {
  return apiFetch<EmployerPosition>(`/employer/positions/${encodeURIComponent(id)}/copy`, {
    method: 'POST',
  });
}

export function refreshEmployerPosition(id: string): Promise<EmployerPosition> {
  return apiFetch<EmployerPosition>(`/employer/positions/${encodeURIComponent(id)}/refresh`, {
    method: 'POST',
  });
}

export function deleteEmployerPosition(id: string): Promise<EmployerPosition> {
  return apiFetch<EmployerPosition>(`/employer/positions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
