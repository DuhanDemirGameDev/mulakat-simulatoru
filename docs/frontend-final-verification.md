# FE-P12 — Ön yüz doğrulaması ve entegrasyon devri

Doğrulama tabanı `zeynep` dalındaki `c3b012e` commit’idir. FE-P01 yerel ortamı ve sağlık kontrolünü, FE-P02–03 Modern Indigo sistemini ve gezinmeyi, FE-P04–06 hesap demosunu, paneli, özgeçmişleri ve mülakat yapılandırmasını, FE-P07–08 cihaz kontrolünü, mülakat odasını ve özeti, FE-P09–11 raporu, geçmişi, profili ve ayarları kapsar.

İnceleme için [README](../README.md), [kurulum](kurulum.md), [mimari](mimari.md), [teknik kararlar](teknik-kararlar.md), [tasarım sistemi](tasarim-sistemi.md), [test kılavuzu](test.md), önceki ön yüz görevleri, yönlendirici, CI ve OpenAPI sözleşmesi kullanıldı. Akademik SRS ve SDD’nin tam metinleri yerel incelemede erişilebilir değildi. Akademik gereksinimlere tam uyum bu çalışmada doğrulanamadı.

## Rotalar ve doğrulanan akışlar

| Alan | Rotalar |
| --- | --- |
| Sağlık ve kimlik doğrulama | `/`, `/giris`, `/kayit` |
| Panel, özgeçmiş ve yapılandırma | `/panel`, `/ozgecmisler`, `/mulakat/yeni` |
| Hazırlık, oda ve özet | `/mulakat/hazirlik`, `/mulakat/oturum/:id`, `/mulakat/:id/tamamlandi` |
| Rapor ve geçmiş | `/mulakat/:id/rapor`, `/gecmis` |
| Hesap | `/profil`, `/ayarlar` |
| Ön izleme ve 404 | `/tasarim-sistemi` (yalnızca geliştirmede), `*` |

- Geliştirme demosunda giriş, panel, örnek CV seçimi, rol ve mod seçimi, cihaz kontrolü, beş soru, oturum özeti ve rapor açılışı doğrulandı. Yeni demo özeti oturum bilgilerini gösteriyor. Geçmişteki desteklenen sabit örnek kayıt, kendi ayrıntılı örnek raporunu açıyor.
- Sesli ve kameralı modlar, CV olmadan sesli prova, izin reddi, bulunamayan cihaz, yapılandırmaya dönüş ve iptal, odada geri/ileri gezinme ve erken bitirme, geçersiz bağlantılar ve boş geçmiş kontrol edildi. API erişim hatası, veritabanı kesintisi ve yeniden deneme kontrollü olarak sınandı.
- Profil adı ile gezinme çubuğu avatarı aynı geçici kimliği kullanıyor. Yeni tercih bir sonraki yeni taslağı başlatıyor. Mevcut taslak ve aktif oda kendi modlarını koruyor. Yenileme bellek içindeki demo düzenlemelerini sıfırlıyor. Hazırlıktan odaya geçişte, odadan ayrılmada ve bitirmede medya izlerinin kapandığı sentetik cihazlarla doğrulandı.
- 1440, 768, 375 ve 320 pikselde ana akış ekranlarında sayfa düzeyi yatay taşma bulunmadı. Sekiz ekran 1440 ve 375 pikselde görsel olarak kontrol edildi. Modern Indigo renkleri, Inter ve paylaşılan bileşenler gözden geçirildi.
- Alan etiketleri, başlıklar, simge düğmesi adları, durum ve hata bildirimleri, form hata odağı, klavyeyle rapor sekmeleri, mobil menü ve oda diyaloğunda Escape ile odağın geri dönmesi kontrol edildi. Odak göstergeleri ve metin renkleri tasarım belirteçleri üzerinden örneklendi. Bu pratik inceleme formal WCAG uygunluk değerlendirmesi kapsamına girmiyor.

## Üretim sınırları ve entegrasyon

Üretim derlemesi yerel Vite Preview’da Chromium ile açıldı. Demo kayıt ve giriş alanları ile hazırlığa geçiş kapalıydı. Örnek CV’ler, rapor sekmeleri, geçmiş tablosu ve hesap kaydetme kontrolleri üretimde görünmedi. Tasarım ön izlemesi 404 gösterdi. Örnek kişisel veri ve demo içerik işaretleri derlenen JavaScript’te aranıp bulunamadı. Kontrol edilen sayfalarda medya isteği, tarayıcı depolamasına yazım veya API yazma isteği gözlenmedi.

