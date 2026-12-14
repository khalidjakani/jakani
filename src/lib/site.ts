/**
 * The site's own address (change it in src/data/site.json, and the Worker's
 * ALLOWED_ORIGINS in push/wrangler.jsonc if push/sync are deployed).
 * Used for canonical links, structured data and the sitemap.
 */
import site from '../data/site.json';

export const SITE_URL: string = site.url.replace(/\/$/, '');
