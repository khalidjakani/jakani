#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
رابط رنيني مغناطيسي — نموذج تصميم (مكتبة بايثون القياسية فقط، بلا اعتماديات).

=====================================================================
ما هذا الملف؟
=====================================================================
حاسبة تصميم + محرّك تكذيب لوصلة طاقة لاسلكية بالحثّ الرنيني
(resonant inductive coupling) — الفكرة التي كانت صحيحة في مشروع تسلا،
والتي نستخدمها اليوم في شواحن الهواتف وفي تقنيات WiTricity.

المخرجات: L، C اللازمة للرنين، معامل الاقتران k، مقاومة الملف عند التردد،
والكفاءة (ملف إلى ملف) و(منبع إلى حمل) عند مسافة معطاة.

=====================================================================
المعادلات المستخدمة (كل واحدة قابلة للتحقق بمصدر)
=====================================================================
1) الحث المتبادل بين حلقتين محوريتين (Maxwell):
   k² = 4·a1·a2 / ((a1+a2)² + d²)
   M  = μ0·√(a1·a2)/k · [(2 − k²)·K(k) − 2·E(k)]
   حيث K,E تكاملان بيضاويان كاملان (يُحسبان بطريقة AGM).
2) الحث الذاتي لملف مقطعي = مجموع الحث المتبادل بين لفّاته كلها،
   مع استبدال الحد القطري بحثّ سلك أسطواني:
   L_self(turn) = μ0·a·[ln(8a/r_w) − 2]
   (هذا أدق من صيغة Wheeler لأنه يلتقط تأثير التباعد الحقيقي بين اللفّات.)
3) مقاومة الملف: R_dc + عمق القشرة δ = √(2ρ/(ωμ0))، مع معامل تقارب
   proximity (افتراضي 1.5) لأن اللفّات المتلاصقة تزيد الفقد.
4) الكفاءة (نظرية الدوائر، عند الرنين، حمل على التوالي):
   Z_ref = (ωM)²/(R2 + R_L)
   η_coil→coil = (ωM)²·R_L / [ (R2+R_L)·( R1·(R2+R_L) + (ωM)² ) ]
   η_source→load = Z_ref/(R_s + R1 + Z_ref) · R_L/(R2 + R_L)

=====================================================================
حدود النموذج (اقرأها قبل أن تصدّق أي رقم)
=====================================================================
* لا يحسب الفقد الإشعاعي (مهم فقط عندما يصبح قطر الملف مقاربًا لـ λ/2π).
* لا يحسب فقد المكثفات والمادة العازلة (أضِف ESR يدويًا في R_loss).
* proximity معامل تقديري، والقياس الفعلي قد يختلف ±30%.
* لا يحسب السعة الطفيلية الذاتية للملف (تحدّ التردد الأقصى عمليًا).
هذا النموذج أداة تصميم، وليس دليلًا على أي ادعاء.

Tarek-style CLI:
    python3 resonant_link.py                 # تصميم مرجعي + جدول مسافات
    python3 resonant_link.py --kurstest      # تحقق مقابل Kurs 2007 (MIT)
    python3 resonant_link.py --sweep 0.05 2 12
    python3 resonant_link.py --json
