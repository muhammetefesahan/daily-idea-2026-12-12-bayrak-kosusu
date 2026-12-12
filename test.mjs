import assert from 'node:assert/strict';
import {
  sureOku, sureYaz, tempoYaz, saatYaz, saatOku, mesafeOku, yarislar, us, tahmin, maliyetTablosu, enIyiSira,
  atamaHatasi, akis, hedefTempo, HAZIR, RIEGEL,
} from './core.mjs';

let sayac = 0;
const kontrol = (ad, fn) => { try { fn(); sayac++; } catch (e) { console.error('✗ ' + ad); throw e; } };
const yakin = (a, b, tol, ad = '') => assert.ok(Math.abs(a - b) <= tol, `${ad} ${a} ≉ ${b} (±${tol})`);
const K = (...y) => ({ yarislar: y.map(([d, t]) => ({ d, t: typeof t === 'string' ? sureOku(t) : t })) });

let tohum = 2026;
const rast = () => ((tohum = (tohum * 1103515245 + 12345) % 2147483648) / 2147483648);

// Bütün sıralamaları tek tek deneyen yavaş ama kesin yol (testte karşılaştırmak için)
function kabaKuvvet(c, n, m) {
  let en = Infinity;
  const git = (i, kul, top) => {
    if (top >= en) return;
    if (i === n) { en = top; return; }
    for (let j = 0; j < m; j++) if (!(kul & (1 << j))) git(i + 1, kul | (1 << j), top + c[i][j]);
  };
  git(0, 0, 0);
  return en;
}

kontrol('süre okuma ve yazma', () => {
  assert.equal(sureOku('42:30'), 2550);
  assert.equal(sureOku('1:05:10'), 3910);
  assert.equal(sureOku('42'), 2520);
  assert.equal(sureOku('42.30'), 2550);
  assert.ok(Number.isNaN(sureOku('42:75')));
  assert.ok(Number.isNaN(sureOku('abc')));
  assert.ok(Number.isNaN(sureOku('')));
  assert.equal(sureYaz(3910), '1:05:10');
  assert.equal(sureYaz(2550), '42:30');
  assert.equal(sureYaz(59.6), '1:00');
  assert.equal(tempoYaz(255), '4:15 /km');
  for (let s = 0; s < 20000; s += 37) assert.equal(sureOku(sureYaz(s)), s);
});

kontrol('saat ve mesafe', () => {
  assert.equal(saatOku('08:30'), 30600);
  assert.ok(Number.isNaN(saatOku('25:00')));
  assert.equal(saatYaz(30600 + 3910), '09:35');
  assert.equal(saatYaz(23 * 3600 + 7200), '01:00 (+1 gün)');
  assert.equal(mesafeOku('21,1'), 21.1);
  assert.equal(mesafeOku('42.195 km'), 42.195);
  assert.ok(Number.isNaN(mesafeOku('on')));
});

kontrol('Riegel: 10 km 40:00 → maraton yaklaşık 3:04', () => {
  const t = tahmin(K([10, '40:00']), 42.195);
  yakin(t, 2400 * 4.2195 ** 1.06, 1e-6);
  assert.equal(sureYaz(t).slice(0, 4), '3:04');
  // aynı mesafede tahmin, yarışın kendisi
  assert.equal(tahmin(K([10, '40:00']), 10), 2400);
  // mesafe iki katına çıkınca süre iki kattan biraz fazla
  const iki = tahmin(K([5, '20:00']), 10);
  assert.ok(iki > 2400 && iki < 2400 * 2.1);
});

kontrol('kişisel üs iki yarıştan', () => {
  // 5 km 20:00 ve 10 km 41:35: k = ln(2495/1200)/ln 2
  const k = K([5, '20:00'], [10, '41:35']);
  const u = us(k);
  assert.ok(u.kendi);
  yakin(u.k, Math.log(2495 / 1200) / Math.log(2), 1e-12);
  // iki yarışın arasında bir mesafe iki yarışla da tutarlı
  assert.equal(tahmin(k, 5), 1200);
  assert.equal(tahmin(k, 10), 2495);
  // Saçma iki yarış sınıra çekilir
  assert.equal(us(K([5, '20:00'], [10, '35:00'])).k, 1.01);
  assert.ok(us(K([5, '20:00'], [10, '35:00'])).sinirda);
  assert.equal(us(K([5, '20:00'], [10, '60:00'])).k, 1.2);
  // tek yarış ya da aynı mesafede iki yarış: 1,06
  assert.equal(us(K([5, '20:00'])).k, RIEGEL);
  assert.equal(us(K([5, '20:00'], [5, '21:00'])).k, RIEGEL);
  // eksik yarışlar atılır
  assert.equal(yarislar(K([5, NaN], [0, 100], [10, '40:00'])).length, 1);
  assert.ok(Number.isNaN(tahmin(K(), 5)));
});

kontrol('tahminde mesafeye yakın yarış temel alınıyor', () => {
  const k = K([5, '20:00'], [21.1, '1:35:00']);
  // 20 km için yarı maraton temel alınmalı
  yakin(tahmin(k, 20), 5700 * (20 / 21.1) ** us(k).k, 1e-6);
  yakin(tahmin(k, 6), 1200 * (6 / 5) ** us(k).k, 1e-6);
});

