import React, { useState, useEffect } from 'react';
import { MapPin, Loader2, ExternalLink, ChevronLeft, LocateFixed, Navigation, RefreshCw } from 'lucide-react';
import { MosqueIcon } from './icons.jsx';

function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const toRad = (d) => (d * Math.PI) / 180;
function bearingTo(lat1, lon1, lat2, lon2) {
  const y = Math.sin(toRad(lon2 - lon1));
  const x = Math.cos(toRad(lat1)) * Math.tan(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lon2 - lon1));
  return (Math.atan2(y, x) * 180) / Math.PI;
}

export function MosquesPage({ go }) {
  const [pos, setPos] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [mosques, setMosques] = useState(null);
  const [radius, setRadius] = useState(5);

  const fetchMosques = async (ll, r) => {
    setMosques(null);
    setErr('');
    setBusy(true);
    const q = `[out:json][timeout:25];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${r * 1000},${ll.lat},${ll.lon});way["amenity"="place_of_worship"]["religion"="muslim"](around:${r * 1000},${ll.lat},${ll.lon}););out center 50;`;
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
            name: el.tags?.name || el.tags?.['name:ar'] || el.tags?.['name:en'] || 'مسجد',
            lat: mLat,
            lon: mLon,
            street: el.tags?.['addr:street'] || '',
            d: distanceKm(ll.lat, ll.lon, mLat, mLon),
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.d - b.d)
        .slice(0, 25);
      setMosques(list);
    } catch {
      setErr('تعذّر جلب المساجد — تحقق من الاتصال بالإنترنت وحاول مجددًا');
    } finally {
      setBusy(false);
    }
  };

  const locate = () => {
    if (!navigator.geolocation) {
      setErr('المتصفح لا يدعم تحديد الموقع');
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const ll = { lat: p.coords.latitude, lon: p.coords.longitude };
        setPos(ll);
        fetchMosques(ll, radius);
      },
      () => {
        setBusy(false);
        setErr('تعذّر تحديد الموقع — تأكد من السماح للمتصفح بالوصول إلى موقعك');
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1><MosqueIcon size={26} /> الْمَسَاجِدُ الْقَرِيبَة</h1>
        <p>أَقْرَبُ الْمَسَاجِدِ إِلَيْك مِنْ مَوْقِعِك الْحَالِي مَعَ الْمَسَافَة وَالْخَرِيطَة</p>
      </div>

      <div className="mosque-controls">
        <button className="primary-btn wide" onClick={locate} disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : <LocateFixed size={16} />}
          تَحْدِيدُ مَوْقِعِي وَالْبَحْث
        </button>
        <div className="tasbih-target">
          <MapPin size={15} />
          {[[2, '2 كم'], [5, '5 كم'], [10, '10 كم'], [25, '25 كم']].map(([r, l]) => (
            <button
              key={r}
              className={'chip small ' + (radius === r ? 'active' : '')}
              onClick={() => {
                setRadius(r);
                if (pos) fetchMosques(pos, r);
              }}
            >
              {l}
            </button>
          ))}
          {pos && (
            <button className="tool-btn" onClick={() => fetchMosques(pos, radius)}>
              <RefreshCw size={13} /> تَحْدِيث
            </button>
          )}
        </div>
      </div>

      {err && <p className="audio-toast">{err}</p>}

      {!pos && !busy && !err && (
        <div className="empty-box">
          <MosqueIcon size={44} />
          <p>اضغط «تحديد موقعي» للعثور على أقرب المساجد إليك</p>
        </div>
      )}

      {busy && !mosques && (
        <div className="empty-box">
          <Loader2 size={32} className="spin" />
          <p>جارٍ البحث عن المساجد القريبة...</p>
        </div>
      )}

      {mosques && mosques.length === 0 && pos && (
        <div className="empty-box">
          <p>لا توجد مساجد مسجّلة ضمن {radius} كم — جرّب توسيع النطاق</p>
        </div>
      )}

      <div className="mosque-list">
        {mosques &&
          mosques.map((m, i) => {
            const dir = Math.round((bearingTo(pos.lat, pos.lon, m.lat, m.lon) + 360) % 360);
            return (
              <div className="mosque-row" key={i}>
                <span className="mosque-ic"><MosqueIcon size={22} /></span>
                <div className="mosque-info">
                  <strong>{m.name}</strong>
                  <small>
                    {m.d < 1 ? `${Math.round(m.d * 1000)} متر` : `${m.d.toFixed(1)} كم`} · اتجاه {dir}°
                    {m.street ? ` · ${m.street}` : ''}
                  </small>
                </div>
                <a
                  className="tool-btn"
                  href={`https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lon}#map=17/${m.lat}/${m.lon}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={14} /> الْخَرِيطَة
                </a>
                <a
                  className="tool-btn"
                  href={`https://www.openstreetmap.org/directions?to=${m.lat},${m.lon}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Navigation size={14} /> مَسَار
                </a>
              </div>
            );
          })}
      </div>

      <button className="back-btn" onClick={() => go('home')}>
        <ChevronLeft size={16} /> الْقَائِمَة الرَّئِيسِيَّة
      </button>
    </div>
  );
}
