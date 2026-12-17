#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
مِسبار‑2 : حاسبة عدم اليقين — «هل يستطيع جهازك أن يرى ما تدّعيه؟»

=====================================================================
لماذا هذا الملف أهم من كل النماذج؟
=====================================================================
لأن معظم ادعاءات «الطاقة المجانية» لا تُقتل على يد الفيزياء،
بل على يد شريط الخطأ (error bars). من يملك مقياسًا رخيصًا بلا معايرة
لا يستطيع التمييز بين «كفاءة 24%» و«56%»، ولا بين اختراق وخطأ منهجي.

الأسئلة الثلاثة التي تجيبها هذه الحاسبة قبل أن تبني أي شيء:
  1. ما دقة جهازي *عند هذه القراءة تحديدًا* (لا في الكتيّب)؟
  2. أي فرق بين تصميمين يستطيع جهازي أن يراه فعلًا؟
  3. إن جاءت كفاءة 120%، فما أصغر خطأ منهجي يفسّرها؟

=====================================================================
المرجع الرياضي
=====================================================================
η = P_out / P_in ،  P_out = V²/R ،  P_in (DC) = V·I (عبر شنت)

σ_η/η = √[ (2σ_V/V)² + (σ_R/R)² + (σ_Vin/Vin)² + (σ_I/I)² ]

ثلاث نقاط دقة في هذا التنفيذ:
• **التدريج التلقائي (autorange):** كل مقياس حقيقي يختار المجال؛ لذلك
  الخطأ المطلق يتبع القراءة، والقراءة الصغيرة تُقاس على مجال صغير.
• **أرضية الدقة:** كل مقياس له حدّ أدنى للقراءة (offset digits)، ولذلك
  تصبح الكفاءات الصغيرة جدًا غير قابلة للقياس — وهذا بالضبط ما يقتل
  ادعاءات «كفاءة عند مسافة بعيدة».
• **الخطأ المنهجي ≠ العشوائي:** التكرار يقلّل الأول بـ √N، ولا يقلّل
  الثاني أبدًا. انحراف ثابت عبر كل نقاط القياس = معايرة، لا فيزياء.

