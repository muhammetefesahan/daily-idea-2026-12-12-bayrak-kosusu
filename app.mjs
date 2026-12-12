import {
  sureOku, sureYaz, tempoYaz, saatYaz, saatOku, mesafeOku, yarislar, us, tahmin, enIyiSira, atamaHatasi, akis, hedefTempo,
  HAZIR, EN_COK,
} from './core.mjs';

const $ = id => document.getElementById(id);
const ANAHTAR = 'bayrak-kosusu-v1';
const RENKLER = ['#ffcf3a', '#5fd7ff', '#5fcf7a', '#ff8a3d', '#ff8f86', '#fff1d2', '#c9b9a0', '#e0a800', '#2fa8d0', '#3a9f58', '#d06a2a', '#c8322b'];
const renk = j => RENKLER[j % RENKLER.length];

const ORNEK = {
  hazir: 'ekiden', etaplar: HAZIR.ekiden.etaplar.map(km), baslangic: '08:00', devir: '5', hedef: '2:40:00', otomatik: true, atama: [],
  kosucular: [
    { ad: 'Ayşe', d1: '10', t1: '38:20', d2: '5', t2: '18:10' },
    { ad: 'Mert', d1: '10', t1: '36:50', d2: '', t2: '' },
    { ad: 'Deniz', d1: '21,1', t1: '1:24:30', d2: '', t2: '' },
    { ad: 'Elif', d1: '5', t1: '19:40', d2: '', t2: '' },
    { ad: 'Can', d1: '10', t1: '41:15', d2: '21,1', t2: '1:33:00' },
    { ad: 'Zeynep', d1: '10', t1: '43:30', d2: '', t2: '' },
    { ad: 'Burak', d1: '5', t1: '21:30', d2: '', t2: '' },
  ],
};
const BOS_KOSUCU = () => ({ ad: '', d1: '', t1: '', d2: '', t2: '' });

function km(x) { return String(x).replace('.', ','); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kmYaz = x => x.toLocaleString('tr-TR', { maximumFractionDigits: 3 }) + ' km';

let durum = yukle();
function yukle() {
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR));
    if (d && Array.isArray(d.kosucular) && Array.isArray(d.etaplar)) return { ...structuredClone(ORNEK), ...d };
  } catch { /* bozuk kayıt: örnekle başla */ }
  return structuredClone(ORNEK);
}
function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); } catch { /* gizli pencere vb. */ } }

const adi = (k, j) => k.ad.trim() || `${j + 1}. koşucu`;

// ---------- Etaplar ----------
$('hazir').innerHTML = Object.entries(HAZIR).map(([k, v]) => `<option value="${k}">${v.ad}</option>`).join('') + '<option value="ozel">Kendi etaplarım</option>';
function etaplariCiz() {
  $('etaplar').innerHTML = durum.etaplar.map((d, i) => `
    <div class="etap"><span>${i + 1}.</span><input data-i="${i}" value="${esc(d)}" inputmode="decimal" aria-label="${i + 1}. etap km" autocomplete="off"><span>km</span>
    <button class="sil" data-sil="${i}" aria-label="${i + 1}. etabı sil" title="Sil">✕</button></div>`).join('');
  $('etapEkle').disabled = durum.etaplar.length >= EN_COK;
  $('hazir').value = durum.hazir;
}
$('hazir').addEventListener('change', e => {
  durum.hazir = e.target.value;
  if (HAZIR[durum.hazir]) { durum.etaplar = HAZIR[durum.hazir].etaplar.map(km); durum.otomatik = true; }
  etaplariCiz(); hesapla();
});
$('etaplar').addEventListener('input', e => {
  const i = e.target.dataset.i; if (i === undefined) return;
  durum.etaplar[+i] = e.target.value; durum.hazir = 'ozel'; $('hazir').value = 'ozel';
  hesapla();
});
$('etaplar').addEventListener('click', e => {
  const i = e.target.dataset.sil; if (i === undefined) return;
  durum.etaplar.splice(+i, 1); durum.hazir = 'ozel'; durum.otomatik = true;
  etaplariCiz(); hesapla();
});
$('etapEkle').addEventListener('click', () => {
  if (durum.etaplar.length >= EN_COK) return;
  durum.etaplar.push('5'); durum.hazir = 'ozel'; durum.otomatik = true;
  etaplariCiz(); hesapla();
  $('etaplar').querySelector('.etap:last-child input').focus();
});

