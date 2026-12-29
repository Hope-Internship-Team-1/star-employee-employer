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

export type CandidateSource = 'all' | 'direct' | 'recommended';
export type CandidateStateFilter = 'all' | CandidateState;

export interface CandidateListItem extends DirectCandidate {
  skills: string[];
  tags: string[];
  saved: boolean;
  source: string;
  school: string;
  applied_position_title: LocalizedText | string | null;
  job_status: string;
}

export interface CandidateFilterPosition {
  id: string;
  title: LocalizedText | string;
}

export interface CandidateFilterOptions {
  cities: string[];
  educations: string[];
  skills: string[];
  positions: CandidateFilterPosition[];
}

export interface CandidateListQuery {
  source?: CandidateSource;
  state?: CandidateStateFilter;
  search?: string;
  position_id?: string;
  city?: string;
  education?: string;
  skills?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedCandidatesResult {
  items: CandidateListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  counts: CandidateCounts;
  filters: CandidateFilterOptions;
}

export interface EmployerPosition {
  id: string;
  title: LocalizedText;
  city: string;
  address: string;
  state: string;
  status: string;
  site: string;
  type: string;
}

export interface ResumeWorkHistory {
  id: string;
  company_name: string;
  position: string;
  start_date: string | null;
  end_date: string | null;
  description: string;
}

export interface ResumeEducation {
  id: string;
  school: string;
  level: string;
  major: string;
  start_year: number | null;
  end_year: number | null;
  gpa: number | null;
}

export interface ResumeInternship {
  id: string;
  organisation: string;
  position: string;
  start_date: string | null;
  end_date: string | null;
  description: string;
}

export interface ResumeProject {
  id: string;
  name: string;
  role: string;
  start_date: string | null;
  end_date: string | null;
  description: string;
  link: string;
}

export interface ResumeSkill {
  id: string;
  name: string;
  level: string;
  years: number | null;
}

export interface ResumeLanguage {
  id: string;
  language: string;
  certificate: string;
  score: string;
  expiry: string;
}

export interface ResumeCertificate {
  id: string;
  name: string;
  issuer: string;
  date: string;
  file: string;
}

export interface ResumeHonour {
  id: string;
  title: string;
  issuer: string;
  date: string;
}

export interface ResumeSelfEvaluation {
  summary: string;
  strengths: string;
  development_area: string;
}

export interface ResumeCareerPlan {
  target_role: string;
  target_city: string;
  timeline: string;
  plan: string;
}

export interface ResumeCourseBadge {
  key: string;
  title: LocalizedText | string;
  course_id: string;
  achieved_at: string;
}

export interface CandidateCompanyApplication {
  id: string;
  position_id: string;
  position_title: LocalizedText | string | null;
  applied_at: string;
  state: string;
  interview_at: string | null;
  format: string;
  location: string;
  note: string;
  message: string;
  attachment_url: string;
}

export interface CandidateJobIntention {
  targetRole: string;
  preferredCity: string;
  expectedSalary: number;
  availability: string;
  workMode: string;
}

export interface CandidateResumeDetail {
  id: string;
  name: string;
  position: string;
  city: string;
  education: string;
  expectedSalary: number;
  state: string;
  unlocked: boolean;
  unlockedAt: string | null;
  saved: boolean;
  tags: string[];
  email: string;
  phone: string;
  address: string;
  resumeUrl: string;
  resumeUpdatedAt: string;
  pointsLeft: number | null;
  jobIntention: CandidateJobIntention;
  workHistories: ResumeWorkHistory[];
  educations: ResumeEducation[];
  internships: ResumeInternship[];
  projects: ResumeProject[];
  skills: ResumeSkill[];
  languages: ResumeLanguage[];
  certificates: ResumeCertificate[];
  honours: ResumeHonour[];
  selfEvaluation: ResumeSelfEvaluation | null;
  careerPlan: ResumeCareerPlan | null;
  courseBadges: ResumeCourseBadge[];
  applications: CandidateCompanyApplication[];
}

export interface UnlockCandidateResult {
  candidate_id: string;
  unlocked: boolean;
  unlocked_at?: string | null;
  deducted?: number;
  points_left?: number;
  remaining_points?: number;
  contact?: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    resume_url?: string;
  };
}

export interface UpdateCandidateTagsPayload {
  saved?: boolean;
  tags?: string[];
  add_tags?: string[];
  remove_tags?: string[];
}

