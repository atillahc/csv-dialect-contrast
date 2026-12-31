# CSV Dialect Contrast

[English](README.md)

Aynı metnin iki yorumunu çevrimdışı karşılaştırmak için küçük bir çalışma masası. Açılıştaki kurgusal örnek şöyledir.

```text
id,name;label
1,A;B
```

İki tabloda da her kayıtta iki alan vardır. Virgülle `["id", "name;label"]` ve `["1", "A;B"]`, noktalı virgülle `["id,name", "label"]` ve `["1,A", "B"]` elde edilir. [2, 3) aralığındaki virgül yalnız A'da alanları ayırır. Düzenli genişlik tek başına seçim yapmaya yetmez.

## Ekran görüntüleri

![1280 piksel genişlikte virgül ve noktalı virgül tabloları yan yana görünüyor. İlk ayrışma vurgulanmış.](screenshots/contrast-1280.png)

<details>
<summary>Dar ekran görünümü (360 px)</summary>

![360 piksel genişlikte iki tablo aynı kurgusal örneğin altında alt alta görünüyor.](screenshots/contrast-360.png)

</details>

## Kullanım

index.html, style.css, parser.js ve ui.js aynı klasörde kalsın. index.html dosyasını güncel bir tarayıcıda doğrudan `file://` üzerinden açın. Düz metin yapıştırın veya **Open file** ile dosya seçin. A ve B için ayrı ayrı virgül, noktalı virgül, sekme veya dikey çizgi seçin. Sonuçlar anında güncellenir. Tab ile denetimlere ve kaydırılabilir tablolara geçin. Ok tuşları seçimi değiştirir, Escape rehberi kapatır. **Load example** metni değiştirir, seçimleri korur.

Sunucu, bağımlılık, uzak istek veya telemetri yoktur. Uygulama veriyi kaydetmez. Kurgusal örnek kullanın. Pano geçmişi, tarayıcının oturum kurtarma özelliği ve eklentiler uygulamanın denetimi dışındadır. HTML ve formüller dahil tüm değerler metindir. Başlık ve tür tahmini, puanlama, sıralama, formül çalıştırma, dışa aktarma veya doğruluk garantisi yoktur.

## Sonuçları okuma

- Satır ve kayıt numaraları 1'den başlar. Her tablo kendi ilk kaydının alan sayısından sapmaları işaretler. İtalik *empty* boş dizeyi belirtir. Kısa kayıtlara hücre eklenmez.
- Ham [başlangıç, bitiş) aralıkları dosyanın varsa BOM işareti çıkarıldıktan sonra sıfırdan başlayan UTF-16 kod birimlerini sayar. Bitiş hariçtir. Kayıt aralığı tırnakları ve iç satır sonlarını kapsar, kaydı sonlandıran satır sonunu dışarıda bırakır. Bazı Unicode karakterleri iki birimdir.
- İlk fark, başarılı iki yorumdan yalnızca birinde alan ayıran ilk karakterdir. Kesit aynı fiziksel satırda iki yandan en fazla 12'şer Unicode kod noktası gösterir. Vurgulanan sekme ⇥ ile gösterilir. Kayıt numaraları her tabloya özgüdür. Tırnaklı alan birden fazla satıra yayılabilir.
- Hatalı yorumun tablosu tamamen gizlenir ve hata gösterilir. Karşılaştırma için iki başarılı yorum gerekir. Kaynak reddedilirse önceki metin korunur. Düzenleme veya yeniden yüklemeye kadar iki tablo da gizlenir.

## Desteklenen biçim ve sınırlar

Bilgilendirici RFC 4180 §2'den farklı olarak LF, üç alternatif ayırıcı ve Unicode desteklenir. İlk kayıt veridir. Boşluklar korunur, farklı genişlikler işaretlenir. Sondaki ayırıcı boş bir son alan oluşturur. Boş girdi sıfır kayıt, boş satır tek boş alan verir. Son satır sonu fazladan kayıt oluşturmaz.

Çift tırnak alanın tamamını çevrelemelidir. İç tırnak iki kez yazılır. Tırnak içinde ayırıcı, LF ve CRLF veridir. Ters eğik çizgiyle kaçış, yorum satırı veya tırnak onarımı yoktur. Alan ortasında tırnak, kapanıştan sonra beklenmeyen karakter, kapanmamış tırnak, tek CR, DEL ve sekme, LF, eşleşmiş CR dışındaki C0 denetim karakterleri reddedilir.