// ---------- Koşucular ----------
function kosuculariCiz() {
  $('kosucular').innerHTML = durum.kosucular.map((k, j) => `
    <div class="kosucu" data-j="${j}">
      <label class="ad-k"><span><i class="renk" style="background:${renk(j)}"></i>Adı</span><input data-k="ad" value="${esc(k.ad)}" placeholder="${j + 1}. koşucu" autocomplete="off"></label>
      <label class="y1d">1. yarış km <input data-k="d1" value="${esc(k.d1)}" inputmode="decimal" autocomplete="off"></label>
      <label class="y1t">Süresi <input data-k="t1" value="${esc(k.t1)}" inputmode="numeric" placeholder="42:30" autocomplete="off"></label>
      <label class="y2d">2. yarış km <input data-k="d2" value="${esc(k.d2)}" inputmode="decimal" placeholder="isteğe bağlı" autocomplete="off"></label>
      <label class="y2t">Süresi <input data-k="t2" value="${esc(k.t2)}" inputmode="numeric" autocomplete="off"></label>
      <button class="sil" data-sil="${j}" aria-label="${esc(adi(k, j))} koşucusunu sil" title="Sil">✕</button>
      <p class="bilgi"></p>
    </div>`).join('') || '<p class="not">Henüz koşucu eklemedim.</p>';
  $('kosucuEkle').disabled = durum.kosucular.length >= EN_COK;
}
$('kosucular').addEventListener('input', e => {
  const satir = e.target.closest('.kosucu'); const k = e.target.dataset.k;
  if (!satir || !k) return;
  durum.kosucular[+satir.dataset.j][k] = e.target.value;
  hesapla();
});
$('kosucular').addEventListener('click', e => {
  const j = e.target.dataset.sil; if (j === undefined) return;
  durum.kosucular.splice(+j, 1); durum.otomatik = true;
  kosuculariCiz(); hesapla();
});
$('kosucuEkle').addEventListener('click', () => {
  if (durum.kosucular.length >= EN_COK) return;
  durum.kosucular.push(BOS_KOSUCU()); durum.otomatik = true;
  kosuculariCiz(); hesapla();
  $('kosucular').querySelector('.kosucu:last-child input').focus();
});
$('sifirla').addEventListener('click', () => {
  try { localStorage.removeItem(ANAHTAR); } catch { /* yok say */ }
  durum = structuredClone(ORNEK);
  alanlariDoldur(); etaplariCiz(); kosuculariCiz(); hesapla();
});

// ---------- Diğer alanlar ----------
function alanlariDoldur() { for (const k of ['baslangic', 'devir', 'hedef']) $(k).value = durum[k]; }
for (const k of ['baslangic', 'devir', 'hedef']) $(k).addEventListener('input', e => { durum[k] = e.target.value; hesapla(); });
$('akis').addEventListener('change', e => {
  const i = e.target.dataset.etap; if (i === undefined) return;
  durum.atama[+i] = +e.target.value; durum.otomatik = false;
  hesapla();
});
$('ozet').addEventListener('click', e => { if (e.target.id === 'enIyiUygula') { durum.otomatik = true; hesapla(); } });

// ---------- Hesap ----------
function kosucuOku(k) {
  const y = [];
  for (const n of ['1', '2']) {
    const d = mesafeOku(k['d' + n]), t = sureOku(k['t' + n]);
    y.push({ d, t, bos: String(k['d' + n]).trim() === '' && String(k['t' + n]).trim() === '' });
  }
  return { yarislar: y.filter(x => !x.bos).map(({ d, t }) => ({ d, t })), ham: y };
}