كل الأرقام عند معامل تغطية k = 2 (ثقة ≈ 95%).
"""

from __future__ import annotations

import argparse
import math
import random
import sys
from dataclasses import dataclass
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "model"))
import resonant_link as rl  # noqa: E402


# ----------------------------------------------------------------------
# نموذج الجهاز
# ----------------------------------------------------------------------
SCALES = (0.2, 2.0, 20.0, 200.0, 1000.0)


@dataclass
class DMM:
    """مقياس متعدد. الدقة بصيغة المصنّعين: ±(a% من القراءة + b وحدة أخيرة)."""
    name: str
    pct: float              # % من القراءة
    counts: int             # 4000 counts مثلاً
    digits_extra: int = 2   # b: وحدات أخيرة
    rms_type: str = "true"  # "true" | "average"

    def range_for(self, reading: float) -> float:
        for s in SCALES:
            if abs(reading) <= 0.9 * s:
                return s
        return SCALES[-1]

    def lsb(self, reading: float) -> float:
        return self.range_for(reading) / self.counts

    def sigma(self, reading: float, reading_range: float | None = None) -> float:
        """انحراف معياري (k=1) لقراءة واحدة، مع التدريج التلقائي."""
        fs = reading_range if reading_range else self.range_for(reading)
        lsb = fs / self.counts
        spec = (self.pct / 100.0) * abs(reading) + self.digits_extra * lsb
        floor = 0.5 * lsb                      # أرضية مطلقة لا تُهزم بالتكرار
        return 0.5 * math.hypot(spec, floor)   # k=2 → k=1

    def crest_error(self, crest_factor: float) -> float:
        """خطأ منهجي نسبي إذا كان average-responding على موجة غير جيبية."""
        if self.rms_type == "true" or crest_factor <= 1.4142:
            return 0.0
        return 0.10 * (crest_factor - 1.4142)


PRESETS = {
    "cheap": DMM("مقياس رخيص 830B (2000)", pct=1.0, counts=2000, rms_type="average"),
    "bench": DMM("مقياس مختبري متوسط (4000)", pct=0.5, counts=4000),
    "good":  DMM("مقياس 4.5 رقم معاير", pct=0.05, counts=20000),
    "lab":   DMM("جهاز مخبري 6.5 رقم", pct=0.005, counts=1200000),
}


@dataclass
class Setup:
    """سلسلة القياس: منبع DC، شنت، وحمل."""
    v_supply: float = 12.0
    i_draw: float = 0.35
    shunt: float = 1.0
    shunt_tol: float = 0.01
    r_load: float = 20.0
    r_load_tol: float = 0.01
    crest: float = 1.4142
    leads_ohm: float = 0.05    # مقاومة الأسلاك + نقاط التلامس (خطأ منهجي شائع)
    noise_floor_v: float = 2e-3  # ضجيج مطلق: EMI، انحراف حراري، دقة رأس المسبار

    @property
    def p_in(self) -> float:
        return self.v_supply * self.i_draw


def eta_uncertainty(meter: DMM, st: Setup, eta: float) -> dict:
    """عدم اليقين المركّب على η عند نقطة تشغيل معيّنة."""
    # --- الداخلة: V_supply · (V_shunt / R_shunt) ---
    r_eff = st.shunt + st.leads_ohm
    v_shunt = st.i_draw * r_eff
    sV = meter.sigma(st.v_supply) / st.v_supply
    sI = meter.sigma(v_shunt) / v_shunt
    sI = math.hypot(sI, st.shunt_tol / math.sqrt(3))
    sPin = math.hypot(sV, sI)

    # --- الخارجة: V_load² / R_load ---
    v_load = math.sqrt(max(eta, 1e-12) * st.p_in * st.r_load)
    sVl = math.hypot(meter.sigma(v_load), st.noise_floor_v) / v_load
    sR = math.hypot(st.r_load_tol / math.sqrt(3), st.leads_ohm / (st.r_load * math.sqrt(3)))
    sPout = math.hypot(2 * sVl, sR)

    s_eta = math.hypot(sPout, sPin)
    return {
        "eta": eta,
        "v_load": v_load,
        "v_range": meter.range_for(v_load),
        "rel_sigma_Pin": sPin,
        "rel_sigma_Pout": sPout,
        "rel_sigma_eta_k2": 2 * s_eta,
    }


def resolvable(eta_a: float, eta_b: float, rel_sigma: float, repeats: int = 1) -> bool:
    """هل الفرق أكبر من ضجيج القياس؟ التكرار يقلّل العشوائي فقط."""
    noise = rel_sigma / math.sqrt(max(1, repeats)) * 0.5 * (abs(eta_a) + abs(eta_b))
    return abs(eta_a - eta_b) > noise


def detection_floor(meter: DMM, st: Setup, max_rel_err: float = 0.30) -> float:
    """أصغر كفاءة يمكن قياسها بخطأ نسبي أقل من max_rel_err (k=2)."""
    lo, hi = 1e-7, 1.0
    for _ in range(80):
        mid = math.sqrt(lo * hi)
        if eta_uncertainty(meter, st, mid)["rel_sigma_eta_k2"] <= max_rel_err:
            hi = mid
        else:
            lo = mid
    return hi


# ----------------------------------------------------------------------
# كاشف خداع الذات
# ----------------------------------------------------------------------
def explain_claim(claimed_eta: float, rel_sigma: float, crest_bias: float) -> str:
    if claimed_eta <= 1.0:
        return "الادعاء لا يتجاوز 100% — لا حاجة لتفسير خارق."
    out = [f"ادعاء η = {claimed_eta*100:.0f}% ⇒ قدرة خارجة أكبر من الداخلة بمعامل ×{claimed_eta:.2f}.",
           f"أي أن قياسك للداخلة أقل من الحقيقة بمعامل {1/claimed_eta:.2f} (أو الخارجة أعلى بنفسه).",
           "أسباب مرتّبة باحتمالية الحدوث:"]
    causes = []
    if crest_bias > 0:
        causes.append(f"جهاز average-responding ⇒ خطأ منهجي ≈ {crest_bias*100:.0f}% في V.")
    causes += [
        "الشنت ليس في مسار التيار الكلي، أو الحمل مربوط مباشرة بالمنبع.",
        "V_peak مستخدمة بدل V_rms (خطأ ×2 في القدرة).",
        "مقاومة الأسلاك ونقاط التلامس مضافة للحمل ذهنيًا ولم تُقس.",
        f"شريط خطأ قياسك نفسه (k=2) = ±{rel_sigma*100:.1f}% — كل ما دونه بلا معنى.",
        "لا يوجد سبب خامس. الطبيعة لم تُرصد يومًا تخالف حفظ الطاقة.",
    ]
    out += [f"  {i+1}. {c}" for i, c in enumerate(causes)]
    return "\n".join(out)


# ----------------------------------------------------------------------
# محاكاة تجربة كاملة: توقع ← قياس ← تشخيص
# ----------------------------------------------------------------------
def simulate(link: rl.Link, distances: list[float], meter: DMM, st: Setup,
             seed: int = 7, bias: float = 0.0, repeats: int = 1) -> str:
    rng = random.Random(seed)
    rows = ["محاكاة تجربة — " + meter.name, "-" * 88,
            f"{'d (cm)':>7} {'η متوقعة':>10} {'η مقاسة':>10} {'±(k=2)':>8} "
            f"{'Vحمل':>8} {'قابل للقياس؟':>14}",
            "-" * 88]
    ratios: list[float] = []
    for d in distances:
        true_eta = link.efficiency(d)["eta_total"]
        u = eta_uncertainty(meter, st, max(true_eta, 1e-9))
        s = u["rel_sigma_eta_k2"] / 2.0 / math.sqrt(max(1, repeats))
        band = 2 * s * true_eta
        measurable = u["rel_sigma_eta_k2"] <= 0.30
        measured = true_eta * (1 + bias) * (1 + rng.gauss(0, s))
        if measurable:
            ratios.append(measured / true_eta)
        rows.append(f"{d*100:7.0f} {true_eta*100:9.2f}% {measured*100:9.2f}% "
                    f"{band*100:7.2f}% {u['v_load']:7.3f}V "
                    f"{'✔' if measurable else '✘ غير موثوق':>14}")

    rows.append("-" * 88)
    floor = detection_floor(meter, st)
    rows.append(f"أرضية الكشف النظرية لهذا الجهاز: η ≥ {floor*100:.3f}% (بخطأ < 30%).")
    rows.append("  تحذير: هذا يفترض منبعًا مثاليًا. عمليًا فقد المولّد نفسه وسحب المسبار")
    rows.append("  يرفعان الأرضية بمقدار رتبة أو أكثر — لذلك الأرقام تحت 0.1% تُعامَل كحدّ أعلى.")

    if len(ratios) >= 3:
        lo, hi = min(ratios), max(ratios)
        mean_r = sum(ratios) / len(ratios)
        spread = (hi - lo) / (0.5 * (hi + lo))
        rows.append("")
        rows.append(f"نسبة (قياس/توقع) عبر المسافات: من {lo:.3f} إلى {hi:.3f} "
                    f"(متوسط {mean_r:.3f}، تشتت {spread*100:.1f}%)")
        if spread < 0.10 and abs(mean_r - 1.0) > 0.03:
            rows += ["  ⚠️ تشخيص: انحراف ثابت تقريبًا مع تغيّر المسافة ⇒ خطأ معايرة منهجي",
                     "     (شنت، مقاومة أسلاك، قراءة RMS) — وليس فيزياء جديدة. أعد المعايرة.",
                     "     قاعدة: الفيزياء الجديدة تغيّر *الشكل*، وليست مجرد إزاحة ثابتة."]
        else:
            rows.append("  ✔ الشكل يتغيّر مع المسافة ⇒ القياس سليم في رتبته، والانحراف عشوائي.")

    # اختبار المطابقة (تحسين 3× في η): هل يُرى؟
    link2 = rl.Link(tx=link.tx, rx=link.rx, f=link.f, R_load=link.R_load,
                    R_source=link.R_source, R_extra=link.R_extra)
    d0 = distances[len(distances) // 2]
    opt, _ = link2.optimal_load(d0)
    eta_now = link.efficiency(d0)["eta_total"]
    link3 = rl.Link(tx=link.tx, rx=link.rx, f=link.f, R_load=opt,
                    R_source=link.R_source, R_extra=link.R_extra)
    eta_opt = link3.efficiency(d0)["eta_total"]
    sig = eta_uncertainty(meter, st, eta_now)["rel_sigma_eta_k2"]
    rows += ["", f"اختبار المطابقة عند {d0*100:.0f} cm: R_L={link.R_load:.0f} Ω ⇒ η={eta_now*100:.1f}% | "
                 f"الحمل الأمثل {opt:.1f} Ω ⇒ η={eta_opt*100:.1f}%"]
    rows.append("  " + ("✅ الفرق قابل للرصد — يستحق البناء."
                        if resolvable(eta_now, eta_opt, sig) else
                        "❌ الفرق أصغر من ضجيجك — لا تُصدّق أي نتيجة قبل تحسين الجهاز."))
    return "\n".join(rows)


# ----------------------------------------------------------------------
def main() -> None:
    ap = argparse.ArgumentParser(description="حاسبة عدم اليقين لقياسات الكفاءة")
    ap.add_argument("--preset", choices=list(PRESETS), default="cheap")
    ap.add_argument("--claim", type=float, default=None, help="ادعاء كفاءة (1.2 = 120%%)")
    ap.add_argument("--table", action="store_true", help="مقارنة كل الأجهزة")
    ap.add_argument("--bias", type=float, default=0.0, help="خطأ منهجي متعمّد (0.12 = +12%%)")
    ap.add_argument("--repeats", type=int, default=1, help="قياسات متكررة لكل نقطة")
    args = ap.parse_args()

    meter, st = PRESETS[args.preset], Setup()

    if args.table:
        link = rl.default_link()
        eta0 = link.efficiency(0.20)["eta_total"]
        print("=" * 96)
        print(f"ماذا يستطيع جهازك أن يرى؟  (20 cm، R_L = 20 Ω ⇒ η = {eta0*100:.1f}%)")
        print("=" * 96)
        print(f"{'الجهاز':<30}{'خطأ η (k=2)':>13}{'فرق ×2':>12}"
              f"{'تحسين +20%':>15}{'تحسين +5%':>14}{'أرضية الكشف':>16}")
        print("-" * 96)
        mark = lambda ok: "✅" if ok else "❌"
        for m in PRESETS.values():
            sig = eta_uncertainty(m, st, eta0)["rel_sigma_eta_k2"]
            print(f"{m.name:<30}{sig*100:12.1f}%"
                  f"{mark(resolvable(eta0, 2*eta0, sig)):>12}"
                  f"{mark(resolvable(eta0, 1.2*eta0, sig)):>15}"
                  f"{mark(resolvable(eta0, 1.05*eta0, sig)):>14}"
                  f"{detection_floor(m, st)*100:15.3f}%")
        print("-" * 96)
        print()
        print("النقطة الأخطر (وهي التي تُسقط معظم المخترعين لا الفيزياء):")
        print("  جهازك لا يستطيع التمييز بين «تحسين حقيقي +20%» و«انحراف معايرة +20%»،")
        print("  لأن كليهما يضرب كل قراءاتك بنفس العامل. والفرق الوحيد بينهما يظهر")
        print("  بمقارنة جهازك بمرجع معاير — لا بمزيد من القياسات بنفس الجهاز.")
        print("  التكرار (--repeats) يقلّل العشوائي فقط؛ المنهجي لا يتحرك مهما كرّرت.")
        return

    if args.claim is not None:
        u = eta_uncertainty(meter, st, 0.243)
        print(explain_claim(args.claim, u["rel_sigma_eta_k2"], meter.crest_error(st.crest)))
        return

    link = rl.default_link()
    print(simulate(link, [0.10, 0.15, 0.20, 0.30, 0.50], meter, st,
                   bias=args.bias, repeats=args.repeats))


if __name__ == "__main__":
    main()