export interface UpdateCandidateTagsResult {
  candidate_id: string;
  saved: boolean;
  tags: string[];
  state: string;
}

export interface InviteCandidatePayload {
  position_id: string;
  interview_at: string;
  format: 'online' | 'onsite';
  location?: string;
  note?: string;
}

export interface InviteCandidateResult {
  candidate_id: string;
  position_id: string;
  application_id: string;
  state: string;
  interview_at: string;
  format: string;
  location: string;
  note: string;
}

const EMPTY_COUNTS: CandidateCounts = {
  all: 0,
  new: 0,
  shortlisted: 0,
  interview_invited: 0,
  not_suitable: 0,
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
    .filter((entry) => entry.length > 0);
}

function asLocalizedOrString(value: unknown): LocalizedText | string | null {
  if (typeof value === 'string') return value.trim() || null;
  if (value && typeof value === 'object') {
    const rec = value as Record<string, unknown>;
    const en = asString(rec.en);
    const id = asString(rec.id);
    if (en || id) return { en, id };
  }
  return null;
}

export function normalizeCandidateList(raw: unknown): PaginatedCandidatesResult {
  const root = asRecord(raw);
  const rawItems = Array.isArray(root.items) ? root.items : [];
  const items: CandidateListItem[] = rawItems.map((entry) => {
    const item = asRecord(entry);
    const state = asString(item.state) || 'new';
    return {
      id: asString(item.id) || asString(item.candidate_id),
      name: asString(item.name) || asString(item.candidate_name),
      position:
        asString(item.position) ||
        asString(asStringArray(item.positions)[0]) ||
        asString(item.target_role),
      city: asString(item.city),
      education: asString(item.education) || asString(item.highest_education),
      expected_salary: asNumber(item.expected_salary),
      applied_on: asString(item.applied_on) || asString(item.applied_at) || null,
      applied_position_id: asString(item.applied_position_id) || asString(item.position_id) || null,
      applied_position_title:
        asLocalizedOrString(item.applied_position_title) ??
        asLocalizedOrString(item.position_title),
      state,
      unlocked: Boolean(item.unlocked),
      skills: asStringArray(item.skills),
      tags: asStringArray(item.tags),
      saved: typeof item.saved === 'boolean' ? item.saved : state === 'shortlisted',
      source: asString(item.source),
      school: asString(item.school),
      job_status: asString(item.job_status),
    };
  });

  const rawCounts = asRecord(root.counts);
  const counts: CandidateCounts = {
    all: asNumber(rawCounts.all),
    new: asNumber(rawCounts.new),
    shortlisted: asNumber(rawCounts.shortlisted),
    interview_invited: asNumber(rawCounts.interview_invited),
    not_suitable: asNumber(rawCounts.not_suitable),
  };

  const rawFilters = asRecord(root.filters);
  const rawPositions = Array.isArray(rawFilters.positions) ? rawFilters.positions : [];
  const positions: CandidateFilterPosition[] = rawPositions
    .map((entry) => {
      if (typeof entry === 'string') {
        const val = entry.trim();
        return val ? { id: val, title: val } : null;
      }
      const pos = asRecord(entry);
      const id = asString(pos.id) || asString(pos.position_id);
      const title = asLocalizedOrString(pos.title) ?? id;
      return id ? { id, title } : null;
    })
    .filter((entry): entry is CandidateFilterPosition => entry !== null);

  return {
    items,
    total: asNumber(root.total) || items.length,
    page: Math.max(1, asNumber(root.page) || 1),
    pageSize: Math.max(1, asNumber(root.pageSize) || 10),
    totalPages: Math.max(1, asNumber(root.totalPages) || 1),
    counts,
    filters: {
      cities: asStringArray(rawFilters.cities),
      educations: asStringArray(rawFilters.educations ?? rawFilters.education_levels),
      skills: asStringArray(rawFilters.skills),
      positions,
    },
  };
}

