/**
 * The app's colophon: who built it and where. It ends every screen, below the
 * content, and appears again in Settings → about. Change it here once and the
 * whole app follows.
 */

export const DEVELOPER = 'Khalid Jakani';
export const DEVELOPER_CITY = 'وجدة';

/** «من تطوير Khalid Jakani — وجدة», the line that closes every screen. */
export function MadeBy({ class: cls }: { class?: string }) {
  return (
    <p class={`made-by${cls ? ` ${cls}` : ''}`}>
      <span class="made-by-label">من تطوير</span>
      <bdi class="made-by-name">{DEVELOPER}</bdi>
      <span class="made-by-city">{DEVELOPER_CITY}</span>
    </p>
  );
}