| Alan | Mevcut durum ve sonraki entegrasyon |
| --- | --- |
| Sağlık | FastAPI’nin `GET /api/v1/health` çağrısı ve PostgreSQL durum göstergesi bağlı. Vite `/api` isteklerini `API_URL` hedefine yönlendirir. Varsayılan hedef `http://127.0.0.1:8000`. Üretim dağıtımında aynı köken yönlendirmesi gerekir. |
| Kimlik ve hesap | Giriş/kayıt form doğrulaması, geçici profil ve tercihler demo kapsamında. Gerçek hesap, oturum, yetkilendirme, profil ve tercih sözleşmeleri gerekli. |
| CV ve yapılandırma | Örnek CV seçimi ve yerel taslak çalışıyor. Dosya yükleme, ayrıştırma, kişisel bilgilerin ayıklanması ve kullanıcı onayı, rol kataloğu ve kalıcı taslak için servis sözleşmeleri gerekli. |
| Hazırlık ve oda | Açık kullanıcı eylemiyle yerel cihaz ön izlemesi, ses seviyesi ve akış temizliği çalışıyor. Avatar ve sorular demo. Gerçek oturum, medya aktarımı, Unity, STT/TTS, LLM ve bilgisayarlı görü bağlantıları bekliyor. |
| Rapor, geçmiş ve panel | Oturum özeti demo akışından, ayrıntılı puanlar ve geçmiş sabit örneklerden geliyor. İş durumu, ölçüm ve kaynak verileri, rapor, geçmiş ve panel sözleşmeleri gerekli. |

OpenAPI dışa aktarımı ve TypeScript üretimi mevcut dosyaları değiştirmedi. Gelecek servisler için süre, durum, puan ve kimlik alanları bu prototipte geçici. Katalog rolü ve isteğe bağlı ilan başlığı, ayıklanan CV metninin onayı, deneysel ifade örüntüsü, 3D’siz geliştirme modu ve performans hedefleri [teknik kararlar](teknik-kararlar.md) ile izleniyor. Bu seçimler ve gerçek API veri şekilleri entegrasyon aşamasında SRS/SDD ile yeniden eşleştirilmeli.

## Bulgular ve test sonuçları

- Küçük görsel ve metin bulgusu. Sağlık ekranındaki eski aşama metni güncellendi. Renkler ve yeniden deneme düğmesi paylaşılan tasarım sistemini kullanıyor.
- Küçük test kararlılığı bulgusu. İki rapor testi önceki 4 saniyelik beklemeler yerine tembel yüklenen modülün hazır olmasını ve React’in güncellemeleri işlemesini bekliyor. Geliştirme Chromium akışında rapor açılışı ayrıca doğrulandı.
- Açık kritik veya büyük ön yüz bulgusu bulunmadı. Fiziksel cihazlar ve Chromium dışındaki tarayıcılar bu turda sınanmadı.

| Kontrol | Sonuç |
| --- | --- |
| ESLint, TypeScript, üretim derlemesi | Başarılı |
| Vitest | 11 dosyada 99 başarılı, 0 atlanan, 0 başarısız |
| Playwright Chromium | 7 başarılı, 0 atlanan, 0 başarısız. Bir mevcut sağlık testi, dört genişlikte demo akışı ve iki alternatif akış testi |
| API sözleşmesi ve `git diff --check` | Başarılı |

## Yerel çalıştırma

İlk kurulum ve gerekirse migration için [README](../README.md) ve [kurulum kılavuzu](kurulum.md) adımlarını kullanın. Önceden kurulmuş ortamda depo kökünden çalıştırın.

```powershell
docker compose up -d --wait
# Backend terminali
uv run --directory backend uvicorn app.main:app --reload --port 8000
# Ayrı ön yüz terminali
pnpm --dir frontend dev
```

`http://localhost:5173/` sağlık ekranını, `http://localhost:8000/api/v1/health` API yanıtını, `http://localhost:5173/giris` geliştirme demosunu açar. Yerel PostgreSQL portu 5433. Sunucuları kendi terminallerinde `Ctrl+C` ile ve veritabanını `docker compose stop` ile durdurun.

```powershell
pnpm --dir frontend lint
pnpm --dir frontend typecheck
pnpm --dir frontend test
pnpm --dir frontend build
# Playwright kendi ön yüz ve API süreçlerini 5174 ve 8100 portlarında açar.
pnpm --dir frontend e2e
uv run --no-sync --directory backend python -m app.export_openapi
pnpm --dir frontend run api:types
git diff --exit-code -- frontend/openapi.json frontend/src/api/schema.d.ts
git diff --check
```

Üretim davranışını tekrar görmek için `pnpm --dir frontend preview` ile `http://localhost:4173` adresini açın. Geliştirme ekran görüntülerini yeniden almak için `FE_P12_SCREENSHOTS` değerini depo dışındaki bir klasöre ayarlayıp Playwright’ı çalıştırın.

**Hazırlık değerlendirmesi.** Mevcut ön yüz prototipi bir sonraki entegrasyon aşamasına hazır. Gerçek hesap, veri ve harici servislerin entegrasyonu bekliyor.
