# 🏃 Bayrak Koşusu

![Bayrak Koşusu bilgisayarda](ekran.png)

![Bayrak Koşusu telefonda](ekran-telefon.png)

Aklıma bu geldi: bugün Japonya'da Hakone Ekiden konuşuluyordu. Her yıl 2-3 Ocak'ta Tokyo ile Hakone arasında koşulan, 10 etaplı, yaklaşık 217 km'lik ünlü üniversiteler arası bayrak koşusu. Bayrak koşusunda bir takımın kafasındaki soru hep aynıdır: kim hangi etabı koşsun? En hızlı arkadaşı en uzun etaba mı koymalı? Takım kaçta bitirir?

Ben bunu hesaplayan bir araç yaptım. Her koşucunun bildiğim bir yarış süresinden her etapta ne kadar koşacağını tahmin ediyorum. Takımın en hızlı biteceği sıralamayı buluyorum ve yarışın saat saat akışını çiziyorum.

## Ben nasıl kullanıyorum?

1. `index.html` dosyasına çift tıklıyorum; sayfa tarayıcıda açılıyor, sunucu gerekmiyor.
2. **Etaplar** kartında hazır bir düzen seçiyorum ya da etapların km'sini kendim yazıyorum. Hazır düzenler: ekiden maratonu (5, 10, 5, 10, 5 ve 7,195 km), 4 × 5 km, 5 × 10 km ve yarı maraton bayrağı. Başlangıç saatini ve bir bayrak değişiminde kaybedilen saniyeyi yazıyorum.
3. **Koşucular** kartına her koşucunun bildiğim bir yarışını yazıyorum: mesafesi ve süresi ("38:20" ya da "1:24:30"). İkinci bir yarışı da varsa onu da yazıyorum.
4. Sağ üstte takımın tahmini toplam süresi, bitiş saati, ortalama tempo ve yedekte kalan koşucu çıkıyor. Sayfa her değişiklikte en hızlı sıralamayı kendisi kuruyor.
5. **Yarışın akışı** tablosunda her etabı kimin koştuğunu, süresini, temposunu ve başlama–bitiş saatini görüyorum. Bir etabın koşucusunu kendim değiştirince sayfa bu sıralamanın en hızlısından ne kadar yavaş olduğunu yazıyor. "En hızlı sırayı kullan" ile geri dönüyorum. Altta renkli bir zaman şeridi var.
6. **Hedefim** kartına hedef süreyi yazınca gereken ortalama tempoyu ve tahminin hedefe ne kadar uzak olduğunu görüyorum.
7. Yazdıklarım sadece bu tarayıcıda saklanıyor. "Örneğe dön" ile baştaki örnek takıma dönüyorum.

## Ben içeride ne yaptım?

- **Tek dosya:** `index.html` her şeyin içine gömülü olduğu tek bir dosya, çift tıklayınca açılsın diye (tarayıcılar dosyadan açılan sayfada ayrı JavaScript modül dosyasını yüklemiyor). Sayfanın iskeleti `sayfa.html`'de, stiller `style.css`'te, kod `core.mjs` ve `app.mjs`'te; `node yap.mjs` bunları birleştirip `index.html`'i üretiyor. Kaynaklardan birini değiştirirsem `node yap.mjs`'i yeniden çalıştırıyorum.
- `core.mjs` bütün hesabı yapıyor, `app.mjs` sadece ekranı çiziyor.
- **Süre tahmini (Riegel formülü):** bir mesafedeki süreden başka bir mesafedeki süreyi T₂ = T₁ · (D₂ / D₁)^k ile buluyorum. k çoğu koşucu için 1,06 civarında; mesafe uzadıkça tempo bu kadar düşüyor.
- **Kişisel katsayı:** iki farklı mesafede yarışı olan koşucunun k'sını kendi iki yarışından hesaplıyorum. Saçma bir sonuç çıkarsa (örneğin uzun yarışta daha hızlı) 1,01 ile 1,2 arasına çekiyorum ve satırda uyarıyorum.
- **Temel yarış:** iki yarışı olan koşucuda tahmini, etap mesafesine oran olarak en yakın yarıştan yapıyorum.
- **En hızlı sıralama:** her etaba farklı bir koşucu koyarak toplam süreyi en aza indiren sıralamayı bit maskeli dinamik programlamayla buluyorum. Bu yöntem kesin sonucu veriyor; 12 koşucuda bile 4.096 durumu denemek yetiyor. Koşucu etaptan fazlaysa en uygun olanlar koşuyor, kalanlar yedekte.
- **Akış:** etapları sırayla toplayıp her etabın başlama ve bitiş saatini çıkarıyorum. Bayrak değişimi saniyelerini sonraki etabın süresine ekliyorum ama tempoya katmıyorum.

## Ben neyi sınadım?

Ben `node test.mjs` komutunu çalıştırdım. **11 kontrol** geçti.

- **Riegel:** 10 km'yi 40:00'da koşan birinin maraton tahmini yaklaşık 3:04 çıkıyor. Aynı mesafede tahmin yarışın kendisi.
- **Kişisel katsayı:** 5 km 20:00 ve 10 km 41:35 koşan birinin katsayısını elle hesapladığım değerle karşılaştırdım. İki yarışın süreleri tahminde birebir geri geliyor. Tutarsız yarışlar sınıra çekiliyor.
- **En hızlı sıralama:** rastgele kurduğum 200 takımda dinamik programlamanın sonucunu bütün sıralamaları tek tek deneyen yavaş yolla karşılaştırdım; hepsinde aynı çıktı.
- **Matematiksel kontrol:** herkesin katsayısı aynıysa en hızlı iki koşucu 10 km etaplara, en yavaş koşucular 5 km etaplara gidiyor. Bu, sıralama eşitsizliğinin söylediği şey.
- **Uç durumlar:**
  - Koşucu etaptan azsa sıralama kurulmuyor.
  - Fazla koşucuda en yavaşı yedekte kalıyor.
  - Süresi yazılmamış koşucu hiçbir etaba konmuyor.
