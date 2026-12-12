// Bayrak Koşusu — hesap çekirdeği (ekrandan bağımsız, saf fonksiyonlar)
// Bir koşucunun bilinen yarış süresinden başka bir mesafedeki süresini Riegel formülüyle tahmin ederim:
//   T2 = T1 · (D2 / D1)^k     (k çoğu koşucu için 1,06 civarında)
// İki yarışı bilinen koşucuda k'yı onun kendi iki yarışından hesaplarım.

export const RIEGEL = 1.06;
export const K_ALT = 1.01, K_UST = 1.2;
export const EN_COK = 12; // en çok koşucu ve etap sayısı

export const HAZIR = {
  ekiden: { ad: 'Ekiden maratonu (6 etap, 42,195 km)', etaplar: [5, 10, 5, 10, 5, 7.195] },
  dortbes: { ad: '4 × 5 km', etaplar: [5, 5, 5, 5] },
  besonluk: { ad: '5 × 10 km', etaplar: [10, 10, 10, 10, 10] },
  yari: { ad: 'Yarı maraton bayrağı (4 etap, 21,1 km)', etaplar: [5, 5.5, 5, 5.6] },
};

// "42:30" -> 2550, "1:05:10" -> 3910, "42" -> 2520 (yalnız sayı dakika sayılır). Okunamazsa NaN.
export function sureOku(s) {
  const t = String(s ?? '').trim().replace(/[.,]/g, ':');
  if (!t) return NaN;
  if (/^\d+$/.test(t)) return Number(t) * 60;
  const p = t.split(':');
  if (p.length < 2 || p.length > 3 || p.some(x => !/^\d+$/.test(x))) return NaN;
  const n = p.map(Number);
  if (n.slice(1).some(x => x >= 60)) return NaN;
  return p.length === 2 ? n[0] * 60 + n[1] : n[0] * 3600 + n[1] * 60 + n[2];
}

// 3910 -> "1:05:10", 2550 -> "42:30"
export function sureYaz(sn) {
  if (!Number.isFinite(sn)) return '—';
  const t = Math.round(sn);
  const s = t % 60, d = Math.floor(t / 60) % 60, sa = Math.floor(t / 3600);
  const iki = x => String(x).padStart(2, '0');
  return sa ? `${sa}:${iki(d)}:${iki(s)}` : `${d}:${iki(s)}`;
}

// km başına saniye -> "4:15 /km"
export function tempoYaz(snKm) {
  return Number.isFinite(snKm) ? `${sureYaz(snKm)} /km` : '—';
}

// Günün saati: 8*3600 + 1500 -> "08:25" (24 saati geçerse "+1 gün")
export function saatYaz(sn) {
  const t = Math.round(sn / 60);
  const gun = Math.floor(t / 1440), dk = ((t % 1440) + 1440) % 1440;
  const iki = x => String(x).padStart(2, '0');
  return `${iki(Math.floor(dk / 60))}:${iki(dk % 60)}${gun > 0 ? ' (+1 gün)' : ''}`;
}

// "21,1" ya da "21.1" -> 21.1
export function mesafeOku(s) {
  const t = String(s ?? '').trim().replace(',', '.').replace(/\s*km$/i, '');
  return /^\d*\.?\d+$/.test(t) ? Number(t) : NaN;
}

// Bir koşucunun yarışları: [{ d: km, t: saniye }, ...]. Geçerli olanları döndürür.
export function yarislar(k) {
  return (k.yarislar || []).filter(y => Number.isFinite(y.d) && y.d > 0 && Number.isFinite(y.t) && y.t > 0);
}

// Koşucunun yorulma üssü: iki farklı mesafede yarışı varsa kendi üssü, yoksa 1,06.
export function us(k) {
  const y = yarislar(k);
  if (y.length < 2 || Math.abs(y[0].d - y[1].d) < 1e-9) return { k: RIEGEL, kendi: false, sinirda: false };
  const ham = Math.log(y[1].t / y[0].t) / Math.log(y[1].d / y[0].d);
  const k2 = Math.min(K_UST, Math.max(K_ALT, ham));
  return { k: k2, kendi: true, sinirda: k2 !== ham, ham };
}

