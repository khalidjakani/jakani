/**
 * Installing the app to the home screen.
 *
 * Chromium browsers fire `beforeinstallprompt` when they consider the app
 * installable; the event is stashed here so any screen can show a «تثبيت»
 * button. On iOS there is no such event (the user adds it from the Share
 * menu), so the banner shows the steps instead of a button there.
 */
import { signal } from '@preact/signals';

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
}

const DISMISS_KEY = 'taratil:install-dismissed';
const INSTALLED_KEY = 'taratil:installed';
/** «لاحقاً» hides the banner for two weeks. */
export const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

export function isIOS(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalone(): boolean {
  return (
    (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function readDismissed(): number {
  try {
    const t = Number(localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(t) ? t : 0;
  } catch {
    return 0;
  }
}

function readInstalled(): boolean {
  try {
    return localStorage.getItem(INSTALLED_KEY) === '1';
  } catch {
    return false;
  }
}

function markInstalled(): void {
  try {
    localStorage.setItem(INSTALLED_KEY, '1');
  } catch {
    /* private mode */
  }
}

type Win = Window & { __taratilInstallPrompt?: BeforeInstallPromptEvent };

/** True while a stashed `beforeinstallprompt` can be shown. */
export const canPrompt = signal(false);
/** True once the app runs — or was installed — as a home-screen app. */
export const installed = signal(false);
/** When the user last pressed «لاحقاً» (ms epoch); 0 when never. */
export const dismissedAt = signal(0);

if (typeof window !== 'undefined') {
  installed.value = isStandalone() || readInstalled();
  dismissedAt.value = readDismissed();
  window.addEventListener('beforeinstallprompt', (e) => {
    // Chrome requires this to hold the event for a later, user-gesture prompt.
    e.preventDefault();
    (window as Win).__taratilInstallPrompt = e as BeforeInstallPromptEvent;
    canPrompt.value = true;
  });
  window.addEventListener('appinstalled', () => {
    installed.value = true;
    canPrompt.value = false;
    (window as Win).__taratilInstallPrompt = undefined;
    markInstalled();
  });
}

/** Hide the banner after «لاحقاً». */
export function dismissInstallBanner(): void {
  dismissedAt.value = Date.now();
  try {
    localStorage.setItem(DISMISS_KEY, String(dismissedAt.value));
  } catch {
    /* private mode */
  }
}

/** True when the banner is allowed to show (not installed, not snoozed). */
export function bannerHidden(): boolean {
  if (installed.value) return true;
  const at = dismissedAt.value;
  return at > 0 && Date.now() - at < SNOOZE_MS;
}

/**
 * Show the browser's install dialog. Resolves to what the user chose, or null
 * when there is nothing to prompt (iOS, or the prompt was already used).
 */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | null> {
  const w = window as Win;
  const p = w.__taratilInstallPrompt;
  if (!p) return null;
  await p.prompt();
  const choice = await p.userChoice;
  w.__taratilInstallPrompt = undefined;
  canPrompt.value = false;
  if (choice.outcome === 'accepted') {
    installed.value = true;
    markInstalled();
  }
  return choice.outcome;
}