kontrol('en iyi sıra kaba kuvvetle aynı (rastgele 200 durum)', () => {
  for (let r = 0; r < 200; r++) {
    const n = 1 + Math.floor(rast() * 6);
    const m = n + Math.floor(rast() * 3);
    const etaplar = Array.from({ length: n }, () => Math.round((3 + rast() * 18) * 10) / 10);
    const kos = Array.from({ length: m }, () => (rast() < 0.5
      ? K([10, 2100 + rast() * 1500])
      : K([5, 1000 + rast() * 700], [21.1, 4500 + rast() * 3500])));
    const c = maliyetTablosu(etaplar, kos);
    const e = enIyiSira(etaplar, kos);
    assert.equal(atamaHatasi(e.atama, n, m), null);
    yakin(e.toplam, kabaKuvvet(c, n, m), 1e-6, `durum ${r}`);
    yakin(e.toplam, e.atama.reduce((t, j, i) => t + c[i][j], 0), 1e-6);
  }
});

kontrol('herkesin üssü aynıysa en hızlı koşucu en uzun etapta', () => {
  // Riegel'de süre = (T/D^k) · d^k. Toplamı en aza indirmek için en büyük katsayı en kısa etapla eşleşir.
  const etaplar = HAZIR.ekiden.etaplar;
  const kos = ['36:00', '38:30', '40:00', '42:10', '45:00', '50:00'].map(t => K([10, t]));
  const e = enIyiSira(etaplar, kos);
  const uzun = etaplar.indexOf(10); // ilk 10 km etap
  assert.ok([0, 1].includes(e.atama[uzun]));
  assert.ok([0, 1].includes(e.atama[etaplar.lastIndexOf(10)]));
  // en yavaş iki koşucu 5 km etaplarda
  for (const j of [4, 5]) assert.equal(etaplar[e.atama.indexOf(j)], 5);
  // ters sıra daha yavaş
  const ters = [0, 5, 1, 4, 2, 3]; // en hızlılar 5 km etaplarda, en yavaşlar 10 km etaplarda
  const tersT = ters.reduce((t, j, i) => t + tahmin(kos[j], etaplar[i]), 0);
  assert.ok(e.toplam < tersT);
});

kontrol('koşucu az ya da çoksa', () => {
  assert.equal(enIyiSira([5, 5, 5], [K([5, '20:00']), K([5, '21:00'])]), null);
  assert.deepEqual(enIyiSira([], [K([5, '20:00'])]), { atama: [], toplam: 0 });
  // fazla koşucu: en yavaşı yedekte kalır
  const e = enIyiSira([5, 5], [K([5, '20:00']), K([5, '30:00']), K([5, '21:00'])]);
  assert.ok(!e.atama.includes(1));
  yakin(e.toplam, 2460, 1e-9);
  // yarışı girilmemiş koşucu atanmaz
  const f = enIyiSira([5], [K(), K([5, '25:00'])]);
  assert.deepEqual(f.atama, [1]);
  assert.equal(enIyiSira([5, 5], [K(), K([5, '25:00'])]), null);
});

kontrol('atama denetimi', () => {
  assert.equal(atamaHatasi([0, 1, 2], 3, 3), null);
  assert.match(atamaHatasi([0, 0, 2], 3, 3), /iki etapta/);
  assert.match(atamaHatasi([0, -1, 2], 3, 3), /seçmeliyim/);
  assert.match(atamaHatasi([0, 1], 3, 3), /seçmeliyim/);
});

kontrol('yarışın akışı', () => {
  const kos = [K([5, '20:00']), K([10, '40:00'])];
  const a = akis([5, 10], kos, [0, 1], { baslangic: 8 * 3600, devir: 10 });
  assert.equal(a.km, 15);
  assert.equal(a.satirlar[0].sure, 1200);
  assert.equal(a.satirlar[1].sure, 2410); // devir 10 sn ikinci etaba eklenir
  assert.equal(a.satirlar[1].bas, 8 * 3600 + 1200);
  assert.equal(a.toplam, 3610);
  assert.equal(saatYaz(a.bitis), '09:00');
  assert.equal(a.satirlar[1].tempo, 240); // tempo devri saymaz
  // etap toplamları
  yakin(a.satirlar.reduce((t, s) => t + s.sure, 0), a.toplam, 1e-9);
});

kontrol('hazır etaplar ve hedef tempo', () => {
  yakin(HAZIR.ekiden.etaplar.reduce((a, b) => a + b, 0), 42.195, 1e-9);
  yakin(HAZIR.yari.etaplar.reduce((a, b) => a + b, 0), 21.1, 1e-9);
  assert.equal(hedefTempo(3 * 3600, 42.195).toFixed(1), '256.0');
  assert.ok(Number.isNaN(hedefTempo(0, 10)));
});

console.log(`${sayac} kontrol geçti.`);

// index.html tek dosya ve kaynaklarla güncel mi (çift tıklayınca çalışsın diye)
{
  const { uret } = await import('./yap.mjs');
  const { readFileSync } = await import('node:fs');
  const h = readFileSync(new URL('index.html', import.meta.url), 'utf8');
  if (h !== uret()) throw new Error('index.html eski: node yap.mjs çalıştır');
  if (/<script[^>]+src=/.test(h) || /href="style\.css"/.test(h)) throw new Error('index.html ayrı dosya yüklüyor');
  console.log('index.html tek dosya ve güncel.');
}
