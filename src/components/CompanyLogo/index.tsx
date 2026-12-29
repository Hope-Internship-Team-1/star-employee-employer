import { useState } from 'react';
import type { CompanySummary } from '../../services/employer';

const SIZE_CLASSES = {
  sm: 'h-10 w-10 text-title-md',
  lg: 'h-16 w-16 text-headline-md',
} as const;

export default function CompanyLogo({
  company,
  size = 'sm',
}: {
  company: Pick<CompanySummary, 'initials' | 'logoUrl'>;
  size?: keyof typeof SIZE_CLASSES;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const sizeClass = SIZE_CLASSES[size];

  if (company.logoUrl && failedUrl !== company.logoUrl) {
    return (
      <img
        src={company.logoUrl}
        alt=""
        loading="lazy"
        onError={() => setFailedUrl(company.logoUrl ?? null)}
        className={`${sizeClass} shrink-0 rounded-lg bg-surface-elevated object-contain`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-surface-dark font-mono font-medium text-on-surface-dark ${sizeClass}`}
    >
      {company.initials}
    </span>
  );
}
