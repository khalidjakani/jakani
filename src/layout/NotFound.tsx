import { useEffect } from 'preact/hooks';
import { usePageTitle } from '../lib/title';
import { Empty } from '../ui/kit';

/** An address the app doesn't know, including a known section with a wrong detail (/tafsir/115). */
export function NotFound() {
  usePageTitle('الصفحة غير موجودة');
  // A known section with a wrong detail (/tafsir/115) is served with status 200, so tell
  // search engines not to index it while it is shown.
  useEffect(() => {
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    document.head.appendChild(robots);
    return () => robots.remove();
  }, []);
  return (
    <div class="nf-wrap">
      <figure class="nf-art" aria-hidden="true">
        <img src="/img/3d/occasion-khatam.webp" alt="" width={1200} height={470} loading="lazy" decoding="async" />
      </figure>
      <Empty icon="info" title="الصفحة غير موجودة" heading>
        <a class="btn" href="/">
          العودة للرئيسية
        </a>
      </Empty>
    </div>
  );
}