export function normalizeCandidateDetail(raw: unknown): CandidateResumeDetail {
  const root = asRecord(raw);
  const userObj = asRecord(root.candidate ?? root.user ?? root.profile);
  const contactObj = asRecord(root.contact);
  const intentionObj = asRecord(root.job_intention ?? userObj.job_intention);
  const modulesObj = asRecord(root.modules ?? root.resume);

  const pickList = (key: string, altKey?: string): unknown[] => {
    const candidates = [
      root[key],
      altKey ? root[altKey] : undefined,
      modulesObj[key],
      altKey ? modulesObj[altKey] : undefined,
      userObj[key],
      altKey ? userObj[altKey] : undefined,
    ];
    const found = candidates.find(Array.isArray);
    return Array.isArray(found) ? found : [];
  };

  const workHistories: ResumeWorkHistory[] = pickList('work_histories', 'workHistories').map(
    (entry, idx) => {
      const item = asRecord(entry);
      return {
        id: asString(item.id) || `wh-${idx}`,
        company_name: asString(item.company_name) || asString(item.company),
        position: asString(item.position) || asString(item.title),
        start_date: asString(item.start_date) || null,
        end_date: asString(item.end_date) || null,
        description: asString(item.description),
      };
    },
  );

  const educations: ResumeEducation[] = pickList('educations', 'education_history').map(
    (entry, idx) => {
      const item = asRecord(entry);
      return {
        id: asString(item.id) || `edu-${idx}`,
        school: asString(item.school) || asString(item.institution),
        level: asString(item.level) || asString(item.degree),
        major: asString(item.major),
        start_year: asNullableNumber(item.start_year),
        end_year: asNullableNumber(item.end_year),
        gpa: asNullableNumber(item.gpa),
      };
    },
  );

  const internships: ResumeInternship[] = pickList('internships', 'internship_experiences').map(
    (entry, idx) => {
      const item = asRecord(entry);
      return {
        id: asString(item.id) || `intern-${idx}`,
        organisation: asString(item.organisation) || asString(item.company_name),
        position: asString(item.position),
        start_date: asString(item.start_date) || null,
        end_date: asString(item.end_date) || null,
        description: asString(item.description),
      };
    },
  );

  const projects: ResumeProject[] = pickList('project_experiences', 'projects').map(
    (entry, idx) => {
      const item = asRecord(entry);
      return {
        id: asString(item.id) || `proj-${idx}`,
        name: asString(item.name) || asString(item.title),
        role: asString(item.role),
        start_date: asString(item.start_date) || null,
        end_date: asString(item.end_date) || null,
        description: asString(item.description),
        link: asString(item.link),
      };
    },
  );

  const skills: ResumeSkill[] = pickList('professional_skills', 'skills').map((entry, idx) => {
    if (typeof entry === 'string') {
      return { id: `skill-${idx}`, name: entry.trim(), level: '', years: null };
    }
    const item = asRecord(entry);
    return {
      id: asString(item.id) || `skill-${idx}`,
      name: asString(item.name) || asString(item.skill),
      level: asString(item.level),
      years: asNullableNumber(item.years),
    };
  });

  const languages: ResumeLanguage[] = pickList('languages', 'language_proficiencies').map(
    (entry, idx) => {
      const item = asRecord(entry);
      return {
        id: asString(item.id) || `lang-${idx}`,
        language: asString(item.language) || asString(item.name),
        certificate: asString(item.certificate),
        score: asString(item.score) || asString(item.level),
        expiry: asString(item.expiry),
      };
    },
  );

  const certificates: ResumeCertificate[] = pickList('certificates').map((entry, idx) => {
    const item = asRecord(entry);
    return {
      id: asString(item.id) || `cert-${idx}`,
      name: asString(item.name) || asString(item.title),
      issuer: asString(item.issuer),
      date: asString(item.date),
      file: asString(item.file),
    };
  });

  const honours: ResumeHonour[] = pickList('honours', 'awards').map((entry, idx) => {
    const item = asRecord(entry);
    return {
      id: asString(item.id) || `hon-${idx}`,
      title: asString(item.title) || asString(item.name),
      issuer: asString(item.issuer),
      date: asString(item.date),
    };
  });

  const rawSelfEval = asRecord(
    root.self_evaluation ?? modulesObj.self_evaluation ?? userObj.self_evaluation,
  );
  const selfEvaluation: ResumeSelfEvaluation | null =
    asString(rawSelfEval.summary) ||
    asString(rawSelfEval.strengths) ||
    asString(rawSelfEval.development_area)
      ? {
          summary: asString(rawSelfEval.summary),
          strengths: asString(rawSelfEval.strengths),
          development_area: asString(rawSelfEval.development_area),
        }
      : null;

  const rawCareer = asRecord(root.career_plan ?? modulesObj.career_plan ?? userObj.career_plan);
  const careerPlan: ResumeCareerPlan | null =
    asString(rawCareer.plan) ||
    asString(rawCareer.target_role) ||
    asString(rawCareer.target_city) ||
    asString(rawCareer.timeline)
      ? {
          target_role: asString(rawCareer.target_role),
          target_city: asString(rawCareer.target_city),
          timeline: asString(rawCareer.timeline),
          plan: asString(rawCareer.plan),
        }
      : null;

  const courseBadges: ResumeCourseBadge[] = pickList('course_badges', 'achievements').map(
    (entry, idx) => {
      const item = asRecord(entry);
      return {
        key: asString(item.key) || `badge-${idx}`,
        title: asLocalizedOrString(item.title) ?? (asString(item.name) || 'Course Badge'),
        course_id: asString(item.course_id),
        achieved_at: asString(item.achieved_at),
      };
    },
  );

  const applications: CandidateCompanyApplication[] = pickList('applications').map((entry, idx) => {
    const item = asRecord(entry);
    return {
      id: asString(item.id) || asString(item.application_id) || `app-${idx}`,
      position_id: asString(item.position_id) || asString(item.job_id),
      position_title:
        asLocalizedOrString(item.position_title) ?? asLocalizedOrString(item.job_title),
      applied_at: asString(item.applied_at),
      state: asString(item.state) || asString(item.application_state),
      interview_at: asString(item.interview_at) || asString(item.scheduled_at) || null,
      format: asString(item.format) || asString(item.interview_format),
      location: asString(item.location) || asString(item.interview_location),
      note: asString(item.note) || asString(item.interview_note),
      message: asString(item.message),
      attachment_url: asString(item.attachment_url),
    };
  });

  const positions = [
    ...asStringArray(intentionObj.positions),
    ...asStringArray(root.positions),
    ...asStringArray(userObj.positions),
  ];
  const primaryPosition =
    asString(intentionObj.target_role) ||
    asString(intentionObj.position) ||
    positions[0] ||
    asString(root.position) ||
    asString(userObj.position) ||
    careerPlan?.target_role ||
    workHistories[0]?.position ||
    '';

  const city =
    asString(root.city) ||
    asString(userObj.city) ||
    asString(intentionObj.preferred_city) ||
    asString(intentionObj.city) ||
    careerPlan?.target_city ||
    '';

  const expectedSalary =
    asNumber(intentionObj.expected_salary) ||
    asNumber(root.expected_salary) ||
    asNumber(userObj.expected_salary);

  const state = asString(root.state) || asString(userObj.state) || applications[0]?.state || 'new';

  const savedRaw = root.saved ?? userObj.saved;
  const saved = typeof savedRaw === 'boolean' ? savedRaw : state === 'shortlisted';

  const pointsLeft =
    asNullableNumber(root.points_left) ??
    asNullableNumber(root.remaining_points) ??
    asNullableNumber(root.points_balance);

  return {
    id: asString(root.id) || asString(root.candidate_id) || asString(userObj.id),
    name:
      asString(contactObj.name) ||
      asString(root.name) ||
      asString(root.candidate_name) ||
      asString(userObj.name),
    position: primaryPosition,
    city,
    education:
      asString(root.education) ||
      asString(root.highest_education) ||
      asString(userObj.highest_education) ||
      asString(userObj.education) ||
      educations[0]?.level ||
      '',
    expectedSalary,
    state,
    unlocked: Boolean(root.unlocked ?? userObj.unlocked),
    unlockedAt: asString(root.unlocked_at) || asString(userObj.unlocked_at) || null,
    saved,
    tags: asStringArray(root.tags ?? userObj.tags),
    email: asString(contactObj.email) || asString(root.email) || asString(userObj.email),
    phone: asString(contactObj.phone) || asString(root.phone) || asString(userObj.phone),
    address: asString(contactObj.address) || asString(root.address) || asString(userObj.address),
    resumeUrl:
      asString(contactObj.resume_url) ||
      asString(root.resume_url) ||
      asString(userObj.resume_url) ||
      applications[0]?.attachment_url ||
      '',
    resumeUpdatedAt:
      asString(root.resume_updated_at) || asString(root.updated_at) || asString(userObj.updated_at),
    pointsLeft,
    jobIntention: {
      targetRole:
        asString(intentionObj.target_role) ||
        (positions.length > 0 ? positions.slice(0, 2).join(', ') : '') ||
        primaryPosition,
      preferredCity:
        asString(intentionObj.preferred_city) ||
        asString(intentionObj.city) ||
        careerPlan?.target_city ||
        city,
      expectedSalary,
      availability:
        asString(intentionObj.availability) ||
        asString(intentionObj.job_status) ||
        asString(root.job_status) ||
        asString(userObj.job_status) ||
        careerPlan?.timeline ||
        '',
      workMode:
        asString(intentionObj.work_mode) ||
        asString(intentionObj.site) ||
        asString(intentionObj.employment_type) ||
        asString(root.work_mode) ||
        '',
    },
    workHistories,
    educations,
    internships,
    projects: projects.filter((p) => p.name || p.description),
    skills: skills.filter((s) => s.name),
    languages: languages.filter((l) => l.language),
    certificates: certificates.filter((c) => c.name),
    honours: honours.filter((h) => h.title),
    selfEvaluation,
    careerPlan,
    courseBadges,
    applications,
  };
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
    counts: counts ?? EMPTY_COUNTS,
  };
}

