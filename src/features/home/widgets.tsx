import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { arNum } from '../../lib/arabic';
import { Icon } from '../../ui/Icon';
import { Progress } from '../../ui/kit';
import { t } from '../../lib/i18n';
import { azkarMeta, azkarSummary, suggestedCategory } from '../azkar/azkar-state';

export function AzkarWidget() {
  const cat = suggestedCategory();
  const meta = azkarMeta(cat);
  const metaTitle = cat === 'morning' ? t('azkar.morning') : t('azkar.evening');
  const s = azkarSummary(cat);
  if (!meta) return null;
  return (
    <a href={`/azkar/${cat}`} class="home-card card azkar-widget">
      <span class={`home-card-icon ${s.complete ? 'tone-lapis' : 'tone-saffron'}`}>
        <Icon name={s.complete ? 'check' : cat === 'morning' ? 'sun' : 'moon'} size={20} />
      </span>
      <span class="home-card-text">
        <span class="home-card-label">{s.complete ? t('azkar.done') : t('azkar.due')}</span>
        <span class="home-card-title">{metaTitle}</span>
        <span class="azkar-widget-progress">
          <Progress value={s.done} max={s.total} label={metaTitle} />
          <span class="home-card-sub">
            {t('azkar.progress', { done: arNum(s.done), total: arNum(s.total) })}
          </span>
        </span>
      </span>
      <Icon name="chevronLeft" size={20} />
    </a>
  );
}

/** Loaded after the page is up; placed below the fold so it never shifts content. */
export function HadithWidget() {
  const h = useSignal<null | { text: string; number: number; bookName: string; href: string }>(null);
  useEffect(() => {
    let alive = true;
    import('../hadith/daily')
      .then((m) => m.hadithOfTheDay())
      .then((d) => alive && (h.value = d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (!h.value) return null;
  return (
    <a href={h.value.href} class="home-hadith card">
      <span class="home-hadith-head">
        <Icon name="library" size={18} /> {t('hadith.today')}
        <span class="tag">
          {t('hadith.tag', { book: h.value.bookName, n: arNum(h.value.number) })}
        </span>
      </span>
      <span class="home-hadith-text">{h.value.text}</span>
      <span class="home-hadith-more">
        {t('hadith.more')} <Icon name="chevronLeft" size={16} />
      </span>
    </a>
  );
}
