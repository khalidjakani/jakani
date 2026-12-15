/**
 * First-visit location guess: settles on the visitor's country and city from
 * their IP (key-less, CORS-enabled ipwho.is), then looks up the Arabic place
 * name with the same reverse-geocoder the «موقعي» button uses. No permission
 * prompt; never overrides a location the user already chose.
 */
import { fetchJSON } from '../../lib/net';
import { applyAutoLocale } from '../../lib/i18n';
import { toast } from '../../ui/toast';
import type { PrayerLocation } from './geo';
import { savedLocation, setLocation } from './prayer-state';

const round4 = (n: number) => Math.round(n * 1e4) / 1e4;

interface IpWhoIs {
  success?: boolean;
  country?: string;
  country_code?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  timezone?: { id?: string };
}

interface ReverseResult {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
  countryCode?: string;
}

const VALID_TZ = (tz: string) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

/** Best-effort Arabic place name for a coordinate; English name if that fails. */
async function arabicName(lat: number, lon: number): Promise<{ name?: string; country?: string; countryCode?: string }> {
  try {
    const r = await fetchJSON<ReverseResult>(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ar`,
      { timeout: 5000, retries: 0 },
    );
    const name = r.locality || r.city || r.principalSubdivision || r.countryName;
    return { name, country: r.countryName, countryCode: r.countryCode?.toUpperCase() };
  } catch {
    return {};
  }
}

/** Set the prayer location from the visitor's IP; silent unless it works. */
export async function autoDetectLocation(): Promise<void> {
  // Never override a choice the user already made (or approved earlier).
  if (savedLocation.value) return;
  let ip: IpWhoIs;
  try {
    const res = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return;
    ip = (await res.json()) as IpWhoIs;
  } catch {
    return; // offline or rate-limited: the default (الدار البيضاء) stands
  }
  if (ip.success === false) return;
  applyAutoLocale(ip.country_code);
  const lat = Number(ip.latitude);
  const lon = Number(ip.longitude);
  const tz = ip.timezone?.id ?? '';
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !VALID_TZ(tz)) return;

  const r4 = { lat: round4(lat), lon: round4(lon) };
  const ar = await arabicName(r4.lat, r4.lon);
  const loc: PrayerLocation = {
    name: ar.name || (ip.city ?? '').trim() || (ip.country ?? '').trim() || 'موقعي',
    country: ar.country || ip.country,
    countryCode: (ar.countryCode || ip.country_code || '').toUpperCase() || undefined,
    ...r4,
    tz,
    source: 'auto',
  };
  setLocation(loc);
  toast(`تم ضبط المواقيت حسب موقعك: ${loc.name}`);
}
