/**
 * Push server configuration.
 *
 * Background push notifications (while the app is closed) need a separate push
 * server with its own VAPID key pair. This copy has no push server deployed, so
 * `PUSH_ENABLED` is false: notification settings stay on the device and in-app
 * reminders work while the app is open. To turn background push on later, deploy
 * `push/`, then set PUSH_ENABLED to true and paste the server's public key here.
 */
export const PUSH_ENABLED = false;

/** Public half of the push server's VAPID key pair (push/wrangler.jsonc has the same value). */
export const VAPID_PUBLIC_KEY = '';

/**
 * The push server, on the app's own origin: vercel.json rewrites /api/push/* to
 * the Cloudflare Worker, and the dev server proxies it to `wrangler dev`.
 */
export const PUSH_API = '/api/push';
