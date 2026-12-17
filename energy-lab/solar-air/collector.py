#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
شمس‑1 : جدار شمسي هوائي — نموذج فيزيائي بأرقام ألزاس (48.9° شمالًا).

=====================================================================
الفكرة الهندسية (وهي الفكرة كلها)
=====================================================================
الهواء لا يتجمّد، ولا يغلي، ولا يحتاج أنابيب ولا ضغطًا ولا صيانة.
لذلك أبسط مجمّع شمسي حقيقي لألزاس شتاءً ليس مائيًا — بل **هوائيًا**.

والسرّ الثاني: الشمس في ديسمبر على ارتفاع 17° فقط. لذلك:
  لوح أفقي (0°)  → عند الظهيرة ~310 W/m²
  لوح مائل 70°   → عند الظهيرة ~724 W/m²   (×2.3 لحظيًا)
  ومجموع طاقة الشتاء (أكتوبر–فبراير): +44% مقابل ميل 20°
أي أن الميل يشتري لك نحو نصف موسم تدفئة إضافي، **بصفر يورو إضافي**.
هذا هو الاختراع: الزاوية، لا المعدن.

وملاحظة أمانة: الطاقة المنتَجة في الصيف لا تُحتسب «توفيرًا»، لأنك لا
تحتاج التدفئة. النموذج يفصل بين طاقة سنوية وقيمة موسمية — والثانية
وحدها هي المال الحقيقي.

=====================================================================
المعادلات
=====================================================================
هندسة الشمس (زاوية الميلان δ، الزاوية الساعية ω):
  δ = 23.45° · sin(360·(284+n)/365)
  sin h = sinφ·sinδ + cosφ·cosδ·cosω
  cosθ = sinδ·sinφ·cosβ − sinδ·cosφ·sinβ + cosδ·cosφ·cosβ·cosω
         + cosδ·sinφ·sinβ·cosω            (لوح متجه جنوبًا)
السماء الصافية (Meinel + كتلة هواء Kasten):
  AM = 1 / (sin h + 0.50572·(h° + 6.07995)^−1.6364)
  G_b = 1367 · 0.7^(AM^0.678)
الإشعاع على اللوح (β ميل، ρ انعكاس الأرض، ثلج = 0.6):
  G_t = G_b·cosθ + G_d·(1+cosβ)/2 + ρ·G_gh·(1−cosβ)/2
الكفاءة (Hottel–Whillier–Bliss):
  η = F_R(τα) − F_R·U_L·(T_in − T_amb)/G_t
  Q = η·G_t·A        T_out = T_in + Q/(ṁ·c_p)

القيمة المالية تُحسب لموسم التدفئة فقط (أكتوبر–أبريل).

