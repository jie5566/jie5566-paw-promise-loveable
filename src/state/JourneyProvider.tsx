import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Profile } from '../content/lifeSketch';

/**
 * Everything the user chooses lives here, in memory and in this tab's sessionStorage only.
 * Nothing is sent anywhere. "Start over" clears it all (GDPR: minimal data, easy deletion).
 */

export type PromiseChoice = 'ready' | 'prepare' | 'notNow';

export interface JourneyState {
  dogId: string | null;
  profile: Profile;
  /** Memory Echo answers, keyed by question id. */
  echo: Record<string, string>;
  promise: PromiseChoice | null;
}

const empty: JourneyState = { dogId: null, profile: {}, echo: {}, promise: null };
const KEY = 'paw-promise-journey-v1';

function load(): JourneyState {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? { ...empty, ...(JSON.parse(raw) as JourneyState) } : empty;
  } catch {
    return empty;
  }
}

interface JourneyApi extends JourneyState {
  setDog: (id: string | null) => void;
  answer: (key: keyof Profile, value: string) => void;
  answerEcho: (id: string, value: string) => void;
  resetEcho: () => void;
  setPromise: (p: PromiseChoice) => void;
  clearAll: () => void;
}

const Ctx = createContext<JourneyApi | null>(null);

export function JourneyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<JourneyState>(load);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable: keep in memory only */
    }
  }, [state]);

  const setDog = useCallback((dogId: string | null) => setState((s) => ({ ...s, dogId, echo: {}, promise: null })), []);
  const answer = useCallback(
    (key: keyof Profile, value: string) => setState((s) => ({ ...s, profile: { ...s.profile, [key]: value } })),
    [],
  );
  const answerEcho = useCallback(
    (id: string, value: string) => setState((s) => ({ ...s, echo: { ...s.echo, [id]: value } })),
    [],
  );
  const resetEcho = useCallback(() => setState((s) => ({ ...s, echo: {}, promise: null })), []);
  const setPromise = useCallback((promise: PromiseChoice) => setState((s) => ({ ...s, promise })), []);
  const clearAll = useCallback(() => {
    setState(empty);
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const api = useMemo(
    () => ({ ...state, setDog, answer, answerEcho, resetEcho, setPromise, clearAll }),
    [state, setDog, answer, answerEcho, resetEcho, setPromise, clearAll],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useJourney() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useJourney must be used inside <JourneyProvider>');
  return ctx;
}
