/**
 * The path the app is mounted at: '/' on Vercel, '/jakani/taratil/' on GitHub
 * Pages (vite.config.ts sets `base` for that build). Screens still use
 * root-relative routes ('/mushaf'), and `href()` adds this prefix when needed.
 */
export const BASE = import.meta.env.BASE_URL;

/** An in-app href that also works when the app is served under a sub-path. */
export function href(to: string): string {
  return BASE === '/' ? to : BASE.replace(/\/$/, '') + to;
}