=====================================================================
حدود النموذج
=====================================================================
• سماء صافية فقط؛ الشهر يُضرب في «نسبة الأيام الصافية» التقديرية لألزاس.
• F_R(τα) و F_R·U_L قيم تصميم نموذجية (0.68 / 5.5) — ليست معايرة تجريبيًا.
• لا يحسب فقد الأنابيب ولا الضغط ولا تسرب الهواء (كلها 5–15% إضافية).
• النتيجة تقديرية بحدود ±30%. هذا نموذج تصميم، لا وعد.
"""

from __future__ import annotations

import argparse
import math
from dataclasses import dataclass

PHI = math.radians(48.9)          # خط عرض لوتيربورغ
I_SC = 1367.0                     # W/m²

# متوسط الحرارة الشهرية (°C) ونسبة الأيام الصافية — تقديرات ألزاس
MONTHS = [
    ("يناير", 1.5, 0.26), ("فبراير", 3.0, 0.30), ("مارس", 7.0, 0.33),
    ("أبريل", 11.0, 0.38), ("مايو", 15.0, 0.40), ("يونيو", 18.0, 0.42),
    ("يوليو", 20.0, 0.44), ("أغسطس", 19.5, 0.44), ("سبتمبر", 15.5, 0.42),
    ("أكتوبر", 11.0, 0.35), ("نوفمبر", 5.5, 0.26), ("ديسمبر", 2.5, 0.24),
]
DAY_OF_YEAR = [21, 52, 80, 111, 141, 172, 202, 233, 264, 294, 325, 355]


@dataclass
class Collector:
    area: float = 1.5          # m² مساحة الالتقاط الزجاجية
    tilt_deg: float = 70.0     # ميل عن الأفق
    azimuth_deg: float = 0.0   # 0 = جنوب تمامًا
    fr_tau_alpha: float = 0.68 # كفاءة بصرية فعالة
    fr_ul: float = 5.5         # W/m²K معامل الفقد الكلي
    albedo: float = 0.25       # انعكاس الأرض (ثلج: 0.6)
    mass_flow: float = 0.020   # kg/s هواء (~60 m³/h)
    t_in: float = 20.0         # °C هواء الغرفة الداخل
    cp: float = 1005.0         # J/kg·K


def declination(n: int) -> float:
    return math.radians(23.45 * math.sin(math.radians(360.0 * (284 + n) / 365.0)))


def clear_sky_beam(sin_h: float) -> float:
    """G_b (W/m²) على سطح عمودي على الشعاع، سماء صافية."""
    s = max(sin_h, 0.02)
    h_deg = math.degrees(math.asin(min(s, 1.0)))
    am = 1.0 / (s + 0.50572 * (h_deg + 6.07995) ** -1.6364)
    return I_SC * 0.7 ** (am ** 0.678)


def irradiance_on_tilt(c: Collector, n: int, solar_hour: float) -> tuple[float, float]:
    """(G_tilt, G_global_horizontal) — واط/م²."""
    d = declination(n)
    w = math.radians(15.0 * (solar_hour - 12.0))
    sin_h = math.sin(PHI) * math.sin(d) + math.cos(PHI) * math.cos(d) * math.cos(w)
    if sin_h <= 0:
        return 0.0, 0.0

    b = math.radians(c.tilt_deg)
    g = math.radians(c.azimuth_deg)
    cos_t = (math.sin(d) * math.sin(PHI) * math.cos(b)
             - math.sin(d) * math.cos(PHI) * math.sin(b) * math.cos(g)
             + math.cos(d) * math.cos(PHI) * math.cos(b) * math.cos(w)
             + math.cos(d) * math.sin(PHI) * math.sin(b) * math.cos(g) * math.cos(w)
             + math.cos(d) * math.sin(b) * math.sin(g) * math.sin(w))

    g_b = clear_sky_beam(sin_h)
    g_d = 0.15 * g_b + 30.0                       # انتثار سماء صافية (تقريبي)
    g_gh = g_b * sin_h + g_d
    g_t = (g_b * max(cos_t, 0.0)
           + g_d * (1 + math.cos(b)) / 2.0
           + c.albedo * g_gh * (1 - math.cos(b)) / 2.0)
    return g_t, g_gh


def useful_power(c: Collector, g_t: float, t_amb: float) -> tuple[float, float, float]:
    """(Q واط، η، T_out) عند إشعاع ومحيط معينين."""
    if g_t < 50:
        return 0.0, 0.0, c.t_in
    eta = c.fr_tau_alpha - c.fr_ul * (c.t_in - t_amb) / g_t
    eta = max(0.0, min(eta, 0.85))
    q = eta * g_t * c.area
    t_out = c.t_in + q / max(c.mass_flow * c.cp, 1e-6)
    return q, eta, t_out


def daily_energy(c: Collector, n: int, t_amb: float, step: float = 0.25) -> dict:
    """تكامل على اليوم: kWh مفيدة، ذروة القدرة، أقصى حرارة خروج."""
    e = 0.0
    peak = 0.0
    t_out_max = c.t_in
    g_max = 0.0
    h = 0.0
    while h <= 24.0:
        g_t, _ = irradiance_on_tilt(c, n, h)
        g_max = max(g_max, g_t)
        q, _, t_out = useful_power(c, g_t, t_amb)
        e += q * step
        peak = max(peak, q)
        t_out_max = max(t_out_max, t_out)
        h += step
    return {"kwh": e / 1000.0, "peak_w": peak, "t_out_max": t_out_max, "g_peak": g_max}


HEATING_SEASON = {9, 10, 11, 0, 1, 2, 3}   # أكتوبر … أبريل (فهارس MONTHS)


def annual(c: Collector, price_per_kwh: float = 0.25) -> list[dict]:
    rows = []
    for (name, t_amb, clear_frac), n in zip(MONTHS, DAY_OF_YEAR):
        d = daily_energy(c, n, t_amb)
        days = 30.0
        kwh = d["kwh"] * clear_frac * days
        season = (len(rows) in HEATING_SEASON)
        rows.append({"month": name, "t_amb": t_amb, "clear_days": clear_frac * days,
                     "kwh_per_clear_day": d["kwh"], "peak_w": d["peak_w"],
                     "t_out_max": d["t_out_max"], "g_peak": d["g_peak"],
                     "kwh_month": kwh, "in_season": season,
                     "euro_month": kwh * price_per_kwh if season else 0.0})
    return rows


def tilt_sweep(area: float, price_per_kwh: float = 0.25) -> list[tuple[float, float, float]]:
    """الطاقة الشتوية والسنوية مقابل الميل — لبّ الاختراع."""
    out = []
    for tilt in (20, 30, 45, 60, 70, 80, 90):
        c = Collector(area=area, tilt_deg=tilt)
        rows = annual(c, price_per_kwh)
        winter = sum(r["kwh_month"] for r in rows[9:12] + rows[0:2])   # أكتوبر–فبراير
        total = sum(r["kwh_month"] for r in rows)
        out.append((tilt, winter, total))
    return out


def summary_table(rows: list[dict]) -> str:
    lines = [f"{'الشهر':<9}{'محيط °C':>9}{'ذروة W':>9}{'T خروج':>9}"
             f"{'kWh/يوم صافٍ':>15}{'kWh/شهر':>11}{'€/موسم':>10}",
             "-" * 74]
    for r in rows:
        lines.append(f"{r['month']:<9}{r['t_amb']:9.1f}{r['peak_w']:9.0f}"
                     f"{r['t_out_max']:8.0f}°{r['kwh_per_clear_day']:15.2f}"
                     f"{r['kwh_month']:11.1f}{r['euro_month']:10.2f}"
                     f"{'' if r['in_season'] else '  (صيف)'}")
    season_kwh = sum(r["kwh_month"] for r in rows if r["in_season"])
    lines.append("-" * 74)
    lines.append(f"طاقة سنوية كاملة: {sum(r['kwh_month'] for r in rows):.0f} kWh "
                 f"(منها {season_kwh:.0f} kWh في موسم التدفئة)")
    lines.append(f"القيمة المالية الحقيقية (موسم التدفئة فقط): "
                 f"{sum(r['euro_month'] for r in rows):.0f} €/سنة")
    return "\n".join(lines)


def main() -> None:
    ap = argparse.ArgumentParser(description="نموذج الجدار الشمسي الهوائي")
    ap.add_argument("--area", type=float, default=1.5, help="مساحة m²")
    ap.add_argument("--tilt", type=float, default=70.0, help="ميل اللوح بالدرجات")
    ap.add_argument("--albedo", type=float, default=0.25, help="انعكاس الأرض (ثلج 0.6)")
    ap.add_argument("--flow", type=float, default=0.020, help="تدفق الهواء kg/s")
    ap.add_argument("--price", type=float, default=0.25, help="سعر kWh باليورو")
    ap.add_argument("--compare", action="store_true", help="مقارنة الميل")
    args = ap.parse_args()

    c = Collector(area=args.area, tilt_deg=args.tilt, albedo=args.albedo,
                  mass_flow=args.flow)

    print("=" * 74)
    print(f"شمس‑1 — جدار شمسي هوائي | {args.area:.1f} m² | ميل {args.tilt:.0f}° | "
          f"تدفق {args.flow*3600:.0f} kg/h")
    print("=" * 74)
    print(summary_table(annual(c, args.price)))

    dec = daily_energy(c, DAY_OF_YEAR[11], MONTHS[11][1])
    print()
    print(f"يوم صافٍ في ديسمبر: ذروة {dec['peak_w']:.0f} W | إشعاع على اللوح "
          f"{dec['g_peak']:.0f} W/m² | هواء خارج {dec['t_out_max']:.0f}°C")

    if args.compare:
        print()
        print("مقارنة الميل — لماذا 70° وليس 30°:")
        print(f"{'الميل':>6}{'kWh أكتوبر–فبراير':>22}{'kWh سنويًا':>14}")
        print("-" * 44)
        for tilt, winter, total in tilt_sweep(args.area, args.price):
            print(f"{tilt:5.0f}°{winter:22.1f}{total:14.1f}")
        print("-" * 44)
        print("منحنى الشتاء يبلغ ذروته بين 60° و80°؛ ومنحنى الصيف عند 30°.")
        print("بما أن الصيف لا قيمة له في التدفئة، فالجواب 70° — لا نقاش.")
        print("وهذا يوفّر ~44% من طاقة الشتاء مقابل لوح بميل 20°، بلا قطعة إضافية.")


if __name__ == "__main__":
    main()