export async function listEmployerCandidates(
  query: CandidateListQuery = {},
): Promise<PaginatedCandidatesResult> {
  const params = new URLSearchParams({
    source: query.source ?? 'all',
    state: query.state ?? 'all',
    page: String(query.page ?? 1),
    pageSize: String(query.pageSize ?? 12),
  });
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.position_id?.trim()) params.set('position_id', query.position_id.trim());
  if (query.city?.trim()) params.set('city', query.city.trim());
  if (query.education?.trim()) params.set('education', query.education.trim());
  if (query.skills?.trim()) params.set('skills', query.skills.trim());

  const raw = await apiFetch<unknown>(`/employer/candidates?${params}`);
  return normalizeCandidateList(raw);
}

export async function getCandidateDetail(id: string): Promise<CandidateResumeDetail> {
  const raw = await apiFetch<unknown>(`/employer/candidates/${encodeURIComponent(id)}`);
  return normalizeCandidateDetail(raw);
}

export async function unlockCandidateResume(id: string): Promise<UnlockCandidateResult> {
  return apiFetch<UnlockCandidateResult>(`/employer/candidates/${encodeURIComponent(id)}/unlock`, {
    method: 'POST',
  });
}

export async function updateCandidateTags(
  id: string,
  payload: UpdateCandidateTagsPayload,
): Promise<UpdateCandidateTagsResult> {
  return apiFetch<UpdateCandidateTagsResult>(
    `/employer/candidates/${encodeURIComponent(id)}/tags`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function markCandidateNotSuitable(
  id: string,
  positionId?: string,
): Promise<{ candidate_id: string; state: string }> {
  return apiFetch<{ candidate_id: string; state: string }>(
    `/employer/candidates/${encodeURIComponent(id)}/not-suitable`,
    {
      method: 'POST',
      body: JSON.stringify(positionId ? { position_id: positionId } : {}),
    },
  );
}

export async function inviteCandidateToInterview(
  id: string,
  payload: InviteCandidatePayload,
): Promise<InviteCandidateResult> {
  return apiFetch<InviteCandidateResult>(`/employer/candidates/${encodeURIComponent(id)}/invite`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listEmployerPositions(
  state: 'all' | 'live' | 'to_publish' | 'recycled' = 'all',
): Promise<EmployerPosition[]> {
  const params = new URLSearchParams({ state, pageSize: '100', page: '1' });
  const raw = await apiFetch<unknown>(`/employer/positions?${params}`);
  const root = asRecord(raw);
  const items = Array.isArray(root.items) ? root.items : [];
  return items
    .map((entry) => {
      const item = asRecord(entry);
      const id = asString(item.id);
      if (!id) return null;
      const titleRaw = asRecord(item.title);
      return {
        id,
        title: {
          en: asString(titleRaw.en) || asString(titleRaw.id) || id,
          id: asString(titleRaw.id) || asString(titleRaw.en) || id,
        },
        city: asString(item.city),
        address: asString(item.address),
        state: asString(item.state),
        status: asString(item.status),
        site: asString(item.site),
        type: asString(item.type),
      };
    })
    .filter((pos): pos is EmployerPosition => pos !== null);
}
