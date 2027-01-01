# Teknik kararlar ve belge farkları

Teslim edilmiş akademik belgeler (SRS, SDD, SPMP, literatür taraması) buradan değiştirilmez. Belgelerle uygulama arasındaki farklar ve sonradan alınan kararlar bu dosyada izlenir; akademik belgeleri gerektiğinde ekip kendisi günceller.

**Yeni kayıt:** sıradaki numara, tarih, ilgili bölüm, karar, gerekçe, kaynak. Karar değişirse eski kayıt silinmez; "K-xx ile değişti" yazılır. "Belge" sütunu: akademik belge güncellendi mi?

## 1. Belgeler arasındaki farklar

Tarih: 26.12.2026

| No | Bulgu | İlgili bölüm | Uygulamadaki karar | Belge |
|---|---|---|---|---|
| B-01 | Hedef pozisyon SRS'de serbest metin, SDD API'sinde `roleId` | MUL_UI_05, MUL_DataSpec_02; SDD Tablo 6 | Rol katalogdan seçilir; isteğe bağlı 120 karakterlik ilan başlığı eklenir. Yetkinlikler hep katalogdan gelir | Hayır |
| B-02 | Yüz ifadesi modeli yalnız SDD'de; SRS'de kimliği yok, literatür duygu çıkarımına mesafeli | SDD 5.9, 6; Literatür 2.5 | "Deneysel ifade örüntüsü" adıyla sunulur, ayarla kapatılabilir. Uygulamaya giriş koşulu K-09'da | Hayır |
| B-03 | RAVDESS dört belgede de geçmiyor | SDD 5.9 | Kaynak, lisans ve sınırlar `ml/README.md` içinde | Hayır |
| B-04 | Görsel analiz ve test modu "düşük" öncelikli; proje farkı ve geliştirme bunlara dayanıyor | MUL_Prio_05 | İkisi de öne alındı | Hayır |
| B-05 | 3D "çekirdeği durdurmaz" deniyor, ama sahne yüklenmezse görüşme başlamıyor | MUL_Prio_04, MUL_Avatar_07 | Kullanıcı için MUL_Avatar_07 geçerli; 3D'siz mod yalnız geliştirmede (MUL_Cons_04) | Hayır |
| B-06 | Sayısal performans hedefi yok | MUL_Qual_05, MUL_Qual_06 | Bölüm 3'teki başlangıç hedefleri ölçülüp kesinleşir | Hayır |
| B-07 | SRS CV'den adı ayrıştırmak istiyor, SDD adı LLM'den önce ayıklıyor | MUL_CV_03; SDD 5.4 | Ad ve iletişim bilgisi sunucuda ayıklanır; gönderilecek metin kullanıcıya onaylatılır | Hayır |
| B-08 | Dolgu sözcüğü ölçümü, Azure'un "ıı" gibi sesleri yazmasına bağlı; Türkçe için belgelenmiş garanti bulunamadı | MUL_Talk_14; SDD 5.8 | D1 denemesinde sınanır. Yazmıyorsa yalnız "şey, yani, hani" gibi sözcükler sayılır | Hayır |
| B-09 | Pilot için etik izin ve KVKK aydınlatması planlanmamış | SPMP Görev-8 | Danışmana erken sorulur | Hayır |

## 2. Teknik kararlar

