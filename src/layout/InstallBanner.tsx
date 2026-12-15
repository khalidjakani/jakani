/**
 * The top «ثبّت تراتيل» banner. Chromium: a button that opens the install
 * dialog; iOS: the two steps (there is no programmatic prompt there).
 * Hidden once the app is installed, or for two weeks after «لاحقاً».
 */
import { canPrompt, dismissInstallBanner, dismissedAt, installed, isIOS, isStandalone, promptInstall, SNOOZE_MS } from '../lib/install';
import { Icon } from '../ui/Icon';

export function InstallBanner() {
  const appInstalled = installed.value;
  const at = dismissedAt.value;
  const snoozed = at > 0 && Date.now() - at < SNOOZE_MS;
  const ios = isIOS() && !isStandalone();
  if (appInstalled || snoozed) return null;
  if (!ios && !canPrompt.value) return null;

  return (
    <div class="install-banner" role="status">
      <span class="install-icon" aria-hidden="true">
        <Icon name="download" size={20} />
      </span>
      <span class="install-text">
        {ios ? (
          <>
            ثبّت <b>تراتيل</b> على شاشتك الرئيسية كأي تطبيق: اضغط زر <b>المشاركة</b> بالأسفل ثم اختر{' '}
            <b>«أضف إلى الشاشة الرئيسية»</b>.
          </>
        ) : (
          <>
            ثبّت <b>تراتيل</b> على هاتفك كتطبيق — تظهر أيقونته في شاشتك الرئيسية ويعمل بدون إنترنت.
          </>
        )}
      </span>
      {!ios && (
        <button class="install-btn" onClick={() => void promptInstall()}>
          تثبيت
        </button>
      )}
      <button class="install-close" onClick={dismissInstallBanner} aria-label="لاحقاً، لا تظهر الآن">
        <Icon name="x" size={18} />
      </button>
    </div>
  );
}
