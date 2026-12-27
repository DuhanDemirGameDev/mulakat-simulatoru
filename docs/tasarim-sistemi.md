# Modern Indigo tasarım sistemi

Geliştirme sunucusunda [tasarım sistemi önizlemesini](http://localhost:5173/tasarim-sistemi) açın. Örnekler Türkçedir. Önizleme geliştirme derlemesinde bulunur ve üretim paketine girmez.

## Renkler

Renk değerleri [src/index.css](../frontend/src/index.css) dosyasındaki `:root` bloğunda tanımlanır. Bir palet değişikliğinde CSS değişkenlerini burada güncelleyin. `@theme inline` eşlemeleri, `bg-primary`, `text-muted-foreground` ve `border-border` gibi Tailwind sınıflarını aynı değişkenlere bağlar.

| Kullanım | CSS değişkeni | Değer |
| --- | --- | --- |
| Ana renk | `--primary` | `#4F46E5` |
| Ana renk, üzerine gelme | `--primary-hover` | `#4338CA` |
| Açık indigo | `--primary-light` | `#EEF2FF` |
| İkincil | `--secondary` | `#818CF8` |
| Vurgu | `--accent` | `#14B8A6` |
| Arka plan | `--background` | `#F8FAFC` |
| Kart yüzeyi | `--card` | `#FFFFFF` |
| Ana metin | `--foreground` | `#1E293B` |
| İkincil metin | `--muted-foreground` | `#64748B` |
| Kenarlık | `--border` | `#E2E8F0` |
| Başarı | `--success` | `#16A34A` |
| Uyarı | `--warning` | `#D97706` |
| Hata | `--error` | `#DC2626` |
| Bilgi | `--info` | `#0284C7` |

Durum metinlerinde ilgili koyu `*-foreground` rengi ile açık `*-surface` yüzeyini birlikte kullanın. İkincil ve vurgu renklerini açık yüzeyde küçük metin için kullanmayın. Paleti değiştirirken normal metin için en az 4,5:1 kontrastı ve etkileşimli öğelerin sınırları ile odak göstergeleri için en az 3:1 kontrastı kontrol edin.

## Tipografi ve yerleşim

- Açık tema kullanılır. Yerel sunulan Inter Variable, Türkçe için Latin ve Latin Extended alt kümelerini içerir. Yedekler sistem yazı tipleridir.
- Gövde metni 16 px, form etiketleri ve yardımcı metin 14 px, kısa durum etiketleri 12 px. Sayfada bir `h1`, bölüm başlıklarında sıralı `h2` ve `h3` kullanın.
- Boşluklar 4 px ölçeğindedir. Formda 8–16 px, kart içinde 20–24 px ve bölümler arasında 24 px tipik değerlerdir. Kartlar 12 px, düğmeler ve form kontrolleri 8 px yarıçap kullanır.
- Masaüstünde ilgili içerikleri yan yana gruplayın. Dar ekranda kolonları tek sütuna indirin, düğme gruplarının satır kırmasına izin verin ve yatay taşmayı kontrol edin.
- Görünen metinler, doğrulama mesajları ve erişilebilir adlar Türkçe olmalıdır.

## Bileşenler

shadcn/ui New York bileşenleri, bu projeye uyarlanmış kaynak dosyalar olarak [src/components/ui](../frontend/src/components/ui) altında tutulur.

| Bileşen | Kullanım |
| --- | --- |
| `Button` | `primary`, `secondary`, `outline`, `ghost`, `destructive`. Formu göndermek için `type="submit"` verin. Beklerken `loading` ve açıklayıcı metin kullanın. |
| `Input`, `Label` | `id` ve `htmlFor` ile bağlayın. Hatalı alanda `aria-invalid` ve hata metninin kimliğini gösteren `aria-describedby` kullanın. |
| `Card`, `Separator` | İçeriği `CardHeader` ve `CardContent` ile gruplayın. Başlık için yerel HTML başlık öğesi, anlamlı bölüm ayrımı için `Separator` kullanın. |
| `Badge`, `Alert` | Durumu metinle belirtin. Dinamik bilgilendirmede `role="status"`, acil dinamik hatada `role="alert"` kullanın. |
| `Skeleton` | Görsel yer tutucuyu, yükleme durumunu açıklayan erişilebilir metinle birlikte gösterin. |
| `Checkbox` | Etiketi `htmlFor` ile bağlayın. Kontrollü kullanımda `checked` ve `onCheckedChange` kullanın. |

Klavye odağı görünür kalmalıdır. Dekoratif Lucide simgelerine `aria-hidden="true"`, yalnız simge içeren etkileşimli öğelere anlaşılır bir erişilebilir ad verin. Durumu sadece renk veya simgeyle aktarmayın. Animasyonlar azaltılmış hareket tercihine uyar.

## Rotalar ve ortak yerleşimler

[routes.tsx](../frontend/src/router/routes.tsx) React Router rota ağacını tanımlar. [pages.ts](../frontend/src/router/pages.ts) geçici sayfa başlıklarını, açıklamalarını ve gezinme gruplarını tutar. Ana yerleşimde üst çubuk başlığı etkin rotadan alınır. Yerleşimler sayfaları `Outlet` üzerinden gösterir.

| Yerleşim | Rotalar |
| --- | --- |
| `AppLayout` | `/panel`, `/mulakat/yeni`, `/ozgecmisler`, `/mulakat/hazirlik`, `/mulakat/:id/rapor`, `/gecmis`, `/profil`, `/ayarlar` |
| `AuthLayout` | `/giris`, `/kayit` |
| `FocusedLayout` | `/mulakat/oturum/:id`, `/mulakat/:id/tamamlandi` |

Masaüstünde (1024 px ve üzeri) kenar menüsü 256 px genişlikten 72 px simge görünümüne daraltılabilir. Daha dar ekranlarda menü bir iletişim kutusunda açılır ve bağlantı seçildiğinde kapanır. Escape tuşu ve kapatma düğmesi de kullanılabilir. Profil alanındaki kullanıcı örnek veridir.

`/` servis durumunu gösterir. `/tasarim-sistemi` yalnız Vite geliştirme sunucusunda açılır. Bilinmeyen adresler Türkçe 404 sayfasına gider. Üretim sunucusunda doğrudan sayfa erişimi için istemci rotalarını `index.html` dosyasına yönlendirin. API ve statik dosya isteklerini kendi yollarından sunun.

## Giriş ve kayıt ekranları

`AuthLayout`, `/giris` ve `/kayit` için ürün kimliğini ve form kartını paylaşır. Yerel SVG içeren `AuthVisualPanel` masaüstünde genişliğin %43'ünü kullanır ve dar ekranlarda gizlenir. `AuthHeader` ve `AuthField` başlıkları, etiketleri, açıklamaları ve şifre görünürlüğü denetimlerini ortaklaştırır.

- Girişte e-posta biçimi ve şifrenin girilmiş olması denetlenir. Kayıtta ad ve soyad boş bırakılamaz, e-posta biçimi denetlenir ve şifre tekrarı eşleşmelidir. Ad alanları Türkçe karakterleri kabul eder.
- Akademik SRS ve SDD bu depoda bulunmadığından kayıt için geçici en az sekiz karakter kuralı uygulanır. Gerçek entegrasyonda hesap alanlarını ve bu kuralı sunucu sözleşmesiyle eşleştirin.
- Geliştirme demosu yalnızca örnek bilgilerle kullanılır. Geçerli giriş formu `/panel` sayfasına gider. Geçerli kayıt formu demo tamamlandı mesajını ve giriş bağlantısını gösterir. Tarayıcı kalıcı depolamasına veri yazılmaz ve API isteği yapılmaz.
- Üretim derlemesinde formlar devre dışıdır. Gerçek entegrasyonda `LoginPage` ve `RegistrationPage` gönderim işleyicilerine onaylı API sözleşmesini bağlayın ve sunucu doğrulama hatalarını ilgili alanlara aktarın.

## Ana sayfa

`DashboardPage`, karşılama ve yeni mülakat bağlantısının ardından özet kartlarını, içerik puanı grafiğini, hızlı işlemleri ve son mülakatları gösterir. Rapor bağlantıları kayıt kimliğini kullanır.

- [interviews.ts](../frontend/src/dashboard/interviews.ts) örnek kayıtları ve özet hesaplarını içerir. Sayım ve süre sadece tamamlanan mülakatlardan, ortalama yalnızca içerik puanı olan tamamlanmış mülakatlardan hesaplanır. Son mülakatlar yeniden eskiye sıralanır ve beş kayıtla sınırlıdır.
- Recharts grafiği puanlı kayıtları eskiden yeniye 0–100 ölçeğinde gösterir. Nokta ayrıntıları klavye ve işaretçiyle açılabilir. Okuyucular için tarih ve puan özeti bulunur. Tek puan tek nokta olarak, puansız durumda açıklayıcı boş durum olarak gösterilir.
- Geliştirmede `/panel` etiketlenmiş örnek veriyi, `/panel?durum=yeni` boş durumu açar. Üretimde örnek kayıtlar kullanılmaz. Boş durumda sayı ve süre sıfırdır, ortalama için “Puan yok” gösterilir ve ilk mülakata bağlantı sunulur.
- Gerçek entegrasyonda `DashboardPage` için onaylı API verisini `InterviewRecord` biçimine eşleyin. Özet kuralları, tarih sıralaması ve görünüm aynı veri kümesini kullanır.

## Özgeçmişler ve mülakat yapılandırması

`/ozgecmisler` geliştirmede yerel dosya kontrolü ve iki sentetik kayıt sunar. Dosya seçici ve sürükle-bırak, tek bir PDF veya DOCX kabul eder. Uzantı, tarayıcının bildirdiği tür (belirtilmişse), boş dosya ve geçici 5 MiB sınırı denetlenir. Bunlar kullanıcı arayüzü kontrolleridir. Sunucu gelecekte boyut, tür ve içeriği bağımsız olarak doğrulamalıdır.

- Yerel seçimde yalnız dosya adı, biçim ve boyut ekranda tutulur. Dosya içeriği okunmaz, dosya nesnesi saklanmaz ve ağ isteği yapılmaz. Yerel dosya seçimi örnek kayıt listesine veya mülakat taslağına eklenmez. Sentetik kayıtlar ayrıştırılmış belge olarak sunulmaz. Üretimde dosya seçimi ve sentetik liste yoktur.
- `/mulakat/yeni` hedef rol, isteğe bağlı en fazla 120 karakterlik ilan başlığı, sabit Türkçe dili, mod ve isteğe bağlı örnek özgeçmiş seçimi sunar. Rol seçimi teknik karar B-01'i izler (MUL_UI_05, MUL_DataSpec_02, SDD Tablo 6). Rol kimlikleri geçicidir. Mülakat türü ve zorluk düzeyi doğrulanmış seçenekler sağlandığında eklenebilir.
- Kameralı ve sesli mod mikrofon ve kamera, yalnızca sesli mod mikrofon gerektirir. Bu ekranlar cihaz izni istemez. Bu akış MUL_User_02, MUL_User_03, MUL_User_04 ve MUL_User_06 için hazırlığa temel sağlar.
- `InterviewDraftProvider` kayıtları, seçimi ve taslağı uygulama ve odaklı yerleşimler arasında bellekte tutar. Geliştirmede geçerli gönderim tipli `preparation` durumunu doldurur ve hazırlık ekranına gider. Kayıt kaldırılırsa ilgili seçim temizlenir. Yenileme geçici durumu sıfırlar. Üretimde hazırlığa gönderim devre dışıdır.
- SRS 1.2.1–1.2.3 ve 1.3.2 ile SDD'nin tam metni bu depoda bulunmaz. FE-P06 özeti ve teknik kararlar kullanılmıştır. Gerçek entegrasyonda rol kataloğunu ve dosya limitini API sözleşmesine bağlayın. MUL_User_01 ve MUL_Mode_06 için sunucu kimlik doğrulaması ve yetkilendirmesi eklenmelidir. CV işleme entegrasyonunda B-07, MUL_CV_03 ve SDD 5.4'teki sunucu ayıklama ve kullanıcı onayı kararını uygulayın.

## Mülakat hazırlığı

- `/mulakat/hazirlik` konfigürasyon özeti, hazırlık adımları, cihaz kontrolleri ve moda uygun ipuçları gösterir. Geçerli onaylanmış taslak yoksa kullanıcı yapılandırmaya yönlendirilir. “Ayarları Düzenle” mevcut taslağı korur (MUL_User_02 ve MUL_User_06).
- Kameralı modda kamera ve mikrofon ayrı düğmelerle etkinleştirilir. Yalnızca sesli modda mikrofon gerekir ve kamera istenmez. Yalnızca sesliye geçmek kamera izlerini kapatır ve diğer ayarları korur (MUL_User_03, MUL_User_04 ve FE-P07'de aktarılan SDD mod kuralları).
- İlk istekte tarayıcının varsayılan cihazı kullanılır. Erişimden sonra birden fazla uygun cihaz listelenirse seçim yapılabilir. Değişiklik önceki izleri kapatır. Reddedilen, bulunamayan, okunamayan veya bağlantısı kesilen cihazlar için Türkçe açıklama ve kullanıcı tarafından başlatılan yeniden deneme sunulur.
- Kamera aynalanmış yerel videoda gösterilir. Mikrofon göstergesi Web Audio `AnalyserNode` zaman alanı örneklerinden RMS hesaplar ve görsel bir seviyeye ölçekler. Ölçer programlı güncellenir, ekran okuyucuya her örnek duyurulmaz. Sessizlik hazır olmayı engellemez. Kaynak düğümü hoparlöre bağlanmaz.
- Durdurma, cihaz değiştirme, sayfadan ayrılma ve `pagehide` medya izlerini kapatır. Gecikmeli izin sonucu elde edilen izler, istek artık geçerli değilse hemen durdurulur. Ölçüm döngüsü, ses düğümleri, `AudioContext` ve video bağlantısı temizlenir. Hazırlıkta medya kaydedilmez, kalıcı depoya yazılmaz veya sunucuya gönderilmez.
- Geliştirme demosu çalışır mikrofonla ve kamera gerekli olduğunda çalışır kamerayla açılır. `hazirlik-demo-…` kimliği mülakat odasını açar. `DemoInterviewHandoff` yalnız kimlik, yapılandırma ve hazır olma bilgisi taşır. Hazırlıktan çıkarken cihaz izleri kapatılır ve oda kendi cihaz denetimini yapar.
- Üretimde hazırlık ve cihaz kontrolleri kapalıdır. Tam SRS/SDD belgeleri mevcut olmadığından FE-P07'de belirtilen gereksinimler esas alınmıştır. Gerçek oturum ve erişim denetimi için MUL_User_01 ve MUL_Mode_06 kapsamında kimlik doğrulaması, yetkilendirme ve sunucu entegrasyonu gerekir.

## Mülakat odası ve oturum özeti

- `/mulakat/oturum/:id` ve `/mulakat/:id/tamamlandi` odaklı yerleşimi kullanır. Oda yalnızca eşleşen ve geçerli geliştirme oturumu ile açılır. Yeni demo önceki açık oturumun yerini alır. Yenileme geçici belleği sıfırlar. Bitmiş oturumun oda adresi eldeki özete yönlendirir.
- `VirtualInterviewer`, yerel ve statik bir demo avatarıdır. B-05 (MUL_Avatar_07, MUL_Cons_04) kapsamında bu 3B'siz görünüm yalnız geliştirme içindir. Unity entegrasyonu gelecekte bu görsel alanı değiştirebilir.
- Kamera ve mikrofon oda içinde açık kullanıcı eylemleriyle yeniden alınır. Sesli mod kamerayı istemez. Cihaz kaybı ilerlemeyi duraklatır. Tekrar etkinleştirme veya sesliye geçiş mevcut soruyu korur. Sesliye geçiş kamera izlerini kapatır (MUL_User_03, MUL_User_04 ve aktarılan SDD mod kuralları).
- Beş sabit Türkçe soru elle ilerletilir. Tekrar tıklamaları 400 ms boyunca yeni bir adım oluşturmaz. Sayaç, gerekli cihazlar açıkken demo başlatıldığında kaydedilen tekdüze saatten geçen süreyi hesaplar. Cihaz kesintileri oturum süresine dahildir. Ekrandan ayrılınca cihazlar serbest bırakılır. Bitmemiş odaya dönüldüğünde cihazlar yeniden elle etkinleştirilir.
- Son sorudaki tamamlama eylemi normal sonucu, “Mülakatı Bitir” ve onay iletişim kutusu erken sonucu oluşturur. `DemoCompletion` kimlik, yapılandırma, başlangıç ve bitiş zamanları, süre, bitiş nedeni ve geçilen soru sayısını bellekte tutar. Soru ilerlemesi yanıt veya performans ölçümü değildir. Özet dashboard veya mülakat geçmişine eklenmez. Rapor bağlantısı bu oturumun bilgilerini ve analiz durumunu gösterir.
- Oda yerel önizleme ve mikrofon seviye ölçeri için FE-P07 bileşenlerini kullanır. Medya, transkript veya kişisel veri kalıcı depoya yazılmaz ve ağ üzerinden gönderilmez. Oda kapanınca izler, video bağlantısı ve Web Audio kaynağı temizlenir.
- Üretim demo sorularını veya tamamlanma durumunu göstermez ve cihaz istemez. Tam SRS/SDD mevcut olmadığından FE-P08 özeti ve depo kararları kullanılmıştır. Gerçek oturum için sunucu kimlik doğrulaması ve yetkilendirmesi (MUL_User_01, MUL_Mode_06), ardından onaylı AI soru akışı ve geri bildirim sözleşmeleri gerekir.

## Mülakat geri bildirim raporu

- `/mulakat/:id/rapor`, AppLayout içinde oturum özeti ve dört klavye erişilebilir sekme sunar. Ok tuşları sekmeler arasında hareket eder, Home ve End ilk ve son sekmeyi açar. Soru ayrıntıları yerel HTML açılır öğeleridir.
- Geliştirmede eşleşen `DemoCompletion` yalnız oturumun rolünü, modunu, dilini, tarihini, gerçek süre ve soru ilerlemesini gösterir. Normal ve erken bitiş ayrılır. Analiz verisi ve kişiselleştirilmiş öneri üretilmez. Yenileme bellek özetini sıfırlar. Bilinmeyen ve devam eden kimliklerde kurtarma bağlantıları gösterilir.
- Geçmiş örnekleri için kimlik, rol, tarih, süre, mod ve içerik puanı ana sayfanın `demoInterviews` kayıtlarından alınır. `exampleReports.ts` yalnız örnek analiz ayrıntılarını tanımlar. Puanı olmayan kayda puan atanmaz. `ornek-106` içerik, konuşma ve görsel örnekleri; `ornek-105` kamerasız örneği; `ornek-103` puansız örneği gösterir.
- İçerik ölçütleri geçici arayüz örnekleridir. Çubuklar 0–100 ölçeğinde ve sayısal etiketle gösterilir. Gösterilen örnek toplam puan, ana sayfa puanıyla aynıdır. Soru değerlendirmeleri ve öneriler sentetiktir. Bu arayüz üretim puanlama formülü tanımlamaz.
- Konuşma örneklerinde hız için transkript ve zaman, dolgu sözcüğü için transkript, duraklama için akustik sinyal kaynakları belirtilir. B-08 (MUL_Talk_14, SDD 5.8) uyarınca Türkçe dolgu sözcükleri ileride gerçek konuşma tanıma çıktısıyla doğrulanmalıdır. Mikrofon seviye ölçeri rapor girdisi değildir.
- Görsel örnekteki halka grafik Recharts kullanır ve değerler metinle de sunulur. Yüz ifadesi etiketleri RAVDESS v1 depo deneyinden alınır. Örnek yüzdeler toplamı 100'dür. Baş yönü ve kadraj geçici geometrik örneklerdir. Bu değerler duygu, psikolojik durum, kişilik veya işe uygunluk ölçmez. Yalnız sesli raporlarda görsel grafik gösterilmez. Bu yaklaşım B-02 ve K-09'daki deneysel görsel analiz çerçevesini izler (SDD 5.9 ve 6).
- Üretim paketinde örnek analiz modülü yoktur. Rapor sayfası kamera veya mikrofon istemez, kayıt oluşturmaz ve veri göndermez. Gelecekte onaylı API çıktısını `FeedbackReport` biçimine eşleyin ve raporu göstermeden önce sunucuda kimlik ve sahiplik doğrulayın (MUL_User_01, MUL_Mode_06). SRS ve SDD'nin tam metni mevcut olmadığından ölçüt ve analiz kapsamı FE-P09 özeti ile depo kararlarına dayanır.

## Mülakat geçmişi

- `/gecmis`, mevcut `demoInterviews` kayıtlarını geniş ekranda tablo, dar ekranda kart düzeniyle gösterir. Tamamlananlar ve devam eden kayıt, kendi durumlarıyla listelenir. Kayıtta bulunmayan tarih, mod, ilan başlığı veya puan türetilmez. Geçici `DemoCompletion` geçmişe eklenmez.
- Özet, ana sayfayla aynı `summarizeInterviews` işleviyle **tüm** kayıtlar üzerinden hesaplanır. Sayı ve süreye tamamlanan kayıtlar, puan ortalamasına yalnız puanlı tamamlanan kayıtlar girer. Filtreler sadece listeyi ve eşleşme sayısını değiştirir.
- Pozisyon ve varsa ilan başlığı araması, metnin çevresindeki boşlukları temizler ve Türkçe büyük-küçük harf kurallarını kullanır. Mod ve durum filtreleri birlikte uygulanabilir. Modu bilinmeyen kayıt belirli bir moda atanmaz. Filtreler sayfadan ayrılınca veya sayfa yenilenince sıfırlanır.
- Tarihsiz kayıtlar iki tarih sıralamasında da sonda kalır. Puansız kayıtlar iki puan sıralamasında da puanlılardan sonra gelir. Eşit puanlar yeniden eskiye, eşit tarihler kimliğe göre sıralanır. Ana dizi değiştirilmez.
- Tamamlanan örneklerin rapor bağlantıları ortak kimlik ve uygunluk denetimini kullanır. Puansız tamamlanan örnek, oturum bilgilerini gösterebilen bir rapora sahiptir. Devam eden örnek için rapor bağlantısı sunulmaz. Rapor ekranından geçmişe dönülebilir.
- Geliştirmede `/gecmis?durum=yeni` boş geçmişi gösterir. Filtreler eşleşme bulamadığında ayrı bir mesaj ve sıfırlama eylemi sunulur. Üretimde, gerçek geçmiş entegrasyonunun henüz açılmadığını belirten ayrı durum gösterilir. Örnek kayıtlar ve analiz verileri üretim paketine girmez.
- Tam SRS/SDD mevcut olmadığından FE-P10 özeti ve mevcut depo kararları esas alınmıştır. MUL_User_01 ve MUL_Mode_06 için gerçek geçmiş API'si, sunucu kimlik doğrulaması ve oturum/rapor sahipliği denetimi gerekir. Bu ekran depolama, kayıt değişikliği veya cihaz erişimi yapmaz.

## Profil ve ayarlar

- `/profil` örnek ad, soyad, salt okunur e-posta ve isteğe bağlı katalog pozisyonunu gösterir. Düzenleme sırasında ad ve soyad zorunludur. Kayıtta çevredeki boşluklar temizlenir ve art arda gelen boşluklar düzenlenir. İptal kayıtlı örnek değerleri geri getirir. Üst çubuk, kenar menüsü ve profil aynı geçici kimliği kullanır.
- `/ayarlar` varsayılan mülakat modu, sabit Türkçe dili ve gizlilik açıklamaları sunar. İlk durumda varsayılan mod seçili değildir. Kaydedilen mod yalnız yeni taslağa uygulanır. Mevcut taslak ve açık oturum korunur. “Varsayılan Ayarlara Dön” tercih edilen modu temizler. Tercih kaydı cihaz erişimi başlatmaz.
- `AccountDemoProvider` profil ve tercihleri gezinme boyunca bellekte tutar. Yenileme örnek profili ve varsayılanları geri yükler. Tarayıcı depolamasına yazılmaz ve hesap isteği gönderilmez. Geliştirme demosunda kamera ve mikrofon açık kullanıcı eylemiyle yerel önizleme için kullanılır. Ses ve görüntü kaydedilmez veya gönderilmez. Örnek analizler gerçek performansı göstermez.
- Üretim paketi sentetik kimliği içermez. Gerçek hesap hizmeti bağlanana kadar düzenleme ve tercih kaydı kullanılamaz. Tam SRS/SDD mevcut olmadığından profil alanları, e-posta davranışı ve başlangıçta mod seçilmemesi geçici kararlardır. Katalog ve modlar mevcut FE-P06 ve FE-P07 tanımlarını kullanır. Gelecekte kullanıcı kimliğini ve güncelleme yetkisini sunucu tarafında doğrulayın (MUL_User_01, MUL_Mode_06).