| No | Tarih | Karar | Gerekçe | SDD'den sapma |
|---|---|---|---|---|
| K-01 | 26.12.2026 | Python 3.13, `uv` ile | Paket seti 3.12'de Windows'ta çözülemedi. 3.13 ve 3.14 iki işletim sisteminde de çözüldü; 3.13 daha olgun | Yok |
| K-02 | 26.12.2026 | TypeScript 5.9 | `openapi-typescript` 7.13 yalnız TS 5'i, `typescript-eslint` 8.77 ise 6.1 altını destekliyor | Yok |
| K-03 | 26.12.2026 | Unity 6.3 LTS | [Aralık 2027'ye kadar destekli](https://unity.com/releases/unity-6/support); ara sürümler yalnız bir sonrakine kadar destekleniyor | Yok |
| K-04 | 26.12.2026 | Karakter: Microsoft Rocketbox | [MIT lisanslı](https://github.com/microsoft/Microsoft-Rocketbox), yüz blendshape'li, oturma animasyonları var. Depo Ekim 2026'da arşivlendi. Mixamo'nun ham dosyalarını public repoda paylaşmak riskli | SDD 5.7 Mixamo |
| K-05 | 26.12.2026 | Tarayıcıda 16 kHz mono WAV kaydı | FFmpeg bağımlılığını kaldırır; 2 dakika yaklaşık 3,8 MB | SDD 5.2 MediaRecorder, FFmpeg |
| K-06 | 26.12.2026 | Perde ölçümü librosa `pyin` ile; Parselmouth kullanılmaz | Parselmouth GPL-3.0; tescilli Azure SDK ile birlikte dağıtımda sorun çıkarabilir ve proje lisansını kısıtlar | Yok |
| K-07 | 26.12.2026 | Uzun işlerde `202` ve durum sorgulama | İki kişilik proje için WebSocket, Redis veya Celery gereksiz karmaşıklık | Yok |
| K-08 | 26.12.2026 | Yerel PostgreSQL portu 5433 | Bilgisayarda kurulu bir PostgreSQL ile çakışmaz | Yok |
| K-09 | 26.12.2026 | İfade modelinde yalnız kişi bazlı bölünme. Uygulamaya giriş: macro-F1 0,54 tabanını geçmek ve web kamerası denemesinde anlamlı kalmak | Aynı veride rastgele bölme doğruluğu 0,544'ten 0,647'ye şişirdi | Yok |
| K-10 | 26.12.2026 | LLM sağlayıcısı Aşama 2'de ölçümle seçilir | Şema uyumu, Türkçe kalitesi, gecikme, maliyet ve veri koşulları birlikte değerlendirilecek | Yok |
| K-11 | 26.12.2026 | Birleştirmede merge commit | İki geliştiricinin commit'leri ayrı kalır | – |
| K-12 | 01.01.2027 | SDD Tablo 7'ye ekranların kullandığı alanlar eklendi: CV dosya adı, biçimi, boyutu; ilan başlığı; soru türü ve yetkinliği; rapor güçlü yönleri; ölçüt önerisi, puanı ve sorusu | Arayüzdeki rapor, geçmiş ve CV ekranları bu alanları gösteriyor | SDD 5.13 |
| K-13 | 01.01.2027 | Profilde `display_name` yerine ad ve soyad ayrı | Profil ekranı ayrı alıyor; adı CV metninden ayıklamak da kolaylaşır | SDD 5.13 |
| K-14 | 01.01.2027 | Puan yalnız içerik ölçütlerinde, isteğe bağlı (0-100). Genel içerik puanı saklanmaz, ölçütlerden hesaplanır | Ses ve görüntü göstergeleri puan değildir; iki yerde tutulan puan tutarsız olabilir | SDD 5.13 |
| K-15 | 01.01.2027 | Erken bitirilen görüşme `IPTAL` durumunda, nedeni `phase` alanında | SDD erken biteni tamamlanmış değerlendirme olarak göstermiyor | Yok |

## 3. Başlangıç performans hedefleri

Öneridir, ölçümle kesinleşir: yanıt bitiminden sonraki sorunun sesine medyan ≤ 6 sn; kameralı modda ≥ 30 FPS; ilk 3D yükleme ≤ 20 sn; dudak-ses farkı ≤ 150 ms.

## 4. Servis koşulları

26.12.2026'da sağlayıcı sayfalarından okundu. Ücretli kullanımdan önce yeniden denetleyin.

| Servis | Koşul | Kaynak |
|---|---|---|
| Azure Speech F0 | Ayda 5 saat STT ve 500 bin karakter TTS; aynı anda 1 STT isteği, dakikada 20 TTS isteği | [Fiyat](https://azure.microsoft.com/en-us/pricing/details/speech/), [sınırlar](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits) |
| Azure Speech ücretli | Batı Avrupa: STT saati 1 $, neural TTS 1M karakter 15 $. Fiyat API'sinden okundu; SKU, hesap makinesinde teyit edilmeli | [Hesap makinesi](https://azure.microsoft.com/en-us/pricing/calculator/) |
| Azure Speech gizlilik | Gerçek zamanlı STT sesi ve TTS metni saklanmıyor | [STT](https://learn.microsoft.com/en-us/azure/ai-foundry/responsible-ai/speech-service/speech-to-text/data-privacy-security), [TTS](https://learn.microsoft.com/en-us/azure/ai-foundry/responsible-ai/speech-service/text-to-speech/data-privacy-security) |
| Azure for Students | 100 $ kredi, 12 ay, kart gerekmiyor, tam zamanlı üniversite öğrencisi | [Sayfa](https://azure.microsoft.com/en-us/free/students) |
| Claude Haiku 5.5 / Sonnet 5.6 | 1M token girdi/çıktı 0,10/0,50 $ (100 bin token altı istem) ve 2/10 $; içerik model eğitiminde kullanılmıyor | [Fiyat](https://platform.claude.com/docs/en/about-claude/pricing), [koşullar](https://www.anthropic.com/legal/commercial-terms) |
| Gemini 3.8 Flash | 1 Ocak 2027'den itibaren 1,50/7,50 $. Ücretsiz katman içeriği ürün geliştirmede kullanıyor, kişisel veri gönderilmemesini istiyor | [Fiyat](https://aistudio.google.com/docs/pricing), [koşullar](https://aistudio.google.com/docs/terms) |

## 5. Deneme sonuçları

Aşama 1'de doldurulacak: D1 Türkçe STT, D2 akustik ölçüm, D3 tarayıcıda görüntü, D4 RAVDESS temeli, D5 Unity ve MediaPipe birlikte yük.
