import React, { useState, useEffect, useRef } from 'react';
import { Compass, MapPin, Loader2, Navigation, ChevronLeft, LocateFixed, ExternalLink } from 'lucide-react';

const KAABA = { lat: 21.4225, lon: 39.8262 };

function qiblaBearing(lat, lon) {
  const φ1 = (lat * Math.PI) / 180;
  const φ2 = (KAABA.lat * Math.PI) / 180;
  const Δλ = ((KAABA.lon - lon) * Math.PI) / 180;
  const y = Math.sin(Δλ);
  const x = Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(Δλ);
  return (Math.atan2(y, x) * 180) / Math.PI;
}

function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function QiblaPage({ go }) {
  const [pos, setPos] = useState(null);
  const [geoErr, setGeoErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [heading, setHeading] = useState(null);
  const [mosques, setMosques] = useState(null);
  const [mosqueErr, setMosqueErr] = useState('');
  const watchRef = useRef(null);

  const bearing = pos ? qiblaBearing(pos.lat, pos.lon) : null;

  const locate = () => {
    if (!navigator.geolocation) {
      setGeoErr('المتصفح لا يدعم تحديد الموقع');
      return;
    }
    setBusy(true);
    setGeoErr('');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const ll = { lat: p.coords.latitude, lon: p.coords.longitude };
        setPos(ll);
        setBusy(false);
        fetchMosques(ll);
      },
      () => {
        setBusy(false);
        setGeoErr('تعذّر تحديد الموقع — تأكد من السماح بالوصول للموقع');
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  // device compass (optional)
  useEffect(() => {
    const onOrient = (e) => {
      const h = e.webkitCompassHeading ?? (e.alpha != null ? 360 - e.alpha : null);
      if (h != null) setHeading(h);
    };
    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientationabsolute', onOrient, true);
      window.addEventListener('deviceorientation', onOrient, true);
    }
    return () => {
      window.removeEventListener('deviceorientationabsolute', onOrient, true);
      window.removeEventListener('deviceorientation', onOrient, true);
      if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
    };
  }, []);

  const fetchMosques = async (ll) => {
    setMosques(null);
    setMosqueErr('');
    const q = `[out:json][timeout:25];(node["amenity"="place_of_worship"]["religion"="muslim"](around:5000,${ll.lat},${ll.lon});way["amenity"="place_of_worship"]["religion"="muslim"](around:5000,${ll.lat},${ll.lon}););out center 40;`;
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: 'data=' + encodeURIComponent(q),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      if (!res.ok) throw new Error('fail');
      const data = await res.json();
      const list = (data.elements || [])
        .map((el) => {
          const mLat = el.lat ?? el.center?.lat;
          const mLon = el.lon ?? el.center?.lon;
          if (mLat == null) return null;
          return {
            name: el.tags?.name || el.tags?.['name:ar'] || 'مسجد',
            lat: mLat,
            lon: mLon,
            d: distanceKm(ll.lat, ll.lon, mLat, mLon),
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.d - b.d)
        .slice(0, 15);
      setMosques(list);
    } catch {
      setMosqueErr('تعذّر جلب المساجد القريبة — تحقق من الاتصال');
    }
  };

  // compass dial rotation: needle points to qibla relative to device heading
  const needleDeg = bearing != null ? bearing - (heading ?? 0) : 0;

  return (
    <div className="page qibla-page">
      <div className="page-head">
        <h1>اتِّجَاهُ الْقِبْلَة وَالْمَسَاجِد</h1>
        <p>حَدِّدْ مَوْقِعَكَ لِتَعْرِفَ اتِّجَاهَ الْكَعْبَة الْمُشَرَّفَة وَأَقْرَبَ الْمَسَاجِد إِلَيْك</p>
      </div>

      <button className="primary-btn wide" onClick={locate} disabled={busy}>
        {busy ? <Loader2 size={16} className="spin" /> : <LocateFixed size={16} />}
        تَحْدِيدُ مَوْقِعِي
      </button>
      {geoErr && <p className="audio-toast">{geoErr}</p>}

      {pos && bearing != null && (
        <div className="qibla-card">
          <div className="compass-wrap">
            <div
              className="compass-dial"
              style={{ transform: heading != null ? `rotate(${-heading}deg)` : undefined }}
            >
              <span className="c-n">ش</span>
              <span className="c-e">ق</span>
              <span className="c-s">ج</span>
              <span className="c-w">غ</span>
            </div>
            <div className="compass-needle" style={{ transform: `rotate(${needleDeg}deg)` }}>
              <Navigation size={34} />
            </div>
            <div className="kaaba-dot">🕋</div>
          </div>
          <div className="qibla-info">
            <p>
              <Compass size={15} /> زاوية القبلة من الشمال:{' '}
              <strong>{Math.round((bearing + 360) % 360)}°</strong>
            </p>
            <p>
              <MapPin size={15} /> موقعك: {pos.lat.toFixed(4)}, {pos.lon.toFixed(4)}
            </p>
            {heading == null && (
              <small className="qibla-hint">
                على الهاتف: حرّك الجهاز على شكل 8 لمعايرة البوصلة، أو استخدم الزاوية أعلاه مع بوصلة تقليدية
              </small>
            )}
          </div>
        </div>
      )}

      {pos && (
        <div className="mosque-list">
          <h2>أَقْرَبُ الْمَسَاجِد</h2>
          {!mosques && !mosqueErr && (
            <div className="empty-box">
              <Loader2 size={30} className="spin" />
              <p>جارٍ البحث عن المساجد القريبة...</p>
            </div>
          )}
          {mosqueErr && <p className="audio-toast">{mosqueErr}</p>}
          {mosques && mosques.length === 0 && <p>لم يتم العثور على مساجد مسجّلة ضمن 5 كم</p>}
          {mosques &&
            mosques.map((m, i) => (
              <div className="mosque-row" key={i}>
                <div>
                  <strong>{m.name}</strong>
                  <small>{m.d < 1 ? `${Math.round(m.d * 1000)} متر` : `${m.d.toFixed(1)} كم`}</small>
                </div>
                <a
                  className="tool-btn"
                  href={`https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lon}#map=17/${m.lat}/${m.lon}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={14} /> الخريطة
                </a>
              </div>
            ))}
        </div>
      )}

      <div className="warsh-actions">
        <button className="primary-btn" onClick={() => go('mosques')}>
          <MapPin size={16} /> الْمَسَاجِدُ الْقَرِيبَة (تفصيل)
        </button>
        <button className="back-btn" onClick={() => go('home')}>
          <ChevronLeft size={16} /> الْقَائِمَة الرَّئِيسِيَّة
        </button>
      </div>
    </div>
  );
}