"""

from __future__ import annotations

import argparse
import json
import math
from dataclasses import dataclass, asdict

MU0 = 4e-7 * math.pi          # H/m
RHO_CU = 1.68e-8              # Ω·m عند 20 °C


# ----------------------------------------------------------------------
# رياضيات: تكاملات بيضاوية كاملة بطريقة الوسط الحسابي-الهندسي (AGM)
# ----------------------------------------------------------------------
def _agm(a: float, b: float) -> float:
    for _ in range(60):
        a, b = 0.5 * (a + b), math.sqrt(a * b)
        if abs(a - b) < 1e-15 * max(1.0, a):
            break
    return a


def ellip_KE(k: float) -> tuple[float, float]:
    """K(k) و E(k) للطور k ∈ [0,1)."""
    if not (0.0 <= k < 1.0):
        raise ValueError("k must satisfy 0 <= k < 1")
    kp = math.sqrt(max(0.0, 1.0 - k * k))
    K = math.pi / (2.0 * _agm(1.0, kp))

    # E = K·(1 − Σ 2^{n−1}·c_n²) ، مع c_0 = k
    a, b, c = 1.0, kp, k
    s = 0.5 * c * c          # الحد n=0: 2^{-1}·c0²
    n = 0
    while c > 1e-16 and n < 60:
        an, bn = 0.5 * (a + b), math.sqrt(a * b)
        cn = 0.5 * (a - b)
        n += 1
        s += (2 ** (n - 1)) * cn * cn
        a, b, c = an, bn, cn
    E = K * (1.0 - s)
    return K, E


def mutual_loops(a1: float, a2: float, d: float) -> float:
    """الحث المتبادل (H) بين حلقتين شعاعيتين a1,a2 على محور واحد بمسافة d."""
    d = max(abs(d), 1e-9)
    k2 = 4.0 * a1 * a2 / ((a1 + a2) ** 2 + d * d)
    k = math.sqrt(min(k2, 1.0 - 1e-12))
    K, E = ellip_KE(k)
    return MU0 * math.sqrt(a1 * a2) / k * ((2.0 - k2) * K - 2.0 * E)


def self_loop(a: float, r_w: float) -> float:
    """الحث الذاتي (H) لحلقة سلك نصف قطرها r_w."""
    return MU0 * a * (math.log(8.0 * a / r_w) - 2.0)


# ----------------------------------------------------------------------
# الملف
# ----------------------------------------------------------------------
@dataclass
class Coil:
    """ملف مسطّح (pancake) أو قصير: N لفّة، نصف قطر متوسط a، خطوة محورية pitch."""
    a: float = 0.10        # m   نصف القطر المتوسط
    N: int = 6             # عدد اللفّات
    r_w: float = 0.5e-3    # m   نصف قطر السلك
    pitch: float = 1.2e-3  # m   التباعد المحوري بين اللفّات
    proximity: float = 1.5 # معامل الفقد الإضافي (تقديري)

    # ---- الحث الذاتي: مجموع المساهمات المتبادلة بين كل اللفّات ----
    def inductance(self) -> float:
        L = 0.0
        for i in range(self.N):
            for j in range(self.N):
                dz = (i - j) * self.pitch
                L += self_loop(self.a, self.r_w) if i == j else mutual_loops(self.a, self.a, dz)
        return L

    def wire_length(self) -> float:
        return self.N * 2.0 * math.pi * self.a

    def resistance(self, f: float) -> float:
        """مقاومة الملف (Ω) عند التردد f، بما فيها تأثير عمق القشرة والتقارب."""
        R_dc = RHO_CU * self.wire_length() / (math.pi * self.r_w ** 2)
        delta = math.sqrt(2.0 * RHO_CU / (2.0 * math.pi * f * MU0))
        if delta < self.r_w:
            R_ac = R_dc * (self.r_w / (2.0 * delta))
        else:
            R_ac = R_dc * (1.0 + (self.r_w / delta) ** 4 / 48.0)
        return R_ac * self.proximity

    def describe(self) -> dict:
        return {
            "a_cm": self.a * 100,
            "turns": self.N,
            "wire_diameter_mm": 2 * self.r_w * 1000,
            "pitch_mm": self.pitch * 1000,
            "L_uH": self.inductance() * 1e6,
            "wire_length_m": self.wire_length(),
        }


# ----------------------------------------------------------------------
# الوصلة
# ----------------------------------------------------------------------
@dataclass
class Link:
    tx: Coil
    rx: Coil
    f: float = 1.0e6        # Hz تردد الرنين
    R_load: float = 20.0    # Ω  حمل على التوالي
    R_source: float = 0.0   # Ω  مقاومة المنبع (0 = منبع مثالي)
    R_extra: float = 0.0    # Ω  ESR مكثفات + فقد إضافي في كل جانب

    @property
    def omega(self) -> float:
        return 2.0 * math.pi * self.f

    def mutual(self, d: float) -> float:
        M = 0.0
        for i in range(self.tx.N):
            for j in range(self.rx.N):
                dz = d + (i - j) * self.tx.pitch
                M += mutual_loops(self.tx.a, self.rx.a, dz)
        return M

    def coupling(self, d: float) -> float:
        M = self.mutual(d)
        return M / math.sqrt(self.tx.inductance() * self.rx.inductance())

    def required_capacitance(self) -> float:
        """السعة (F) اللازمة لحمل كل ملف على رنين f (السعة على التوالي)."""
        return 1.0 / (self.omega ** 2 * self.tx.inductance())

    def efficiency(self, d: float) -> dict:
        w = self.omega
        M = self.mutual(d)
        L1, L2 = self.tx.inductance(), self.rx.inductance()
        R1 = self.tx.resistance(self.f) + self.R_extra
        R2 = self.rx.resistance(self.f) + self.R_extra
        Rl = self.R_load
        kM = w * M
        Z_ref = kM ** 2 / (R2 + Rl)

        eta_coil = (kM ** 2 * Rl) / ((R2 + Rl) * (R1 * (R2 + Rl) + kM ** 2))
        eta_total = Z_ref / (self.R_source + R1 + Z_ref) * Rl / (R2 + Rl)

        return {
            "distance_m": d,
            "M_nH": M * 1e9,
            "k": M / math.sqrt(L1 * L2),
            "eta_coil": eta_coil,
            "eta_total": eta_total,
            "R1_ohm": R1,
            "R2_ohm": R2,
            "reflected_ohm": Z_ref,
        }

    def optimal_load(self, d: float) -> tuple[float, float]:
        """يبحث عن R_L الذي يعظّم η_coil (تحسين رقمي بسيط)."""
        best_R, best_eta = self.R_load, -1.0
        R = 0.1
        while R < 2000:
            self.R_load = R
            e = self.efficiency(d)["eta_coil"]
            if e > best_eta:
                best_eta, best_R = e, R
            R *= 1.02
        self.R_load = best_R
        return best_R, best_eta


# ----------------------------------------------------------------------
# عرض النتائج
# ----------------------------------------------------------------------
def fmt_pct(x: float) -> str:
    return f"{100 * x:6.1f}%"


def report(link: Link, distances: list[float]) -> str:
    tx = link.tx.describe()
    L = link.tx.inductance()
    C = link.required_capacitance()
    out = []
    out.append("=" * 78)
    out.append("رابط رنيني مغناطيسي — تصميم مرجعي")
    out.append("=" * 78)
    out.append(f"الملف: نصف قطر {tx['a_cm']:.1f} cm | {tx['turns']} لفّة | "
               f"سلك {tx['wire_diameter_mm']:.1f} mm | خطوة {tx['pitch_mm']:.1f} mm")
    out.append(f"طول السلك لكل ملف: {tx['wire_length_m']:.2f} m")
    out.append(f"L = {L*1e6:.2f} µH   →   C المطلوبة للرنين على {link.f/1e6:.2f} MHz: "
               f"{C*1e12:.0f} pF")
    out.append(f"مقاومة الملف على {link.f/1e6:.2f} MHz: {link.tx.resistance(link.f):.3f} Ω "
               f"(نسبة AC/DC = {link.tx.resistance(link.f) / (RHO_CU*tx['wire_length_m']/(math.pi*link.tx.r_w**2)):.1f})")
    if C * 1e12 < 10:
        out.append("⚠️  السعة المطلوبة أقل من 10 pF: السعة الطفيلية للملف ستهيمن — أنزل التردد.")
    out.append("")
    out.append(f"{'d (cm)':>8} {'M (nH)':>10} {'k':>10} {'η ملف→ملف':>12} {'η منبع→حمل':>13}")
    out.append("-" * 78)
    for d in distances:
        r = link.efficiency(d)
        out.append(f"{d*100:8.1f} {r['M_nH']:10.2f} {r['k']:10.2e} "
                   f"{fmt_pct(r['eta_coil']):>12} {fmt_pct(r['eta_total']):>13}")
    out.append("-" * 78)
    return "\n".join(out)


def loglog_slope(link: Link, d0: float = 1.0, d1: float = 4.0) -> float:
    """ميل η مقابل d في نظام لوغاريتمي — يُظهر قانون التباعد (≈ −6 في النطاق الضعيف)."""
    e0 = link.efficiency(d0)["eta_coil"]
    e1 = link.efficiency(d1)["eta_coil"]
    return math.log(e1 / e0) / math.log(d1 / d0)


# ----------------------------------------------------------------------
# تحقق: مقارنة بنتائج Kurs et al., Science 317, 83 (2007)
# ----------------------------------------------------------------------
def kurs_check() -> str:
    """تجربة MIT: ملفان 60 cm، 5.25 لفّة، سلك نحاسي 6 mm²، 9.9 MHz، 2 m، ~40%."""
    c = Coil(a=0.30, N=5, r_w=1.4e-3, pitch=5e-3, proximity=1.0)
    link = Link(tx=c, rx=c, f=9.9e6, R_load=10.0, R_source=0.0, R_extra=0.2)
    r = link.efficiency(2.0)
    rl_used = link.R_load
    best_R, best_eta = link.optimal_load(2.0)
    lines = [
        "=" * 78,
        "تحقق مقابل Kurs et al. (2007): 60 cm coils, 5.25 turns, 9.9 MHz, 2 m",
        "القيمة المنشورة: كفاءة ~40% عند 2 m (كفاءة المصدر إلى الحمل ~15% في جهازهم)",
        "-" * 78,
        f"نموذجنا: L = {c.inductance()*1e6:.1f} µH | C = {link.required_capacitance()*1e12:.0f} pF",
        f"         k(2 m) = {r['k']:.3e} | R_coil = {r['R1_ohm']:.3f} Ω",
        f"         η_coil→coil = {r['eta_coil']*100:.1f}%  عند R_L = {rl_used:.1f} Ω",
        f"         η_coil→coil (حمل مُحسَّن R_L={best_R:.1f} Ω) = {best_eta*100:.1f}%",
        f"         ملاحظة: C المطلوبة صغيرة جدًا — هنا تلعب السعة الطفيلية للملف الدور الأساسي.",
        "الحكم: النموذج يجب أن يقع في رتبة 20–60% ليكون معايَرًا بشكل معقول.",
        "=" * 78,
    ]
    link.R_load = 10.0
    return "\n".join(lines)


# ----------------------------------------------------------------------
def default_link() -> Link:
    """تصميم قابل للبناء في البيت: ملفان 20 cm، 6 لفّات، 1 MHz، حمل 20 Ω."""
    c = Coil(a=0.10, N=6, r_w=0.5e-3, pitch=1.5e-3)
    return Link(tx=c, rx=c, f=1.0e6, R_load=20.0, R_source=1.0, R_extra=0.05)


def main() -> None:
    ap = argparse.ArgumentParser(description="نموذج رابط رنيني مغناطيسي")
    ap.add_argument("--kurstest", action="store_true", help="تحقق مقابل تجربة MIT 2007")
    ap.add_argument("--sweep", nargs=3, type=float, metavar=("D_MIN_M", "D_MAX_M", "N"),
                    help="مسح مسافات مخصص")
    ap.add_argument("--json", action="store_true", help="إخراج JSON للتصميم المرجعي")
    ap.add_argument("--freq", type=float, default=1.0e6, help="تردد الرنين Hz")
    ap.add_argument("--load", type=float, default=20.0, help="الحمل Ω")
    args = ap.parse_args()

    if args.kurstest:
        print(kurs_check())
        return

    link = default_link()
    link.f = args.freq
    link.R_load = args.load

    if args.sweep:
        d0, d1, n = args.sweep
        dists = [d0 * (d1 / d0) ** (i / max(1, int(n) - 1)) for i in range(int(n))]
    else:
        dists = [0.05, 0.10, 0.20, 0.30, 0.50, 0.75, 1.00, 1.50, 2.00]

    print(report(link, dists))
    print()
    print(f"ميل التباعد بين 1 و4 m (log η / log d): {loglog_slope(link):.2f}")
    print("  ≈ −6 يعني أن الكفاءة تنهار كـ 1/d⁶ في نطاق الاقتران الضعيف:")
    print("  هذا هو الحدّ الرياضي الذي يجعل 'طاقة لاسلكية لمسافات بعيدة' مستحيلة عمليًا")
    print("  بهذه التقنية — وليس نقصًا في البراعة الهندسية.")

    if args.json:
        payload = {
            "coil": link.tx.describe(),
            "frequency_hz": link.f,
            "capacitance_F": link.required_capacitance(),
            "load_ohm": link.R_load,
            "source_ohm": link.R_source,
            "sweep": [link.efficiency(d) for d in dists],
            "separation_slope": loglog_slope(link),
        }
        print(json.dumps(payload, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
