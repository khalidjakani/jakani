/**
 * This copy of the app: its attribution (footer + About) and the capabilities
 * that depend on a server owned by whoever deploys it.
 */
import { render } from 'preact-render-to-string';
import { describe, expect, it } from 'vitest';
import { PUSH_ENABLED } from '../../src/features/notify/config';
import { SYNC_ENABLED } from '../../src/features/sync/config';
import { SiteFooter } from '../../src/layout/SiteFooter';
import { AUTHOR_NAME, AUTHOR_URL, ORIGINAL_AUTHOR, ORIGINAL_REPO_URL, REPO_URL } from '../../src/lib/credits';
import { SITE_URL } from '../../src/lib/site';

describe('attribution', () => {
  it('names khalid jakani as the developer, and the original Taratil as the source', () => {
    expect(AUTHOR_NAME).toBe('khalid jakani');
    expect(AUTHOR_URL).toBe('https://github.com/khalidjakani');
    expect(REPO_URL).toBe('https://github.com/khalidjakani/jakani');
    expect(ORIGINAL_AUTHOR).toBe('عبد الرحمن سامي');
    expect(ORIGINAL_REPO_URL).toBe('https://github.com/abdelrahman-samy-dev/taratil-quran');
  });

  it('renders the footer credit with both links', () => {
    const html = render(<SiteFooter />);
    expect(html).toContain('من تطوير');
    expect(html).toContain('khalid jakani');
    expect(html).toContain(`href="${AUTHOR_URL}"`);
    expect(html).toContain(ORIGINAL_AUTHOR);
    expect(html).toContain(`href="${ORIGINAL_REPO_URL}"`);
  });
});

describe('own site address', () => {
  it('is this copy\'s address, not the original author\'s', () => {
    expect(SITE_URL).toBe('https://taratil-jakani.vercel.app');
    expect(SITE_URL).not.toContain('taratil-quran');
  });
});

describe('servers owned by the deployer', () => {
  it('background push and sync are off until a server is deployed (no data sent to the original author\'s Worker)', () => {
    expect(PUSH_ENABLED).toBe(false);
    expect(SYNC_ENABLED).toBe(false);
  });
});