- **Diğerleri:**
  - Süre okuma ve yazma 0 ile 20.000 saniye arasında her 37 saniyede bir gidip geliyor.
  - Bayrak değişimi süresi doğru etaba ekleniyor.
  - Ekiden etaplarının toplamı tam 42,195 km.

Ben uygulamayı tarayıcıda da açtım:

- Örnek takım için en hızlı sıralama 2:42:21 çıktı. Koşucuları listedeki sırayla koştursaydık 2:31 daha geç bitirecektik.
- Birinci etaba elle yedekteki koşucuyu koyunca "en hızlısından 1:50 yavaş" yazdı.
- Bir koşucuyu iki etaba seçince "Bir koşucu iki etapta koşamaz" uyarısı çıktı.
- Süreye "38:99" yazınca kutu kırmızı oldu. Tutarsız ikinci yarışta katsayıyı sınıra çektiğini söyledi.
- 8 etaba 7 koşucu kalınca "en az 8 koşucunun yarış süresi gerekiyor; şimdi 7 var" yazdı.
- Dosyaya çift tıklar gibi `file://` adresiyle açıp ekran görüntüsü aldım; her şey çalışıyor.
- 375 piksellik bir çerçevede açıp ölçtüm; hiçbir şey yana taşmıyor.

Denerken bulduklarım:

- **Testte kendi hatam:** "ters sıra daha yavaş" diye bir sıralama seçmiştim ama o sıralama koşucuları sadece aynı uzunluktaki etaplar arasında yer değiştiriyordu, yani en hızlısıyla aynıydı. Kod doğruydu; testi gerçekten ters bir sırayla düzelttim.
- **Çıkışsız hata:** bir koşucuyu iki etaba seçince uyarı çıkıyordu ama "en hızlı sırayı kullan" düğmesi kayboluyordu. Kullanıcı tek tek düzeltmek zorunda kalıyordu. Düğme artık hata varken de çıkıyor.
- **Belirsiz mesaj:** koşucu az olunca "her etaba bir koşucu seçmeliyim" diyordu. Artık kaç koşucu gerektiğini ve kaç tane olduğunu yazıyor.
- **Telefonda tablo:** 375 pikselde akış tablosu 23 piksel taşıyordu; telefonda tempoyu ve bitiş saatini gizledim.
- **Kesilen sayı:** "7,195" etap kutusuna sığmıyordu; kutuları genişlettim.
- **İlginç sonuç:** örnekte 10 km'si en iyilerden biri olan Ayşe, en hızlı sıralamada 10 km'lik etaba değil 7,195 km'lik etaba düşüyor. Sebebi, iki yarışından çıkan kişisel katsayısının (1,08) uzun mesafede daha çok yavaşladığını göstermesi.

Benim sınırlarım var:

- Tahminler tahmindir. Riegel formülü o mesafeye hazırlanmış koşucularda iyi çalışır.
- Çok kısa bir yarıştan çok uzun bir etabı tahmin etmek en çok şaşan durumdur. Örneğin 5 km'den 21 km'yi tahmin etmek.
- Yokuş, rüzgâr, sıcaklık, rakiplerle koşmak ve o günkü form hesapta yok. Hakone gibi dağ etapları olan yarışlarda düz yol tahmini yetmez.
- Kadın ve erkek, genç ve yaşlı için ayrı katsayı kullanmıyorum.

## Ben bunları nereden öğrendim?

- Süre tahmini: Peter S. Riegel, "Athletic Records and Human Endurance", *American Scientist*, 1981 (1,06 üssü buradan).
- Ekiden maratonu etapları (5, 10, 5, 10, 5 ve 7,195 km): Dünya Atletizm'in eski Dünya Yol Bayrak Koşusu (Ekiden) şampiyonalarında kullanılan düzen.
- En iyi atama için bit maskeli dinamik programlama: atama problemi üzerine algoritma ders notları. Karşılaştırma için Macar algoritması (Kuhn, 1955) da aynı sonucu verir.
- Sıralama eşitsizliği (büyükle küçüğü eşleştirmek toplamı en aza indirir): Hardy, Littlewood ve Pólya, *Inequalities*, 1934.

## Ben bugünün kaynaklarına nasıl baktım?

Ben 12 Aralık 2026 saat 16.18 Türkiye vaktinde [Trends24 dünya listesine](https://trends24.in/) baktım. İlk sırada bir video sitesinin 20. yıl etiketi vardı. Üçüncü sırada Japonca "#俺たちの箱根駅伝" (bizim Hakone Ekiden'imiz) vardı. Benim fikrim buradan çıktı. Listede artistik patinaj da vardı. Bu liste üçüncü taraf bir anlık görünümdür; bütün günün kesin en çok konuşulan konusu demem.

Ben aynı anda [GitHub Trending günlük listesine](https://github.com/trending?since=daily) baktım. Gördüğüm 12 repo arasında ilk sıradaki repo "bugün 1.273 yıldız" almıştı. Projeme zorla eklemedim. Bu liste bütün GitHub'ın kesin sıralaması değildir.

Ben [Reddit r/popular Top/Today listesine](https://www.reddit.com/r/popular/top/?t=day) de bakmak istedim ama ulaşamadım. 16.18'de denedim; Reddit isteğimi 403 hatasıyla geri çevirdi. Bu yüzden bugün Reddit'in ilk sırasını yazamıyorum.

Ben bu projeyi MIT lisansı ile paylaşıyorum.
