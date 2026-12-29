import { apiFetch } from './client';
import type { LocalizedText } from './employer';

export interface CompanyProfile {
  id: string;
  name: string;
  initials: string;
  logoUrl?: string | null;
  city: string;
  provinceId?: string;
  industry?: string;
  scale?: string;
  since?: string;
  about?: LocalizedText;
  latitude?: number;
  longitude?: number;
  openRoles?: number;
}

export function getCompanyProfile(id: string): Promise<CompanyProfile> {
  return apiFetch<CompanyProfile>(`/companies/${encodeURIComponent(id)}`);
}
