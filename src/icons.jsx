/**
 * أيقونات مخصّصة أصلية (SVG) — أسلوب متوافق مع lucide
 * (stroke-width 1.7، حجم قابل للتغيير عبر prop)
 */
import React from 'react';

const base = (size) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
});

/** 📿 سبحة — خيط بِخَرَز وحلقة */
export const TasbihIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="4.2" r="1.6" />
    <path d="M12 5.8c0 2-2.2 2.6-2.2 4.4" />
    <circle cx="9.4" cy="11.6" r="1.35" />
    <circle cx="9.4" cy="15" r="1.35" />
    <circle cx="11.2" cy="18.1" r="1.35" />
    <circle cx="14.4" cy="19.2" r="1.35" />
    <circle cx="17.1" cy="17.4" r="1.35" />
    <circle cx="17.8" cy="14" r="1.35" />
    <circle cx="16.2" cy="10.8" r="1.35" />
    <path d="M14 8.4c0-1.4 1-2 2-2.4" />
  </svg>
);

/** 🕌 مسجد — قبة ومئذنة */
export const MosqueIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M3 21h18" />
    <path d="M5 21v-7a7 7 0 0 1 14 0v7" />
    <path d="M12 3.5c1.8 1.3 3 2.9 3 4.5a3 3 0 0 1-6 0c0-1.6 1.2-3.2 3-4.5z" />
    <path d="M3 21v-9l-1.2-2.6" />
    <path d="M21 21v-9l1.2-2.6" />
    <path d="M10 21v-3.4a2 2 0 0 1 4 0V21" />
  </svg>
);

/** 🕋 الكعبة — مكعب مشرّف */
export const KaabaIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M4 8.5 12 5l8 3.5v9L12 21l-8-3.5z" />
    <path d="M4 8.5 12 12l8-3.5" />
    <path d="M12 12v9" />
    <path d="M6.2 11.8v3.2" />
    <path d="M4 7.2 20 10.4" strokeWidth="1.2" />
    <path d="M4.6 13.6 12 16.5l7.4-2.9" strokeWidth="1.1" />
  </svg>
);

/** 📖 مصحف مفتوح مع علامة */
export const MushafIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2z" />
    <path d="M12 6.5V20" />
    <path d="M17 4.8v4l1.5-1 1.5 1v-4" strokeWidth="1.3" />
    <path d="M6.5 8.5h3" strokeWidth="1.2" />
    <path d="M6.5 11.5h3" strokeWidth="1.2" />
    <path d="M14.5 8.5h3" strokeWidth="1.2" />
    <path d="M14.5 11.5h3" strokeWidth="1.2" />
  </svg>
);

/** 💰 صدقة — يد مع عملات */
export const ZakatIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <circle cx="15.5" cy="8.5" r="4.5" />
    <path d="M15.5 6.8v3.4" />
    <path d="M13.9 8.5h3.2" />
    <path d="M2 20c1.5-3 4-5 6.5-5h2.2c1 0 1.5.4 1.5 1.2v1.3c0 .8-.5 1.2-1.5 1.2H8" />
    <path d="M8 17.5 11 20.5H2" />
    <path d="M11 20.5h6.5a1.5 1.5 0 0 0 1.5-1.5v-2" />
  </svg>
);

/** 📊 إحصائيات — أعمدة مع اتجاه */
export const StatsIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M4 20V10" />
    <path d="M10 20V4" />
    <path d="M16 20v-7" />
    <path d="M21 20H3" />
    <path d="M14.5 6.5 19 3l1.5 3.5" strokeWidth="1.3" />
    <path d="M19 3l-2 2.5" strokeWidth="1.3" />
  </svg>
);

/** 🕌 قبلة — بوصلة مع كعبة */
export const QiblaIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 3.5V6" />
    <path d="M12 18v2.5" />
    <path d="M3.5 12H6" />
    <path d="M18 12h2.5" />
    <path d="M12 15.5 15 9l-6 2z" fill="currentColor" strokeWidth="1" />
    <circle cx="12" cy="12" r="1" fill="currentColor" strokeWidth="0.8" />
  </svg>
);

/** 📅 تقويم هجري — هلال */
export const HijriIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 9.5h17" />
    <path d="M8 3v4" />
    <path d="M16 3v4" />
    <path d="M14.8 12.2a3 3 0 1 1-2.6 4.4 2.5 2.5 0 0 0 2.6-4.4z" />
  </svg>
);

/** واتساب — فقاعة محادثة مع سماعة */
export const WhatsAppIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.7-1.2A9 9 0 1 0 12 3z" />
    <path d="M8.8 8.4c.3-.6.6-.6.9-.6h.7c.2 0 .5 0 .7.5l.8 1.9c.1.2 0 .5-.1.6l-.5.6c-.1.2-.2.4 0 .7.3.5.8 1.2 1.6 1.8.7.6 1.3.8 1.6.9.2.1.5 0 .6-.1l.7-.8c.2-.2.4-.2.6-.1l1.7.8c.3.1.4.3.4.5 0 .4-.2 1.2-.5 1.5-.4.4-1 .7-1.7.7-1 0-2.6-.5-4.4-2-1.4-1.2-2.4-2.7-2.7-3.5-.3-.7-.4-1.4-.1-2z" />
  </svg>
);
