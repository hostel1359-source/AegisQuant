import { useCallback, useEffect, useState } from 'react';

export type Scheme = 'light' | 'dark';
const KEY = 'color-scheme';

function readStored(): Scheme {
  try {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/** Dark is the default, as on other trading terminals. The choice is remembered. */
export function useColorScheme() {
  const [scheme, setScheme] = useState<Scheme>(readStored);

  useEffect(() => {
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', scheme);
  }, [scheme]);

  const toggle = useCallback(() => {
    const next: Scheme = scheme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // storage blocked: the theme still applies for this visit
    }
    setScheme(next);
  }, [scheme]);

  return { scheme, toggle };
}
