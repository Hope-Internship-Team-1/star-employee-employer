import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '../services/client';
import { getEmployerMe, logoutEmployer } from '../services/employer';
import {
  EmployerSessionContext,
  type EmployerSession,
  type EmployerSessionState,
} from './sessionContext';

async function fetchEmployerSession(): Promise<EmployerSession | null> {
  try {
    const me = await getEmployerMe();
    return { user: me.user, company: me.company };
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === 401) return null;
    throw caught;
  }
}

export function EmployerSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<EmployerSession | null | undefined>(undefined);
  const [error, setError] = useState<unknown>(null);
  const requestId = useRef(0);

  const refresh = useCallback(async (): Promise<EmployerSession | null> => {
    const id = ++requestId.current;
    try {
      const next = await fetchEmployerSession();
      if (id === requestId.current) {
        setSession(next);
        setError(null);
      }
      return next;
    } catch (caught) {
      if (id === requestId.current) setError(caught);
      throw caught;
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchEmployerSession().then(
      (next) => {
        if (!active) return;
        setSession(next);
        setError(null);
      },
      (caught: unknown) => {
        if (active) setError(caught);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logoutEmployer();
    } catch {
      // Sign out locally even when the session already expired server-side.
    } finally {
      requestId.current += 1;
      setSession(null);
      setError(null);
    }
  }, []);

  const value = useMemo<EmployerSessionState>(
    () => ({ session, error, refresh, signOut }),
    [session, error, refresh, signOut],
  );

  return (
    <EmployerSessionContext.Provider value={value}>{children}</EmployerSessionContext.Provider>
  );
}
