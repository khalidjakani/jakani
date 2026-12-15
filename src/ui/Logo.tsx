/**
 * The mosque's emblem: a golden mihrab holding the minaret and dome of
 * «مسجد وجدة» on deep green. It is a raster artwork (public/img/brand/emblem.webp),
 * so every size renders the same. Keep public/icons/*.png derived from the same master.
 */
export function Mark({ size = 32, class: cls }: { size?: number; star?: string; class?: string }) {
  return (
    <img
      class={`mark-img${cls ? ` ${cls}` : ''}`}
      src="/img/brand/emblem.webp"
      width={size}
      height={size}
      alt=""
      decoding="async"
    />
  );
}

/** The emblem + the mosque's wordmark: «مسجد وجدة». */
export function Brand({ size = 40, href = '/', class: cls }: { size?: number; href?: string; class?: string }) {
  return (
    <a href={href} class={`brand${cls ? ` ${cls}` : ''}`} aria-label="مسجد وجدة — الرئيسية">
      <Mark size={size} />
      <span class="brand-text">
        <span class="brand-name">مسجد وجدة</span>
      </span>
    </a>
  );
}
