import { useEffect, useState } from 'react';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLocale, useMessages } from '../../i18n/context';
import type { Locale } from '../../i18n/messages';
import { formatSalaryCompact, initials } from '../../lib/format';
import { ApiError } from '../../services/client';
import type { LocalizedText } from '../../services/employer';
import {
  createEmployerPosition,
  getEmployerPosition,
  normalizePositionState,
  publishEmployerPosition,
  updateEmployerPosition,
  validatePositionInput,
  type EmployerPosition,
  type EmployerPositionInput,
  type PositionState,
} from '../../services/positions';
import { useEmployerSession } from '../../session/sessionContext';

const EMPLOYMENT_TYPES = ['full_time', 'contract', 'part_time', 'internship'] as const;
const WORK_SITES = ['onsite', 'hybrid', 'remote'] as const;

type FormState = {
  titleEn: string;
  titleId: string;
  employmentType: string;
  site: string;
  city: string;
  address: string;
  salaryMin: string;
  salaryMax: string;
  headcount: number;
  educationEn: string;
  educationId: string;
  experienceEn: string;
  experienceId: string;
  deadline: string;
  skills: string[];
  descriptionEn: string;
  descriptionId: string;
  responsibilities: LocalizedText[];
  requirements: LocalizedText[];
};

function emptyForm(defaultCity: string): FormState {
  return {
    titleEn: '',
    titleId: '',
    employmentType: 'full_time',
    site: 'onsite',
    city: defaultCity,
    address: '',
    salaryMin: '',
    salaryMax: '',
    headcount: 1,
    educationEn: '',
    educationId: '',
    experienceEn: '',
    experienceId: '',
    deadline: '',
    skills: [],
    descriptionEn: '',
    descriptionId: '',
    responsibilities: [],
    requirements: [],
  };
}

function formFromPosition(pos: EmployerPosition): FormState {
  return {
    titleEn: pos.title?.en ?? '',
    titleId: pos.title?.id ?? '',
    employmentType: pos.type || 'full_time',
    site: pos.site || 'onsite',
    city: pos.city || '',
    address: pos.address || '',
    salaryMin: pos.salaryMin && pos.salaryMin > 0 ? String(pos.salaryMin) : '',
    salaryMax: pos.salaryMax && pos.salaryMax > 0 ? String(pos.salaryMax) : '',
    headcount: pos.headcount && pos.headcount > 0 ? pos.headcount : 1,
    educationEn: pos.education?.en ?? '',
    educationId: pos.education?.id ?? '',
    experienceEn: pos.experience?.en ?? '',
    experienceId: pos.experience?.id ?? '',
    deadline: pos.deadline ? pos.deadline.slice(0, 10) : '',
    skills: pos.skills ?? [],
    descriptionEn: pos.description?.en ?? '',
    descriptionId: pos.description?.id ?? '',
    responsibilities: pos.responsibilities ?? [],
    requirements: pos.requirements ?? [],
  };
}

function parseDigits(raw: string): number | undefined {
  const cleaned = raw.replace(/[^0-9]/g, '');
  if (!cleaned) return undefined;
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : undefined;
}

