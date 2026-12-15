/**
 * The top «ثبّت إسلام وجدة» banner: hidden by default, shown once the browser
 * offers an install prompt, snoozed after «لاحقاً», replaced by the manual
 * iOS steps on iPhones, and gone for good once installed.
 */
import { render } from 'preact-render-to-string';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const UA_DESKTOP = navigator.userAgent;

async function freshApp() {
  vi.resetModules();
  const install = await import('../../src/lib/install');
  const { InstallBanner } = await import('../../src/layout/InstallBanner');
  return { install, InstallBanner };
}

function setUserAgent(ua: string) {
  Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true });
}

describe('InstallBanner', () => {
  beforeEach(() => {
    localStorage.clear();
    setUserAgent(UA_DESKTOP);
  });

  it('shows nothing until the browser offers an install prompt', async () => {
    const { InstallBanner } = await freshApp();
    expect(render(<InstallBanner />)).toBe('');
  });

  it('shows the install button once beforeinstallprompt fires', async () => {
    const { InstallBanner } = await freshApp();
    window.dispatchEvent(new Event('beforeinstallprompt'));
    const html = render(<InstallBanner />);
    expect(html).toContain('تثبيت');
    expect(html).toContain('إسلام وجدة');
  });

  it('hides after «لاحقاً» and stays hidden', async () => {
    const { install, InstallBanner } = await freshApp();
    window.dispatchEvent(new Event('beforeinstallprompt'));
    expect(render(<InstallBanner />)).toContain('تثبيت');
    install.dismissInstallBanner();
    expect(render(<InstallBanner />)).toBe('');
    expect(localStorage.getItem('taratil:install-dismissed')).toBeTruthy();
  });

  it('keeps hidden on the next session when snoozed', async () => {
    localStorage.setItem('taratil:install-dismissed', String(Date.now()));
    const { InstallBanner } = await freshApp();
    window.dispatchEvent(new Event('beforeinstallprompt'));
    expect(render(<InstallBanner />)).toBe('');
  });

  it('goes away for good once the app is installed', async () => {
    const { install, InstallBanner } = await freshApp();
    window.dispatchEvent(new Event('beforeinstallprompt'));
    window.dispatchEvent(new Event('appinstalled'));
    expect(install.installed.value).toBe(true);
    expect(render(<InstallBanner />)).toBe('');
    expect(localStorage.getItem('taratil:installed')).toBe('1');
  });

  it('shows the manual Share-menu steps on iPhone instead of a button', async () => {
    setUserAgent(UA_IPHONE);
    const { InstallBanner } = await freshApp();
    const html = render(<InstallBanner />);
    expect(html).toContain('أضف إلى الشاشة الرئيسية');
    expect(html).not.toContain('>تثبيت<');
  });

  it('promptInstall resolves null when no prompt was stashed', async () => {
    const { install } = await freshApp();
    await expect(install.promptInstall()).resolves.toBeNull();
  });
});