function hesapla() {
  kaydet();
  // Etaplar
  const etaplar = [];
  let etapHata = false;
  $('etaplar').querySelectorAll('input').forEach(inp => {
    const d = mesafeOku(inp.value);
    const iyi = d > 0 && d <= 100;
    inp.classList.toggle('hatali', !iyi);
    if (iyi) etaplar.push(d); else etapHata = true;
  });
  const toplamKm = etaplar.reduce((a, b) => a + b, 0);
  $('toplamKm').innerHTML = etapHata ? '<span class="uyari">Her etaba 0 ile 100 arasında bir km yazmalıyım.</span>' : `Toplam <b>${kmYaz(toplamKm)}</b>`;

  // Koşucular
  const kos = durum.kosucular.map(kosucuOku);
  $('kosucular').querySelectorAll('.kosucu').forEach(satir => {
    const j = +satir.dataset.j, k = kos[j];
    k.ham.forEach((y, n) => {
      const dI = satir.querySelector(`[data-k="d${n + 1}"]`), tI = satir.querySelector(`[data-k="t${n + 1}"]`);
      dI.classList.toggle('hatali', !y.bos && !(y.d > 0 && y.d <= 100));
      tI.classList.toggle('hatali', !y.bos && !(y.t > 0));
    });
    const b = satir.querySelector('.bilgi');
    const gecerli = yarislar(k);
    const eksik = k.yarislar.length > gecerli.length;
    let metin = '', hata = false;
    if (!gecerli.length) { metin = 'Bir yarışın mesafesini ve süresini yazmalıyım (süre "42:30" gibi).'; hata = true; }
    else {
      const u = us(k);
      metin = u.kendi
        ? (u.sinirda
          ? `İki yarışı birbirine pek uymuyor (katsayı ${u.ham.toFixed(2).replace('.', ',')} çıktı); ${u.k.toFixed(2).replace('.', ',')} olarak aldım.`
          : `Kendi katsayısı ${u.k.toFixed(2).replace('.', ',')} (iki yarışından).`)
        : 'Katsayı 1,06 (herkes için aynı).';
      metin += ` 10 km'de tahmini ${sureYaz(tahmin(k, 10))}.`;
      if (eksik) { metin = 'Bir yarışın mesafesi ya da süresi okunamadı; o yarışı hesaba katmıyorum. ' + metin; hata = true; }
      hata = hata || u.sinirda;
    }
    b.textContent = metin; b.classList.toggle('uyari', hata);
  });

  const enIyi = enIyiSira(etaplar, kos);
  if (durum.otomatik || durum.atama.length !== etaplar.length) {
    durum.atama = enIyi ? [...enIyi.atama] : etaplar.map((_, i) => (i < kos.length ? i : -1));
    if (enIyi) durum.otomatik = true;
  }
  const gecerliSayi = kos.filter(k => yarislar(k).length).length;
  let hata = null;
  if (etapHata) hata = 'Etaplardan birinin km değeri hatalı.';
  else if (!etaplar.length) hata = 'En az bir etap eklemeliyim.';
  else if (gecerliSayi < etaplar.length) hata = `${etaplar.length} etap için en az ${etaplar.length} koşucunun yarış süresi gerekiyor; şimdi ${gecerliSayi} var.`;
  else hata = atamaHatasi(durum.atama, etaplar.length, kos.length)
    || (durum.atama.some(j => !yarislar(kos[j]).length) ? 'Seçtiğim koşuculardan birinin yarış süresi yok.' : null);

  const baslangic = Number.isFinite(saatOku(durum.baslangic)) ? saatOku(durum.baslangic) : 8 * 3600;
  $('baslangic').classList.toggle('hatali', durum.baslangic.trim() !== '' && !Number.isFinite(saatOku(durum.baslangic)));
  const devirHam = durum.devir.trim();
  const devir = devirHam === '' ? 0 : Number(devirHam.replace(',', '.'));
  const devirIyi = Number.isFinite(devir) && devir >= 0 && devir <= 600;
  $('devir').classList.toggle('hatali', !devirIyi);
  const ayar = { baslangic, devir: devirIyi ? devir : 0 };

  const sonuc = hata ? null : akis(etaplar, kos, durum.atama, ayar);
  const enIyiAkis = enIyi ? akis(etaplar, kos, enIyi.atama, ayar) : null;
  // Listedeki sırayla koşsalardı (ilk n geçerli koşucu)
  const sirali = kos.map((k, j) => j).filter(j => yarislar(kos[j]).length).slice(0, etaplar.length);
  const siraliAkis = enIyi && sirali.length === etaplar.length ? akis(etaplar, kos, sirali, ayar) : null;

  ozetCiz(sonuc, enIyiAkis, siraliAkis, hata, kos, etaplar);
  akisCiz(sonuc, etaplar, kos, hata);
  seritCiz(sonuc, kos);
  hedefCiz(sonuc, toplamKm);
}

