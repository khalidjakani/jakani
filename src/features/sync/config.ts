/**
 * Sync server configuration.
 *
 * Syncing progress between devices needs a deployed sync server (the Cloudflare
 * Worker in `push/`, with its own D1 database). This copy has none, so
 * `SYNC_ENABLED` is false: progress stays on this device, and settings say so.
 * To turn sync on later, deploy `push/` and set SYNC_ENABLED to true.
 */
export const SYNC_ENABLED = false;

/** Sync routes, on the app's own origin (vercel.json rewrites /api/sync/* to the Worker). */
export const SYNC_API = '/api/sync';
