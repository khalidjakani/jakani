import React, { useState } from 'react';
import { Calculator, Info, ChevronLeft, Coins } from 'lucide-react';

const n = (v) => {
  const x = parseFloat(v);
  return isFinite(x) && x > 0 ? x : 0;
};

export function ZakatPage({ go }) {
  const [cash, setCash] = useState('');
  const [goldG, setGoldG] = useState('');
  const [goldPrice, setGoldPrice] = useState('');
  const [silverG, setSilverG] = useState('');
  const [silverPrice, setSilverPrice] = useState('');
  const [goods, setGoods] = useState('');
  const [debts, setDebts] = useState('');

  const goldValue = n(goldG) * n(goldPrice);
  const silverValue = n(silverG) * n(silverPrice);
  const totalRaw = n(cash) + goldValue + silverValue + n(goods);
  const total = Math.max(0, totalRaw - n(debts));
  const nisabGold = 85 * n(goldPrice);
  const nisabSilver = 595 * n(silverPrice);
  // النيصاب: الأدنى من نصاب الذهب أو الفضة (الأشهر في المذهب المالكي الاعتماد على الفضة للشمول)
  const nisab = nisabSilver > 0 && nisabGold > 0 ? Math.min(nisabGold, nisabSilver) : nisabGold || nisabSilver || 0;
  const due = nisab > 0 && total >= nisab ? total * 0.025 : 0;

  const money = (v) =>
    v.toLocaleString('ar-EG', { maximumFractionDigits: 2 }) + ' ر.س';

  return (
    <div className="page">
      <div className="page-head">
        <h1>حَاسِبَةُ الزَّكَاة</h1>
        <p>زَكَاةُ الْمَالِ وَالذَّهَبِ وَالْفِضَّةِ وَالْعُرُوض — نِسَابُهَا 2.5% إِذَا بَلَغَ النِّصَاب</p>
      </div>

      <div className="zakat-grid">
        <label>
          <span>النَّقْد (ر.س)</span>
          <input type="number" min="0" value={cash} onChange={(e) => setCash(e.target.value)} placeholder="0" />
        </label>
        <label>
          <span>الذَّهَب (غرامًا)</span>
          <input type="number" min="0" value={goldG} onChange={(e) => setGoldG(e.target.value)} placeholder="0" />
        </label>
        <label>
          <span>سِعْرُ غَرَامِ الذَّهَب</span>
          <input type="number" min="0" value={goldPrice} onChange={(e) => setGoldPrice(e.target.value)} placeholder="0" />
        </label>
        <label>
          <span>الْفِضَّة (غرامًا)</span>
          <input type="number" min="0" value={silverG} onChange={(e) => setSilverG(e.target.value)} placeholder="0" />
        </label>
        <label>
          <span>سِعْرُ غَرَامِ الْفِضَّة</span>
          <input type="number" min="0" value={silverPrice} onChange={(e) => setSilverPrice(e.target.value)} placeholder="0" />
        </label>
        <label>
          <span>قِيمَةُ الْعُرُوضِ التِّجَارِيَّة</span>
          <input type="number" min="0" value={goods} onChange={(e) => setGoods(e.target.value)} placeholder="0" />
        </label>
        <label>
          <span>الدُّيُونُ الْحَالَّة (تُخَصَم)</span>
          <input type="number" min="0" value={debts} onChange={(e) => setDebts(e.target.value)} placeholder="0" />
        </label>
      </div>

      <div className="zakat-result">
        <div className="zakat-row">
          <span>إِجْمَالِي الْمَال</span>
          <strong>{money(total)}</strong>
        </div>
        <div className="zakat-row">
          <span>النِّصَاب (أَدْنَى ذَهَبٍ أَوْ فِضَّة)</span>
          <strong>{nisab > 0 ? money(nisab) : 'أدخل الأسعار لحساب النيصاب'}</strong>
        </div>
        <div className="zakat-row total">
          <span><Coins size={16} /> زَكَاةُ هَذَا الْمَال (2.5%)</span>
          <strong>{money(due)}</strong>
        </div>
        {nisab > 0 && total < nisab && (
          <p className="zakat-note"><Info size={14} /> الْمَالُ لَمْ يَبْلُغِ النِّصَاب — لَا زَكَاةَ عَلَيْه</p>
        )}
      </div>

      <div className="khatmah-tip">
        <strong>تَنْبِيه:</strong> الْحِسَابُ تَقْدِيرِيٌّ مُبَسَّط (2.5% لِحَوْلِ الْهِلَالِ الْكَامِل). النِّصَابُ الْمَالِكِيُّ
        الْمَعْرُوف نِصَابُ الْفِضَّة، وَقَدْ يَخْتَلِفُ الْأَحْكَامُ فِي زَكَاةِ الْمُتَعَامَلَاتِ وَالْأَسْهُم — فَاسْتَشِرْ أَهْلَ
        الْعِلْمِ فِي الْحَالَاتِ الْخَاصَّة.
      </div>

      <button className="back-btn" onClick={() => go('home')}>
        <ChevronLeft size={16} /> الْقَائِمَة الرَّئِيسِيَّة
      </button>
    </div>
  );
}
