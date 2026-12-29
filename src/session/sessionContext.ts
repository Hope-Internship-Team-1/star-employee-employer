import { createContext, useContext } from 'react';
import type { CompanySummary, EmployerUser } from '../services/employer';

export interface EmployerSession {
  user: EmployerUser;
  company: CompanySummary;
}

export interface EmployerSessionState {
  session: EmployerSession | null | undefined;
  error: unknown;
  refresh: () => Promise<EmployerSession | null>;
  signOut: () => Promise<void>;
}

export const EmployerSessionContext = createContext<EmployerSessionState | null>(null);

export function useEmployerSession(): EmployerSessionState {
  const value = useContext(EmployerSessionContext);
  if (!value) throw new Error('useEmployerSession must be used inside EmployerSessionProvider');
  return value;
}
