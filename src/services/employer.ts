import { apiFetch } from './client';

export interface LocalizedText {
  en: string;
  id: string;
}

export interface CompanySummary {
  id: string;
  name: string;
  initials: string;
  logoUrl?: string;
  city: string;
  provinceId?: string;
  industry?: string;
  scale?: string;
}

export interface EmployerUser {
  id: string;
  name: string;
  email?: string | null;
  handle: string;
  role: string;
  city: string;
  company_id?: string | null;
}

export interface EmployerMeResponse {
  authenticated: boolean;
  user: EmployerUser;
  company: CompanySummary;
}

export interface WorkbenchCounts {
  published_positions: number;
  resumes_received: number;
  interviews_booked: number;
  new_today: number;
}

export type CandidateState = 'new' | 'shortlisted' | 'interview_invited' | 'not_suitable';

export interface LatestApplication {
  application_id: string;
  candidate_id: string;
  candidate_name: string;
  unlocked: boolean;
  city: string;
  education: string;
  position_id: string;
  position_title: LocalizedText;
  applied_at: string;
  state: CandidateState | string;
  application_state: string;
}

export interface RecentInterview {
  application_id: string;
  candidate_id: string;
  candidate_name: string;
  unlocked: boolean;
  position_id: string;
  position_title: LocalizedText;
  scheduled_at: string | null;
  format: string;
  location: string;
  note: string;
  state: string;
}

export interface WorkbenchResponse {
  counts: WorkbenchCounts;
  latest_applications: LatestApplication[];
  recent_interviews: RecentInterview[];
}

export interface DirectCandidate {
  id: string;
  name: string;
  position: string;
  city: string;
  education: string;
  expected_salary: number;
  applied_on: string | null;
  applied_position_id: string | null;
  state: string;
  unlocked: boolean;
}

export interface CandidateCounts {
  all: number;
  new: number;
  shortlisted: number;
  interview_invited: number;
  not_suitable: number;
}

interface CandidateListResponse {
  items: DirectCandidate[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  counts: CandidateCounts;
}

export interface DirectCandidatesResult {
  items: DirectCandidate[];
  counts: CandidateCounts;
}

export async function loginEmployer(email: string, password: string): Promise<void> {
  await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function logoutEmployer(): Promise<void> {
  await apiFetch('/auth/logout', { method: 'POST' });
}

export async function getEmployerMe(): Promise<EmployerMeResponse> {
  return apiFetch<EmployerMeResponse>('/employer/me');
}

export async function getWorkbench(): Promise<WorkbenchResponse> {
  return apiFetch<WorkbenchResponse>('/employer/workbench');
}

export async function getDirectCandidates(): Promise<DirectCandidatesResult> {
  const items: DirectCandidate[] = [];
  let counts: CandidateCounts | undefined;
  let page = 1;
  let totalPages: number;

  do {
    const query = new URLSearchParams({
      source: 'direct',
      state: 'all',
      pageSize: '200',
      page: String(page),
    });
    const result = await apiFetch<CandidateListResponse>(`/employer/candidates?${query}`);
    items.push(...result.items);
    counts = result.counts;
    totalPages = Math.min(result.totalPages, 10);
    page += 1;
  } while (page <= totalPages);

  return {
    items,
    counts: counts ?? { all: 0, new: 0, shortlisted: 0, interview_invited: 0, not_suitable: 0 },
  };
}