- En fazla 32.768 UTF-8 bayt. Dosyanın BOM işareti bu sınıra dahildir. Geçersiz UTF-8 reddedilir. Dosyanın CRLF ve LF dizileri düzenlemeye kadar korunur. Yapıştırılan metin alındığı biçimde denetlenir, ardından LF'ye dönüştürülür. Düzenlemede tüm satır sonları LF olur ve bayt sayısı değişebilir.
- Tırnak içindekiler dahil en fazla 200 fiziksel satır. Son satır sonu bu hesapta yeni satır başlatmaz.
- Kayıt başına en fazla 64 alan, yorum başına boş alanlar dahil 2.000 hücre. Sonuçlar kırpılmaz.

Dosyadan yalnız ilk UTF-8 BOM çıkarılır. Yapıştırılan U+FEFF metindir. İlk düzenlemeden sonra konumlar BOM içermeyen, LF kullanan editör metnine göre yeniden hesaplanır. Alan ve hücre sınırı hatasında [i, i) ilk fazla alanın başladığı noktadır. Okuma sürerken tablolar gizlenir. Düzenleme veya yeni dosya seçimi eski okuma sonucunu geçersiz kılar.

## Doğrulama

`node parser.test.js` ile 10 test grubu çalışır. Belirsizlik, alıntılama, CRLF, çiftlenmiş tırnak, boş kayıt ve alanlar, bozuk sözdizimi, Unicode, genişlikler, ham aralıklar ve sınırlar kapsanır. `python differential.py` için Node ve Python 3 gerekir. Dört ayırıcı için 100'er geçerli örneğin alan değerleri Python `csv.reader` ile karşılaştırılır. Üreteç sabit tohum ve CRLF kullanır. Okuyucuda çift tırnak, çiftleme, `QUOTE_MINIMAL`, `strict=True`, `escapechar=None` ve `skipinitialspace=False` açıkça seçilir. Bu karşılaştırma bozuk girdileri, boş fiziksel kayıtları ve konumları kapsamaz.

Windows üzerinde Node 26.13.1, Python 3.14.7 ve başsız Chrome 159 kullanıldı. [İkinci QA sonuçları](QA.md) otomasyonla dosya atama, sentetik yapıştırma, geciktirilmiş okuma, 360 ve 1280 CSS pikseli, klavye ve sayfa isteklerini kapsar. Sistem ağı, gerçek dosya seçicisi ve pano, diğer tarayıcılar, fiziksel mobil cihazlar ve ekran okuyucular doğrulanmadı.

## İlgili çalışmalar ve katkı

Bu çalışma iki elle seçilmiş ayrıştırmanın tablolarını ve ilk farklı alan sınırını gösterir. Aşağıdaki araçlarla bağımsız bir performans veya doğruluk karşılaştırması yapılmadı.

- [Tool.io Delimiter Sniffer](https://tool.io/csv/delimiter-sniffer-comma-semicolon-tab) aday istatistiklerini karşılaştırır ve belirsiz durumları belirtir. [Araç dizinindeki açıklama](https://tool.io/csv) esas alındı.
- [Dataollo](https://dataollo.com/csv-delimiter-detector) araştırma notlarına göre aday tutarlılığını ve yaygın biçim kurallarını değerlendirdiğini belirtiyor. Bu iddia bağımsız olarak doğrulanmadı.
- [Python csv.Sniffer](https://docs.python.org/3/library/csv.html#csv.Sniffer) içindeki `sniff()` örnekten sezgisel olarak tek bir Dialect alt sınıfı döndürür.
- [RFC 4180 §2](https://www.rfc-editor.org/info/rfc4180/#section-2)
- [DuckDB CSV Sniffer](https://duckdb.org/2023/10/27/csv-sniffer)
- [cmdrvl/shape](https://github.com/cmdrvl/shape)
- [CSV Content Visualizer](https://github.com/andresromeroarcas/CSV-Content-Visualizer)

Bunlar önceki çalışmalardır. Kod kopyalanmadı, benzersizlik iddiası yoktur.

Fikir, araştırma ve yönlendirme Skydive'a aittir. Uygulama ve testler Codex yardımıyla geliştirildi.