function fill(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

export default function PositionEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const t = useMessages();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const { session, refresh } = useEmployerSession();

  const [contentLang, setContentLang] = useState<Locale>(locale);
  const [form, setForm] = useState<FormState>(() => emptyForm(session?.company.city ?? ''));
  const [positionState, setPositionState] = useState<PositionState | 'new'>(
    isEditing ? 'to_publish' : 'new',
  );
  const [loadedId, setLoadedId] = useState<string | null>(isEditing ? null : 'new');
  const [loadError, setLoadError] = useState(false);

  const [skillDraft, setSkillDraft] = useState('');
  const [respDraft, setRespDraft] = useState('');
  const [reqDraft, setReqDraft] = useState('');

  const [savingMode, setSavingMode] = useState<'draft' | 'publish' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getEmployerPosition(id)
      .then((pos) => {
        if (!active) return;
        setForm(formFromPosition(pos));
        setPositionState(normalizePositionState(pos));
        setLoadedId(id);
        setLoadError(false);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        if (caught instanceof ApiError && caught.status === 401) {
          refresh().catch(() => undefined);
          return;
        }
        setLoadedId(id);
        setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [id, refresh]);

  const loading = isEditing && loadedId !== id;

  function buildPayload(): EmployerPositionInput {
    const titleEn = form.titleEn.trim() || form.titleId.trim();
    const titleId = form.titleId.trim() || form.titleEn.trim();
    const descEn = form.descriptionEn.trim() || form.descriptionId.trim();
    const descId = form.descriptionId.trim() || form.descriptionEn.trim();
    const eduEn = form.educationEn.trim() || form.educationId.trim();
    const eduId = form.educationId.trim() || form.educationEn.trim();
    const expEn = form.experienceEn.trim() || form.experienceId.trim();
    const expId = form.experienceId.trim() || form.experienceEn.trim();

    const payload: EmployerPositionInput = {
      title: { en: titleEn, id: titleId },
      city: form.city.trim(),
      address: form.address.trim() || undefined,
      employment_type: form.employmentType,
      type: form.employmentType,
      site: form.site,
      language: contentLang,
      salary_min: parseDigits(form.salaryMin),
      salary_max: parseDigits(form.salaryMax),
      headcount: form.headcount,
      deadline: form.deadline.trim() || undefined,
      skills: form.skills,
      responsibilities: form.responsibilities,
      requirements: form.requirements,
    };

    if (descEn || descId) payload.description = { en: descEn, id: descId };
    if (eduEn || eduId) payload.education = { en: eduEn, id: eduId };
    if (expEn || expId) payload.experience = { en: expEn, id: expId };

    return payload;
  }

  async function handleSave(mode: 'draft' | 'publish') {
    const payload = buildPayload();
    const validation = validatePositionInput(payload);
    if (validation) {
      setError(t.positionEditor.validation[validation]);
      setNotice(null);
      return;
    }

    setSavingMode(mode);
    setError(null);
    setNotice(null);
    try {
      let saved: EmployerPosition;
      if (id) {
        saved = await updateEmployerPosition(id, payload);
      } else {
        saved = await createEmployerPosition(payload);
      }

      if (mode === 'publish' && normalizePositionState(saved) !== 'live') {
        saved = await publishEmployerPosition(saved.id);
      }

      setPositionState(normalizePositionState(saved));
      setNotice(mode === 'publish' ? t.positionEditor.publishedToast : t.positionEditor.savedToast);

      if (!id && saved.id) {
        navigate(`/positions/${saved.id}/edit`, { replace: true });
      }
    } catch {
      setError(t.positionEditor.saveError);
    } finally {
      setSavingMode(null);
    }
  }

  function addSkill() {
    const cleaned = skillDraft.trim();
    if (!cleaned) return;
    if (!form.skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setForm((prev) => ({ ...prev, skills: [...prev.skills, cleaned] }));
    }
    setSkillDraft('');
  }

  function addResponsibility() {
    const cleaned = respDraft.trim();
    if (!cleaned) return;
    setForm((prev) => ({
      ...prev,
      responsibilities: [...prev.responsibilities, { en: cleaned, id: cleaned }],
    }));
    setRespDraft('');
  }

  function addRequirement() {
    const cleaned = reqDraft.trim();
    if (!cleaned) return;
    setForm((prev) => ({
      ...prev,
      requirements: [...prev.requirements, { en: cleaned, id: cleaned }],
    }));
    setReqDraft('');
  }

  if (loading) {
    return (
      <div
        role="status"
        className="flex flex-1 items-center justify-center py-24 font-mono text-mono-md text-on-surface-variant"
      >
        {t.positionEditor.loading}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-md py-24 text-center">
        <h1 className="font-headline text-headline-md text-on-surface">
          {t.positionEditor.loadErrorTitle}
        </h1>
        <Link
          to="/positions"
          className="rounded bg-primary px-md py-sm font-label text-label-sm text-on-primary hover:bg-primary-hover"
        >
          {t.positionEditor.backToPositions}
        </Link>
      </div>
    );
  }

  const companyName = session?.company.name ?? '';
  const companyInitials = session?.company.initials || initials(companyName);
  const previewTitle =
    (contentLang === 'id' ? form.titleId || form.titleEn : form.titleEn || form.titleId) ||
    t.positionEditor.untitled;
  const previewDesc =
    contentLang === 'id'
      ? form.descriptionId || form.descriptionEn
      : form.descriptionEn || form.descriptionId;
  const previewExp =
    contentLang === 'id'
      ? form.experienceId || form.experienceEn
      : form.experienceEn || form.experienceId;

  const salMinNum = parseDigits(form.salaryMin);
  const salMaxNum = parseDigits(form.salaryMax);
  const previewSalary =
    salMinNum && salMaxNum
      ? `${formatSalaryCompact(salMinNum, contentLang)} – ${formatSalaryCompact(salMaxNum, contentLang)}`
      : salMinNum
        ? `${formatSalaryCompact(salMinNum, contentLang)}+`
        : salMaxNum
          ? formatSalaryCompact(salMaxNum, contentLang)
          : t.workbench.salaryUnset;

  const statusBadge =
    positionState === 'live'
      ? t.positionEditor.statusLive
      : positionState === 'recycled'
        ? t.positionEditor.statusRecycled
        : positionState === 'new'
          ? t.positionEditor.statusNew
          : t.positionEditor.statusDraft;

  const typeLabels = t.positions.types as Record<string, string>;
  const siteLabels = t.positions.sites as Record<string, string>;

  return (
    <div className="flex flex-1 flex-col gap-lg">
      <div className="flex flex-wrap items-center justify-between gap-md border-b border-outline pb-md">
        <div className="flex flex-wrap items-center gap-sm">
          <Link
            to="/positions"
            className="inline-flex items-center gap-xs font-label text-label-sm text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t.positionEditor.backToPositions}</span>
          </Link>
          <span className="text-outline">/</span>
          <span className="font-body text-body-md font-medium text-on-surface">{previewTitle}</span>
          <span className="rounded-full bg-surface-recessed px-sm py-0.5 font-mono text-mono-sm text-on-surface-variant">
            {statusBadge}
          </span>
        </div>

        <div
          role="group"
          aria-label={t.positionEditor.contentLanguageAria}
          className="inline-flex items-center rounded-full border border-outline bg-surface-recessed p-xs"
        >
          {(['en', 'id'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setContentLang(lang)}
              className={[
                'rounded-full px-sm py-0.5 font-mono text-mono-sm transition-colors duration-state-change',
                contentLang === lang
                  ? 'bg-surface-elevated font-medium text-on-surface'
                  : 'text-on-surface-variant hover:text-on-surface',
              ].join(' ')}
            >
              {lang === 'en' ? t.positionEditor.enContent : t.positionEditor.idContent}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded border border-primary bg-primary-container px-md py-sm font-body text-body-sm text-on-primary-container"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded border border-outline bg-secondary-container px-md py-sm font-body text-body-sm text-on-secondary-container"
        >
          {notice}
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-xl lg:grid-cols-12">
        <div className="flex flex-col gap-xl pb-16 lg:col-span-7">
          <section className="flex flex-col gap-lg border-b border-outline pb-xl">
            <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
              {t.positionEditor.sectionBasics}
            </span>

            <div className="grid grid-cols-1 gap-lg md:grid-cols-2">
              <label className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.titleEnLabel}
                </span>
                <input
                  type="text"
                  value={form.titleEn}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, titleEn: event.target.value }))
                  }
                  placeholder={t.positionEditor.titleEnPlaceholder}
                  className="w-full border-0 border-b border-outline bg-transparent px-0 py-sm font-body text-body-md font-medium text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.titleIdLabel}
                </span>
                <input
                  type="text"
                  value={form.titleId}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, titleId: event.target.value }))
                  }
                  placeholder={t.positionEditor.titleIdPlaceholder}
                  className="w-full border-0 border-b border-outline bg-transparent px-0 py-sm font-body text-body-md text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-lg md:grid-cols-2">
              <div className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.employmentTypeLabel}
                </span>
                <div className="inline-flex flex-wrap gap-xs pt-xs">
                  {EMPLOYMENT_TYPES.map((typeKey) => {
                    const active = form.employmentType === typeKey;
                    return (
                      <button
                        key={typeKey}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, employmentType: typeKey }))}
                        className={[
                          'rounded px-md py-xs font-label text-label-sm transition-colors duration-state-change',
                          active
                            ? 'border border-primary bg-primary-container text-primary-hover'
                            : 'bg-surface-recessed text-on-surface-variant hover:text-on-surface',
                        ].join(' ')}
                      >
                        {typeLabels[typeKey] ?? typeKey}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.workSiteLabel}
                </span>
                <div className="inline-flex flex-wrap gap-xs pt-xs">
                  {WORK_SITES.map((siteKey) => {
                    const active = form.site === siteKey;
                    return (
                      <button
                        key={siteKey}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, site: siteKey }))}
                        className={[
                          'rounded px-md py-xs font-label text-label-sm transition-colors duration-state-change',
                          active
                            ? 'border border-primary bg-primary-container text-primary-hover'
                            : 'bg-surface-recessed text-on-surface-variant hover:text-on-surface',
                        ].join(' ')}
                      >
                        {siteLabels[siteKey] ?? siteKey}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-lg md:grid-cols-2">
              <label className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.cityLabel}
                </span>
                <input
                  type="text"
                  value={form.city}
                  onChange={(event) => setForm((prev) => ({ ...prev, city: event.target.value }))}
                  placeholder={t.positionEditor.cityPlaceholder}
                  className="w-full border-0 border-b border-outline bg-transparent px-0 py-sm font-body text-body-md text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.addressLabel}
                </span>
                <input
                  type="text"
                  value={form.address}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, address: event.target.value }))
                  }
                  placeholder={t.positionEditor.addressPlaceholder}
                  className="w-full border-0 border-b border-outline bg-transparent px-0 py-sm font-body text-body-md text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
              </label>
            </div>
          </section>

          <section className="flex flex-col gap-lg border-b border-outline pb-xl">
            <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
              {t.positionEditor.sectionCompensation}
            </span>

            <div className="grid grid-cols-1 gap-lg md:grid-cols-3">
              <label className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.salaryMinLabel}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.salaryMin}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, salaryMin: event.target.value }))
                  }
                  placeholder="12000000"
                  className="w-full border-0 border-b border-outline bg-transparent px-0 py-sm font-mono text-mono-md tabular-nums text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.salaryMaxLabel}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.salaryMax}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, salaryMax: event.target.value }))
                  }
                  placeholder="20000000"
                  className="w-full border-0 border-b border-outline bg-transparent px-0 py-sm font-mono text-mono-md tabular-nums text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
              </label>

              <div className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.headcountLabel}
                </span>
                <div className="flex items-center gap-md border-b border-outline py-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, headcount: Math.max(1, prev.headcount - 1) }))
                    }
                    className="h-7 w-7 rounded bg-surface-recessed font-mono text-mono-md text-on-surface hover:bg-secondary-container"
                  >
                    -
                  </button>
                  <span className="font-mono text-mono-md tabular-nums text-on-surface">
                    {form.headcount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, headcount: prev.headcount + 1 }))}
                    className="h-7 w-7 rounded bg-surface-recessed font-mono text-mono-md text-on-surface hover:bg-secondary-container"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-lg md:grid-cols-3">
              <label className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.educationLabel} ({contentLang.toUpperCase()})
                </span>
                <input
                  type="text"
                  value={contentLang === 'id' ? form.educationId : form.educationEn}
                  onChange={(event) =>
                    setForm((prev) =>
                      contentLang === 'id'
                        ? { ...prev, educationId: event.target.value }
                        : { ...prev, educationEn: event.target.value },
                    )
                  }
                  placeholder={t.positionEditor.educationPlaceholder}
                  className="w-full border-0 border-b border-outline bg-transparent px-0 py-sm font-body text-body-md text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.experienceLabel} ({contentLang.toUpperCase()})
                </span>
                <input
                  type="text"
                  value={contentLang === 'id' ? form.experienceId : form.experienceEn}
                  onChange={(event) =>
                    setForm((prev) =>
                      contentLang === 'id'
                        ? { ...prev, experienceId: event.target.value }
                        : { ...prev, experienceEn: event.target.value },
                    )
                  }
                  placeholder={t.positionEditor.experiencePlaceholder}
                  className="w-full border-0 border-b border-outline bg-transparent px-0 py-sm font-body text-body-md text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                  {t.positionEditor.deadlineLabel}
                </span>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, deadline: event.target.value }))
                  }
                  className="w-full border-0 border-b border-outline bg-transparent px-0 py-sm font-mono text-mono-md tabular-nums text-on-surface focus:border-primary focus:outline-none focus:ring-0"
                />
              </label>
            </div>

            <div className="flex flex-col gap-sm">
              <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
                {t.positionEditor.skillsLabel}
              </span>
              <div className="flex flex-wrap items-center gap-xs">
                {form.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-xs rounded-full bg-secondary-container px-sm py-xs font-mono text-mono-sm text-on-secondary-container"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${skill}`}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          skills: prev.skills.filter((item) => item !== skill),
                        }))
                      }
                      className="text-on-surface-variant hover:text-on-surface"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-sm">
                <input
                  type="text"
                  value={skillDraft}
                  onChange={(event) => setSkillDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder={t.positionEditor.skillPlaceholder}
                  className="w-64 border-0 border-b border-outline bg-transparent px-0 py-xs font-body text-body-sm text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="inline-flex items-center gap-xs rounded-full border border-outline px-sm py-xs font-mono text-mono-sm text-on-surface-variant hover:text-on-surface"
                >
                  <Plus size={12} />
                  <span>{t.positionEditor.addSkill}</span>
                </button>
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-lg">
            <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
              {t.positionEditor.sectionDescription} ({contentLang.toUpperCase()})
            </span>

            <div className="flex flex-col gap-sm">
              <span className="font-label text-label-sm text-on-surface">
                {t.positionEditor.responsibilitiesLabel}
              </span>
              {form.responsibilities.length > 0 && (
                <ul className="flex flex-col gap-xs border-l-2 border-outline pl-md">
                  {form.responsibilities.map((item, idx) => (
                    <li
                      key={`${idx}-${item.en}`}
                      className="flex items-start justify-between gap-sm font-body text-body-sm text-on-surface"
                    >
                      <span>{item[contentLang] || item.en || item.id}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            responsibilities: prev.responsibilities.filter((_, i) => i !== idx),
                          }))
                        }
                        className="shrink-0 text-on-surface-variant hover:text-primary"
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex items-center gap-sm">
                <input
                  type="text"
                  value={respDraft}
                  onChange={(event) => setRespDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addResponsibility();
                    }
                  }}
                  placeholder={t.positionEditor.responsibilityPlaceholder}
                  className="flex-1 border-0 border-b border-outline bg-transparent px-0 py-xs font-body text-body-sm text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
                <button
                  type="button"
                  onClick={addResponsibility}
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  {t.positionEditor.addResponsibility}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-sm">
              <span className="font-label text-label-sm text-on-surface">
                {t.positionEditor.requirementsLabel}
              </span>
              {form.requirements.length > 0 && (
                <ul className="flex flex-col gap-xs border-l-2 border-outline pl-md">
                  {form.requirements.map((item, idx) => (
                    <li
                      key={`${idx}-${item.en}`}
                      className="flex items-start justify-between gap-sm font-body text-body-sm text-on-surface"
                    >
                      <span>{item[contentLang] || item.en || item.id}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            requirements: prev.requirements.filter((_, i) => i !== idx),
                          }))
                        }
                        className="shrink-0 text-on-surface-variant hover:text-primary"
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex items-center gap-sm">
                <input
                  type="text"
                  value={reqDraft}
                  onChange={(event) => setReqDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addRequirement();
                    }
                  }}
                  placeholder={t.positionEditor.requirementPlaceholder}
                  className="flex-1 border-0 border-b border-outline bg-transparent px-0 py-xs font-body text-body-sm text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
                />
                <button
                  type="button"
                  onClick={addRequirement}
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  {t.positionEditor.addRequirement}
                </button>
              </div>
            </div>

            <label className="flex flex-col gap-sm">
              <span className="font-label text-label-sm text-on-surface">
                {t.positionEditor.narrativeLabel}
              </span>
              <textarea
                rows={4}
                value={contentLang === 'id' ? form.descriptionId : form.descriptionEn}
                onChange={(event) =>
                  setForm((prev) =>
                    contentLang === 'id'
                      ? { ...prev, descriptionId: event.target.value }
                      : { ...prev, descriptionEn: event.target.value },
                  )
                }
                placeholder={t.positionEditor.narrativePlaceholder}
                className="w-full resize-none border-0 border-b border-outline bg-transparent px-0 py-sm font-body text-body-md text-on-surface placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-0"
              />
            </label>
          </section>

          <div className="sticky bottom-6 z-20 flex flex-wrap items-center gap-md self-start rounded-lg border border-outline bg-surface-elevated px-md py-sm shadow-md">
            <button
              type="button"
              disabled={savingMode !== null}
              onClick={() => handleSave('draft')}
              className="rounded border border-outline px-md py-xs font-label text-label-sm text-on-surface transition-colors hover:bg-surface-recessed disabled:opacity-50"
            >
              {savingMode === 'draft'
                ? t.positionEditor.saving
                : isEditing
                  ? t.positionEditor.saveChanges
                  : t.positionEditor.saveDraft}
            </button>

            {positionState !== 'live' && (
              <button
                type="button"
                disabled={savingMode !== null}
                onClick={() => handleSave('publish')}
                className="rounded bg-primary px-md py-xs font-label text-label-sm text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-50"
              >
                {savingMode === 'publish'
                  ? t.positionEditor.publishing
                  : t.positionEditor.publishPosition}
              </button>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-md rounded-lg border border-outline bg-surface-recessed p-lg lg:sticky lg:top-[72px] lg:col-span-5 lg:self-start">
          <div className="flex items-center justify-between">
            <span className="font-mono text-eyebrow-mono uppercase text-on-surface-variant">
              {t.positionEditor.livePreviewEyebrow}
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {t.positionEditor.updatesAsYouType}
            </span>
          </div>

          <article className="flex flex-col gap-lg rounded-lg border border-outline bg-surface-elevated p-lg shadow-sm">
            <div className="flex items-center justify-between gap-sm">
              <div className="flex min-w-0 items-center gap-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-surface-dark font-mono text-mono-sm text-on-surface-dark">
                  {companyInitials}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-label text-label-sm text-on-surface">{companyName}</p>
                  <p className="truncate font-mono text-mono-sm text-on-surface-variant">
                    {[form.city, siteLabels[form.site]].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-primary-container px-sm py-0.5 font-mono text-mono-sm text-primary-hover">
                {positionState === 'live'
                  ? t.positionEditor.previewOpen
                  : t.positionEditor.previewDraft}
              </span>
            </div>

            <div>
              <h2 className="mb-sm font-headline text-headline-md text-on-surface">
                {previewTitle}
              </h2>
              <div className="flex flex-wrap items-center gap-sm">
                <span className="rounded-full bg-secondary-container px-sm py-xs font-mono text-mono-sm tabular-nums text-on-secondary-container">
                  {previewSalary}
                </span>
                <span className="rounded-full bg-surface-recessed px-sm py-xs font-mono text-mono-sm text-on-surface">
                  {typeLabels[form.employmentType] ?? form.employmentType}
                </span>
                {previewExp && (
                  <span className="rounded-full bg-surface-recessed px-sm py-xs font-mono text-mono-sm text-on-surface">
                    {previewExp}
                  </span>
                )}
              </div>
            </div>

            <div className="border-t border-outline pt-md">
              <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">
                {previewDesc || t.positions.noDescription}
              </p>
            </div>

            {form.skills.length > 0 && (
              <div className="flex flex-wrap gap-xs border-t border-outline pt-md">
                {form.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded bg-surface-recessed px-sm py-0.5 font-mono text-mono-sm text-on-surface"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-outline pt-md">
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {form.deadline
                  ? fill(t.positionEditor.previewDeadline, { date: form.deadline })
                  : t.positionEditor.previewNoDeadline}
              </span>
              <span className="rounded bg-primary px-md py-xs font-label text-label-sm text-on-primary">
                {t.positionEditor.previewApply}
              </span>
            </div>
          </article>
        </aside>
      </div>
    </div>
  );
}