function ozetCiz(s, enIyiA, siraliA, hata, kos, etaplar) {
  if (!s) {
    const dugme = enIyiA ? '<div class="eylem"><span>Tablodan düzeltebilirim ya da en hızlı sırayı kullanabilirim.</span><button id="enIyiUygula">En hızlı sırayı kullan</button></div>' : '';
    $('ozet').innerHTML = `<div class="etiket">${etaplar.length} etap</div><div class="dev">—</div><p class="cumle uyari">${esc(hata)}</p>${dugme}`;
    return;
  }
  const yedek = kos.map((k, j) => j).filter(j => !durum.atama.includes(j) && yarislar(kos[j]).length).map(j => adi(durum.kosucular[j], j));
  const fark = enIyiA ? s.toplam - enIyiA.toplam : 0;
  let eylem;
  if (fark > 0.5) {
    eylem = `<div class="eylem"><span>Bu sıralama en hızlısından <b>${sureYaz(fark)}</b> yavaş.</span><button id="enIyiUygula">En hızlı sırayı kullan</button></div>`;
  } else {
    const kazanc = siraliA ? siraliA.toplam - s.toplam : 0;
    eylem = `<div class="eylem tamam"><span>Bu en hızlı sıralama.${kazanc > 0.5 ? ` Koşucuları listedeki sırayla koştursaydım <b>${sureYaz(kazanc)}</b> daha geç bitirirdik.` : ''} Bir etabın koşucusunu tablodan değiştirip farkı görebilirim.</span></div>`;
  }
  $('ozet').innerHTML = `
    <div class="etiket">${kmYaz(s.km)} · ${etaplar.length} etap · tahmini toplam</div>
    <div class="dev">${sureYaz(s.toplam)}</div>
    <p class="cumle">Başlangıç <b>${saatYaz(s.satirlar[0].bas)}</b>, son koşucu yaklaşık <b>${saatYaz(s.bitis)}</b> gibi bitişte.</p>
    <div class="kutular">
      <div><b>${tempoYaz(s.toplam / s.km)}</b><span>Ortalama tempo (değişimler dahil)</span></div>
      <div><b>${saatYaz(s.bitis)}</b><span>Bitiş saati</span></div>
      <div><b>${yedek.length ? esc(yedek.join(', ')) : 'Yok'}</b><span>Yedekte kalan</span></div>
    </div>${eylem}`;
}

function akisCiz(s, etaplar, kos, hata) {
  const secenek = i => kos.map((k, j) => `<option value="${j}"${durum.atama[i] === j ? ' selected' : ''}>${esc(adi(durum.kosucular[j], j))}${yarislar(k).length ? '' : ' (süre yok)'}</option>`).join('')
    + (durum.atama[i] === -1 || durum.atama[i] === undefined ? '<option value="-1" selected>Seç</option>' : '');
  const say = {};
  durum.atama.forEach(j => { say[j] = (say[j] || 0) + 1; });
  const satirlar = etaplar.map((d, i) => {
    const r = s?.satirlar[i];
    const j = durum.atama[i];
    const cift = say[j] > 1 || j < 0 || j === undefined;
    return `<tr><td>${i + 1}</td><td>${kmYaz(d)}</td>
      <td><select data-etap="${i}" class="${cift ? 'hatali' : ''}" aria-label="${i + 1}. etabı koşan" style="border-left:4px solid ${j >= 0 ? renk(j) : 'transparent'}">${secenek(i)}</select></td>
      <td>${r ? sureYaz(r.sure) : '—'}</td><td class="gizle">${r ? tempoYaz(r.tempo) : '—'}</td>
      <td>${r ? `${saatYaz(r.bas)}<small class="gizle"> → ${saatYaz(r.bit)}</small>` : '—'}</td></tr>`;
  }).join('');
  const alt = s ? `<tfoot><tr><td></td><td>${kmYaz(s.km)}</td><td>Toplam</td><td>${sureYaz(s.toplam)}</td><td class="gizle">${tempoYaz(s.toplam / s.km)}</td><td>${saatYaz(s.bitis)}</td></tr></tfoot>` : '';
  $('akis').innerHTML = `<thead><tr><th>#</th><th>Etap</th><th>Koşan</th><th>Süre</th><th class="gizle">Tempo</th><th>Saat</th></tr></thead><tbody>${satirlar}</tbody>${alt}`;
  const devir = Number(durum.devir.replace(',', '.')) || 0;
  $('atamaUyari').hidden = !hata;
  $('atamaUyari').textContent = hata || '';
  if (!hata && devir > 0) { $('atamaUyari').hidden = false; $('atamaUyari').className = 'not'; $('atamaUyari').textContent = `Her bayrak değişimi için ${devir} saniyeyi sonraki etabın süresine ekledim; tempo değişimi saymaz.`; }
  else $('atamaUyari').className = 'not uyari';
}

