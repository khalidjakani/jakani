#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
حدود الآلات — ثلاثة «مستحيلات» تُحسب أمامك، لا تُمنع.

=====================================================================
لماذا هذا الملف جزء من حرية البحث لا نقيضها؟
=====================================================================
لأن الحرية الحقيقية ليست أن يُقال لك «نعم» لكل شيء، بل أن يُعطى لك
الحساب الذي تستطيع أن تعترض عليه. كل ما يلي كود تنفيذي، بأرقام،
يمكنك تعديله وتشغيله — لا فتوى.

ثلاث تجارب:
  1. محرك مغناطيسي دائم   → العمل الصافي في دورة مغلقة = صفر (بدقة الآلة)
  2. ترس فينمان الشيطاني  → لا دوران صافيًا عند تساوي الحرارة
  3. طاقة الفراغ (كازيمير) → قوة حقيقية، وشغل صافٍ في دورة مغلقة = صفر

والخيط الجامع: **الطبيعة لا تمنع شيئًا بكلام، بل بدالة حالة.**
إن كان ما تحسبه يعود إلى قيمته الأولى، فالشغل الصافي صفر حتمًا.
والخروج الوحيد: أن تنكسر الدورة — أي أن تستهلك وقودًا أو فارق حرارة.

كل الأرقام من مكتبة بايثون القياسية فقط.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

MU0 = 4e-7 * math.pi
K_B = 1.380649e-23
H_BAR = 1.054571817e-34
C = 299792458.0


# ======================================================================
# 1) محرك مغناطيسي دائم — العمل في دورة مغلقة
# ======================================================================
@dataclass
class Dipole:
    m: float          # عزم مغناطيسي (A·m²)
    x: float          # موضع (m)
    y: float = 0.0
    angle: float = 0.0  # اتجاه العزم (rad)


def dipole_energy(a: Dipole, b: Dipole) -> float:
    """طاقة التفاعل (J) بين مغناطيسين: U = k[m1·m2 − 3(m1·r̂)(m2·r̂)]/r³."""
    dx, dy = a.x - b.x, a.y - b.y
    r = math.hypot(dx, dy)
    if r < 1e-9:
        return 0.0
    ux, uy = dx / r, dy / r
    mx1, my1 = a.m * math.cos(a.angle), a.m * math.sin(a.angle)
    mx2, my2 = b.m * math.cos(b.angle), b.m * math.sin(b.angle)
    k = MU0 / (4 * math.pi)
    return k * ((mx1 * mx2 + my1 * my2) - 3 * (mx1 * ux + my1 * uy) * (mx2 * ux + my2 * uy)) / r ** 3


def total_energy(rotor: Dipole, stators: list[Dipole]) -> float:
    return sum(dipole_energy(rotor, s) for s in stators)


def rotor_cycle_work(radius: float = 0.10, steps: int = 3600,
                     m_rot: float = 5.0, m_stator: float = 20.0) -> dict:
    """دورة كاملة 0→2π للعضو الدوّار أمام ثلاثة مغناطيسات ثابتة.

    العمل = −∮ dU. في حقل محافظ يجب أن يكون صفرًا — مهما كان التصميم.
    """
    stators = [
        Dipole(m_stator, radius, 0.0, 0.0),
        Dipole(m_stator, -radius, 0.0, math.pi),
        Dipole(m_stator, 0.0, radius, math.pi / 2),
    ]
    dtheta = 2 * math.pi / steps
    work = 0.0
    u0 = None
    for i in range(steps + 1):
        th = i * dtheta
        rotor = Dipole(m_rot, radius * math.cos(th), radius * math.sin(th),
                       math.atan2(math.sin(2 * th), math.cos(2 * th)))
        u = total_energy(rotor, stators)
        if u0 is None:
            u0 = u
        if i > 0:
            work -= (u - u_prev)      # عمل الحقل = −ΔU
        u_prev = u
    return {"work_J": work, "u_start": u0, "u_end": u_prev,
            "residual_rel": abs(work) / max(abs(u0), 1e-30)}


def shielded_cycle(u_on: float = 0.5, u_off: float = 0.0,
                   shunt_loss_J: float = 0.02, free_reset: bool = True) -> dict:
    """الدورة الشهيرة: شوط يُستفاد فيه من الجذب + «حجب» المغناطيس + إعادة ضبط.

    الشوط يكتسب (u_on − u_off). وإعادةُ التهيئة للدورة التالية تكلّف بالضبط
    (u_on − u_off) — لأنك تعيد النظام إلى طاقته الأولى — زائدَ فقد الحاجز.
    فإن حذفتَ تكلفة إعادة الضبط ظهر ربح وهمي مطابق لها بالمليمتر.
    """
    gain = u_on - u_off
    restore = u_on - u_off          # إعادة الحقل إلى وضعه الأول
    cost = 0.0 if free_reset else restore + shunt_loss_J
    return {"gain_J": gain, "restore_cost_J": restore, "shunt_loss_J": shunt_loss_J,
            "net_J": gain - cost,
            "note": "«إعادة ضبط مجانية» = الخطأ الوحيد الممكن في أي محرك مغناطيسي دائم."}


