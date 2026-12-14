import { AUTHOR_NAME, AUTHOR_URL, ORIGINAL_AUTHOR, ORIGINAL_REPO_URL } from '../lib/credits';

/** The credit at the bottom of every screen: who developed this copy, and the original it is based on. */
export function SiteFooter() {
  return (
    <footer class="site-footer">
      <p class="site-footer-made">
        من تطوير{' '}
        <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer">
          <b>{AUTHOR_NAME}</b>
        </a>
      </p>
      <p class="site-footer-source">
        الأصل: تطبيق «تراتيل» من إعداد{' '}
        <a href={ORIGINAL_REPO_URL} target="_blank" rel="noopener noreferrer">
          {ORIGINAL_AUTHOR}
        </a>
      </p>
    </footer>
  );
}
