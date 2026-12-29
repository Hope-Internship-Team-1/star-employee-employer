import { describe, expect, it } from 'vitest';
import {
  extractResumeFileName,
  formatTimelineRange,
  formatWibSlotPreview,
  upcomingWibSlots,
  wibDateTimeToIso,
} from '../lib/format';
import { normalizeCandidateDetail, normalizeCandidateList } from '../services/employer';

describe('resume format helpers', () => {
  it('formats timeline ranges for ongoing work, education years, and empty dates', () => {
    expect(formatTimelineRange('2023', null, 'Present', 'en')).toBe('2023 – Present');
    expect(formatTimelineRange(2016, 2020, 'Present', 'en')).toBe('2016 – 2020');
    expect(formatTimelineRange('2022-01-10', '2024-06-30', 'Sekarang', 'id')).toContain('2022');
    expect(formatTimelineRange(null, null, 'Present', 'en')).toBe('—');
  });

  it('converts WIB date and time strings to UTC ISO timestamps', () => {
    expect(wibDateTimeToIso('2026-12-30', '10:00')).toBe('2026-12-30T03:00:00.000Z');
    expect(wibDateTimeToIso('2026-12-30', '00:30')).toBe('2026-12-29T17:30:00.000Z');
    expect(wibDateTimeToIso('bad-date', '10:00')).toBeNull();
    expect(wibDateTimeToIso('2026-12-30', '99:99')).toBeNull();
  });

  it('builds three upcoming WIB interview slots and preview strings', () => {
    const slots = upcomingWibSlots(new Date('2026-12-29T05:00:00Z'), 'en');
    expect(slots).toHaveLength(3);
    expect(slots[0]).toMatchObject({ date: '2026-12-30', time: '10:00' });
    expect(slots[1]).toMatchObject({ date: '2026-12-30', time: '14:00' });
    expect(slots[2]).toMatchObject({ date: '2026-12-31', time: '11:00' });
    expect(formatWibSlotPreview('2026-12-30', '10:00', 'en')).toContain('10:00 WIB');
  });

  it('extracts resume PDF filenames or falls back when masked', () => {
    expect(extractResumeFileName('https://cdn.xeyla.site/cv/R_Pratama_2026.pdf?sig=1', 'R')).toBe(
      'R_Pratama_2026.pdf',
    );
    expect(extractResumeFileName('***', 'X*** V*** A***')).toBe('X_V_A_CV.pdf');
    expect(extractResumeFileName('', 'R. Pratama')).toBe('R_Pratama_CV.pdf');
  });
});

describe('candidate API normalizers', () => {
  it('normalizes candidate list items, counts, and filter options', () => {
    const result = normalizeCandidateList({
      items: [
        {
          id: 'cand_1',
          name: 'R*** P***',
          positions: ['Backend Engineer'],
          city: 'Jakarta Selatan',
          highest_education: 'S1',
          expected_salary: 22_000_000,
          state: 'shortlisted',
          unlocked: false,
          skills: ['Go', 'PostgreSQL'],
          tags: ['Strong Go'],
        },
      ],
      total: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
      counts: { all: 1, new: 0, shortlisted: 1, interview_invited: 0, not_suitable: 0 },
      filters: {
        cities: ['Jakarta Selatan'],
        educations: ['S1'],
        skills: ['Go'],
        positions: [{ id: 'job_1', title: { en: 'Backend Engineer', id: 'Insinyur Backend' } }],
      },
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].position).toBe('Backend Engineer');
    expect(result.items[0].education).toBe('S1');
    expect(result.items[0].saved).toBe(true);
    expect(result.filters.positions[0].id).toBe('job_1');
  });

  it('normalizes nested candidate resume detail and all 10 modules', () => {
    const detail = normalizeCandidateDetail({
      candidate: {
        id: 'cand_42',
        name: 'Raka Pratama',
        city: 'Jakarta Selatan',
        highest_education: 'S1',
        expected_salary: 22_000_000,
        unlocked: true,
      },
      contact: {
        email: 'raka.pratama@gmail.com',
        phone: '+6281288401920',
        resume_url: 'https://cdn.xeyla.site/R_Pratama_CV.pdf',
      },
      job_intention: {
        positions: ['Staff Backend (Go)'],
        city: 'Jakarta Selatan',
        availability: '30 days notice',
        work_mode: 'Hybrid / Onsite',
      },
      modules: {
        work_histories: [
          {
            id: 'wh_1',
            position: 'Senior Backend Engineer',
            company_name: 'PT Dompet Kilat',
            start_date: '2023-01-01',
            end_date: null,
            description: 'Built clearing ledger.',
          },
        ],
        educations: [
          {
            id: 'ed_1',
            school: 'ITB',
            level: 'S1',
            major: 'Informatics',
            start_year: 2016,
            end_year: 2020,
            gpa: 3.74,
          },
        ],
        internships: [{ id: 'in_1', organisation: 'Telkom', position: 'Intern' }],
        project_experiences: [{ id: 'pr_1', name: 'QRIS Engine', description: 'Reconciliation' }],
        professional_skills: [{ id: 'sk_1', name: 'Go', level: 'expert', years: 4 }],
        languages: [{ id: 'lg_1', language: 'English', certificate: 'IELTS', score: '7.5' }],
        certificates: [{ id: 'ct_1', name: 'CKAD', issuer: 'CNCF', date: '2024-05-01' }],
        honours: [{ id: 'hn_1', title: 'Best Graduate', issuer: 'ITB' }],
        self_evaluation: { summary: 'Correctness and throughput.' },
        career_plan: {
          target_role: 'Principal Engineer',
          target_city: 'Jakarta',
          timeline: '3 years',
          plan: 'Lead financial infra teams.',
        },
      },
      course_badges: [{ key: 'go-101', title: { en: 'Go Mastery', id: 'Mahir Go' } }],
      applications: [
        {
          application_id: 'app_1',
          position_id: 'job_1',
          position_title: { en: 'Staff Backend', id: 'Staff Backend' },
          state: 'interview_invited',
          interview_at: '2026-12-30T03:00:00Z',
          format: 'online',
        },
      ],
      tags: ['Strong Go', 'Fintech exp'],
      saved: true,
    });

    expect(detail.id).toBe('cand_42');
    expect(detail.unlocked).toBe(true);
    expect(detail.email).toBe('raka.pratama@gmail.com');
    expect(detail.jobIntention.targetRole).toBe('Staff Backend (Go)');
    expect(detail.workHistories).toHaveLength(1);
    expect(detail.educations[0].gpa).toBe(3.74);
    expect(detail.internships).toHaveLength(1);
    expect(detail.projects).toHaveLength(1);
    expect(detail.skills[0].name).toBe('Go');
    expect(detail.languages[0].score).toBe('7.5');
    expect(detail.certificates[0].name).toBe('CKAD');
    expect(detail.honours[0].title).toBe('Best Graduate');
    expect(detail.selfEvaluation?.summary).toContain('Correctness');
    expect(detail.careerPlan?.target_role).toBe('Principal Engineer');
    expect(detail.courseBadges).toHaveLength(1);
    expect(detail.applications[0].state).toBe('interview_invited');
    expect(detail.state).toBe('interview_invited');
    expect(detail.saved).toBe(true);
    expect(detail.tags).toEqual(['Strong Go', 'Fintech exp']);
  });
});