// d km'de tahmini süre (saniye). Mesafeye en yakın yarışı (oran olarak) temel alırım.
export function tahmin(k, d) {
  const y = yarislar(k);
  if (!y.length || !(d > 0)) return NaN;
  const taban = y.reduce((a, b) => (Math.abs(Math.log(b.d / d)) < Math.abs(Math.log(a.d / d)) ? b : a));
  return taban.t * (d / taban.d) ** us(k).k;
}

// maliyet[i][j]: i. etapta j. koşucunun tahmini süresi
export function maliyetTablosu(etaplar, kosucular) {
  return etaplar.map(d => kosucular.map(k => tahmin(k, d)));
}

// Her etaba farklı bir koşucu koyarak toplam süreyi en aza indiren sıralama.
// Bit maskeli dinamik programlama: dp[maske] = maskedeki koşucularla ilk popcount(maske) etabın en kısa toplamı.
// Kesin sonuç verir; 12 koşucuda 4.096 durum. { atama: [etap -> koşucu], toplam } ya da null.
export function enIyiSira(etaplar, kosucular) {
  const n = etaplar.length, m = kosucular.length;
  if (!n) return { atama: [], toplam: 0 };
  if (m < n || m > EN_COK || n > EN_COK) return null;
  const c = maliyetTablosu(etaplar, kosucular);
  const N = 1 << m;
  const dp = new Float64Array(N).fill(Infinity), once = new Int32Array(N).fill(-1);
  const bit = new Int8Array(N);
  for (let s = 1; s < N; s++) bit[s] = bit[s >> 1] + (s & 1);
  dp[0] = 0;
  let enIyi = -1;
  for (let s = 0; s < N; s++) {
    if (dp[s] === Infinity) continue;
    const i = bit[s];
    if (i === n) { if (enIyi < 0 || dp[s] < dp[enIyi]) enIyi = s; continue; }
    for (let j = 0; j < m; j++) {
      if (s & (1 << j) || !Number.isFinite(c[i][j])) continue;
      const t = s | (1 << j), v = dp[s] + c[i][j];
      if (v < dp[t]) { dp[t] = v; once[t] = j; }
    }
  }
  if (enIyi < 0) return null;
  const atama = new Array(n);
  for (let s = enIyi, i = n - 1; i >= 0; i--) { const j = once[s]; atama[i] = j; s ^= 1 << j; }
  return { atama, toplam: dp[enIyi] };
}

// Atama geçerli mi? Her etapta bir koşucu, kimse iki kez koşmuyor.
export function atamaHatasi(atama, etapSayisi, kosucuSayisi) {
  if (!Array.isArray(atama) || atama.length !== etapSayisi) return 'Her etaba bir koşucu seçmeliyim.';
  const gor = new Set();
  for (const j of atama) {
    if (!Number.isInteger(j) || j < 0 || j >= kosucuSayisi) return 'Her etaba bir koşucu seçmeliyim.';
    if (gor.has(j)) return 'Bir koşucu iki etapta koşamaz.';
    gor.add(j);
  }
  return null;
}

// Yarışın akışı: her etabın başlama ve bitiş saati. devir: her bayrak değişiminde kaybedilen saniye.
export function akis(etaplar, kosucular, atama, { baslangic = 8 * 3600, devir = 0 } = {}) {
  let saat = baslangic, toplam = 0;
  const satirlar = etaplar.map((d, i) => {
    const j = atama[i];
    const sure = tahmin(kosucular[j], d) + (i > 0 ? devir : 0);
    const bas = saat;
    saat += sure; toplam += sure;
    return { etap: i + 1, d, kosucu: j, sure, tempo: (sure - (i > 0 ? devir : 0)) / d, bas, bit: saat };
  });
  return { satirlar, toplam, bitis: saat, km: etaplar.reduce((a, b) => a + b, 0) };
}

// Hedef süre için gereken ortalama tempo (sn/km)
export function hedefTempo(hedefSn, km) {
  return km > 0 && hedefSn > 0 ? hedefSn / km : NaN;
}

// Saat "08:30" -> saniye
export function saatOku(s) {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(s ?? '').trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return NaN;
  return +m[1] * 3600 + +m[2] * 60;
}
