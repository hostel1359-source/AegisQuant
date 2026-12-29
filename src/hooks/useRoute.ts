import { useSyncExternalStore } from 'react';

export const PAGES = ['coins', 'trade', 'signals', 'portfolio', 'agent'] as const;
export type Page = (typeof PAGES)[number];

export interface Route {
  page: Page;
  /** coin symbol, only on the trade page */
  symbol: string | null;
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

/** Pages live in the URL hash, so back, forward, reload and bookmarks all work without a router library. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const [, page, arg] = hash.split('/');
  if (!PAGES.includes(page as Page)) return { page: 'coins', symbol: null };
  let symbol: string | null = null;
  try {
    symbol = page === 'trade' && arg ? decodeURIComponent(arg) : null;
  } catch {
    // a hand-typed, malformed address: fall back to the default coin
  }
  return { page: page as Page, symbol };
}