# ======================================================================
# 2) ترس فينمان — لماذا لا يدور عند تساوي الحرارة
# ======================================================================
def feynman_ratchet(temp_cold: float = 300.0, temp_hot: float = 300.0,
                    tooth_angle_deg: float = 30.0) -> dict:
    """سقف كارنو لأي آلة تعمل بين درجتي حرارة، وحالة التعادل."""
    tc, th = temp_cold, temp_hot
    carnot = 1.0 - tc / th if th > tc else 0.0
    kt = K_B * tc
    # طاقة رفع السقّاطة عبر سنّ بزاوية α (نموذج هندسي مبسّط)
    lift = kt * math.tan(math.radians(tooth_angle_deg))
    return {"kT_J": kt, "carnot": carnot, "pawl_energy_J": lift,
            "spins": th > tc,
            "verdict": ("لا دوران صافيًا: احتمال الرفع بالتصادم يساوي احتمال الرجوع بالعزم."
                        if th <= tc else f"يدور، بسقف كارنو {carnot*100:.1f}%")}


# ======================================================================
# 3) طاقة الفراغ — قوة كازيمير
# ======================================================================
def casimir(d: float) -> dict:
    """ضغط كازيمير بين لوحين متوازيين عند المسافة d (m)."""
    p = math.pi ** 2 * H_BAR * C / (240 * d ** 4)
    # طاقة التفاعل لكل وحدة مساحة: E/A = −π²ħc/(720 d³)
    e_per_area = -math.pi ** 2 * H_BAR * C / (720 * d ** 3)
    return {"pressure_Pa": p, "energy_per_m2_J": e_per_area}


def casimir_cycle(d1: float = 1e-6, d2: float = 1e-7) -> dict:
    """دورة مغلقة بين مسافتين: العمل المستخرج ثم المُعاد."""
    e1 = casimir(d1)["energy_per_m2_J"]
    e2 = casimir(d2)["energy_per_m2_J"]
    out = e1 - e2          # العمل المستخرج عند الاقتراب (لوحان يتجاذبان)
    back = e2 - e1         # العمل المطلوب لإعادتهما
    return {"work_out_J_per_m2": out, "work_back_J_per_m2": back,
            "net_J_per_m2": out + back,
            "note": "القوة حقيقية ومقيسة (Lamoreaux 1997). الشغل الصافي صفر لأنها تدرّج دالة حالة."}


# ======================================================================
def main() -> None:
    print("=" * 78)
    print("١) محرك مغناطيسي دائم — دورة كاملة أمام ٣ مغناطيسات ثابتة")
    print("=" * 78)
    r = rotor_cycle_work()
    print(f"  طاقة البداية : {r['u_start']*1e3:+.9f} mJ")
    print(f"  طاقة النهاية : {r['u_end']*1e3:+.9f} mJ")
    print(f"  العمل الصافي : {r['work_J']:+.3e} J")
    print(f"  الباقي النسبي: {r['residual_rel']:.2e}  (صفر ضمن خطأ التقريب الرقمي)")
    print("  ⇒ أي ترتيب مغناطيسات ثابتة يعطي صفرًا. ليس منعًا، بل حسابًا.")

    s = shielded_cycle(free_reset=True)
    print()
    print("  الدورة المحجوبة (نموذج مبسّط، أرقام بالجول):")
    print(f"    شغل مكتسب في الشوط        : {s['gain_J']:+.3f}")
    print(f"    تكلفة إعادة الضبط (مُتجاهَلة): {s['restore_cost_J']:.3f}")
    print(f"    الصافي كما يُروَّج         : {s['net_J']:+.3f}  ← هنا يولد الوهم")
    s2 = shielded_cycle(free_reset=False)
    print(f"    الصافي بعد المحاسبة الصحيحة: {s2['net_J']:+.3f}  "
          f"(= −فقد الحاجز {s2['shunt_loss_J']:.3f})")
    print(f"    {s['note']}")

    print()
    print("=" * 78)
    print("٢) ترس فينمان الشيطاني")
    print("=" * 78)
    for tc, th, label in [(300, 300, "متساويتان"), (300, 400, "فارق 100 K")]:
        f = feynman_ratchet(tc, th)
        print(f"  Tc={tc} K, Th={th} K ({label}): kT = {f['kT_J']:.3e} J | "
              f"كارنو = {f['carnot']*100:.1f}% | {f['verdict']}")

    print()
    print("=" * 78)
    print("٣) قوة كازيمير (طاقة الفراغ الكمومي)")
    print("=" * 78)
    for d in (1e-6, 1e-7, 1e-8):
        c = casimir(d)
        print(f"  d = {d*1e9:5.0f} nm : ضغط = {c['pressure_Pa']:.3e} Pa")
    cy = casimir_cycle()
    print(f"  دورة 1 µm → 100 nm: استخراج {cy['work_out_J_per_m2']:.3e} J/m²، "
          f"إعادة {abs(cy['work_back_J_per_m2']):.3e} J/m²، صافي = {cy['net_J_per_m2']:.1e} J/m²")
    print(f"  {cy['note']}")
    print()
    print("=" * 78)
    print("الخلاصة التي تملكها الآن: لم يُمنع منك شيء — لكن كل ادعاء دفع ثمنه")
    print("بالحساب أمامك. هذا هو الفرق بين حرية البحث وحرية التخيّل.")
    print("=" * 78)


if __name__ == "__main__":
    main()