function seritCiz(s, kos) {
  const svg = $('serit');
  if (!s) { svg.innerHTML = ''; svg.style.display = 'none'; return; }
  svg.style.display = '';
  const W = 640, L = 4, R = 4, Y = 10, H = 40;
  const x = t => L + (W - L - R) * t / s.toplam;
  let o = '';
  let t = 0;
  s.satirlar.forEach(r => {
    const x1 = x(t), x2 = x(t + r.sure);
    const ad = adi(durum.kosucular[r.kosucu], r.kosucu);
    o += `<rect x="${x1.toFixed(1)}" y="${Y}" width="${Math.max(1, x2 - x1 - 2).toFixed(1)}" height="${H}" rx="6" fill="${renk(r.kosucu)}"><title>${esc(`${r.etap}. etap · ${ad} · ${sureYaz(r.sure)}`)}</title></rect>`;
    const gen = x2 - x1;
    if (gen > 34) o += `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${Y + 17}" text-anchor="middle" font-size="12" font-weight="700" fill="#0d0709">${esc(ad.length * 7 > gen - 6 ? ad.slice(0, Math.max(1, Math.floor((gen - 6) / 7))) : ad)}</text>`;
    if (gen > 44) o += `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${Y + 32}" text-anchor="middle" font-size="11" fill="#0d0709">${kmYaz(r.d)}</text>`;
    t += r.sure;
  });
  // Saat çizgileri
  const adim = s.toplam > 4 * 3600 ? 3600 : s.toplam > 5400 ? 1800 : s.toplam > 1800 ? 600 : 300;
  const ilk = Math.ceil(s.satirlar[0].bas / adim) * adim;
  for (let a = ilk; a <= s.bitis; a += adim) {
    const xx = x(a - s.satirlar[0].bas);
    o += `<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${Y + H + 2}" y2="${Y + H + 8}" stroke="#c9b9a0"/>`;
    o += `<text x="${Math.min(W - 18, Math.max(18, xx)).toFixed(1)}" y="${Y + H + 22}" text-anchor="middle" font-size="11" fill="#c9b9a0">${saatYaz(a)}</text>`;
  }
  svg.innerHTML = o;
}

function hedefCiz(s, toplamKm) {
  const ham = durum.hedef.trim();
  const h = sureOku(ham);
  $('hedef').classList.toggle('hatali', ham !== '' && !(h > 0));
  const el = $('hedefSonuc');
  if (!(h > 0)) { el.innerHTML = 'Bir hedef süre yazınca ne kadar uzak olduğumu gösteriyorum.'; return; }
  const gerek = hedefTempo(h, toplamKm);
  let metin = `Gereken ortalama tempo <b>${tempoYaz(gerek)}</b>.`;
  if (s) {
    const fark = s.toplam - h;
    metin += fark <= 0
      ? `<br><span class="iyi">Tahmine göre hedefin ${sureYaz(-fark)} altında bitiriyoruz.</span>`
      : `<br><span class="kotu">Hedefe ${sureYaz(fark)} yetişmiyor; takımın her km'de ortalama ${(fark / toplamKm).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} saniye hızlanması gerekiyor.</span>`;
  }
  el.innerHTML = metin;
}

alanlariDoldur();
etaplariCiz();
kosuculariCiz();
hesapla();
