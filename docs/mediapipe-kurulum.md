# MP-P01 — MediaPipe ortamı ve varlık kurulumu

Doğrulama 2 Ocak 2027'de Windows üzerinde `feat/mediapipe-demo` dalında yapıldı. Başlangıçta çalışma ağacı temizdi ve dal GitHub'daki `main` ile aynı `dab2038` commit'indeydi.

## Ortam

| Araç | Doğrulanan sürüm |
| --- | --- |
| Git ve Git LFS | `2.47.0.windows.2`, `3.5.1` |
| Python ve uv | `3.13.18`, `0.14.0` |
| Node.js ve pnpm | `26.15.1`, `11.21.0` |
| Docker Desktop, Engine ve Compose | `4.56.0`, `29.1.3`, `v5.0.0-desktop.1` |
| PostgreSQL ve Alembic revizyonu | `17.12`, `0002 (head)` |
| Vite ve Playwright | `8.4.6`, `1.66.1` |
| MediaPipe (Python ve npm) | `mediapipe==1.5.0`, `@mediapipe/tasks-vision@1.5.0` |

İlk PATH denetiminde Node.js `24.14.1`, pnpm `11.25.0` ve erişilemeyen bir Python takma adı vardı. Doğrulamada kullanılan Node, pnpm ve uv sürümleri, kalıcı PATH değişikliği yapılmadan yerel `node_modules/` altında hazırlandı. Python proje ortamındaki `.venv` üzerinden çalıştı. Yerel Compose servisi mevcut konteyner üzerinden başlatıldı. Windows bağlantı gecikmesi için `.env` içindeki `DATABASE_URL` ana bilgisayarı `127.0.0.1` olarak ayarlandı. FastAPI ve Vite geliştirme sunucuları açıldı ve Playwright, arayüzde API ile veritabanının bağlı göründüğünü doğruladı.

## Kurulum

[Windows kurulumunu](kurulum.md) tamamlayın ve depo kökünde çalıştırın:

```powershell
pnpm --dir frontend install --frozen-lockfile
powershell -ExecutionPolicy Bypass -File scripts\setup-mediapipe-assets.ps1
```

Betik, kilitli paketin `vision_wasm_internal.js` ve `vision_wasm_internal.wasm` dosyalarını `frontend/public/mediapipe/wasm/` altına kopyalar. Modeli `frontend/public/mediapipe/face_landmarker.task` konumuna indirir veya mevcut dosyayı doğrular. SHA-256 değeri [RAVDESS kaynak manifestinden](../ml/configs/ravdess_sources.json) okunur. İndirme yalnızca doğrulamadan geçerse hedefe alınır. Paket güncellemesinden sonra betiği yeniden çalıştırın. Hazırlanan varlık dizini Git tarafından yok sayılır.

- Model, Google Face Landmarker `float16/1`, 3.758.596 bayt. [Sürümü sabitlenmiş model dosyası](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task)
- SHA-256 `64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff`
- Bu değer RAVDESS manifestiyle eşleşti. `RAVDESS_DIR` boştu ve karşılaştırılabilecek ayrı bir özgün yerel model bulunamadı.

## Tarayıcıda yükleme

Vite, `public/mediapipe/` dizinini geliştirme sırasında sunar ve derleme sırasında aynı adlarla `dist/mediapipe/` altına kopyalar. Paket daha sonra arayüzde kullanılacağı zaman `import.meta.env.BASE_URL` üzerinden taban yolu oluşturup `FilesetResolver.forVisionTasks()` için `mediapipe/wasm` dizinini, `baseOptions.modelAssetPath` için `mediapipe/face_landmarker.task` dosyasını verin. `forVisionTasks()` çağrısında varsayılan klasik WASM yükleyicisini kullanın. Varsayılan Vite tabanında yollar `/mediapipe/wasm` ve `/mediapipe/face_landmarker.task` olur. Yükleyici ve WASM dosyalarının adları korunur. Varlıklar uygulamayla aynı kökenden sunulur. [Google MediaPipe web kurulum kılavuzu](https://developers.google.com/edge/mediapipe/solutions/setup_web)

RAVDESS v2 çıkarımı, Python'da `VIDEO` modunda tek yüz kullanır. Her üç karede bir yüz noktalarını, ifade katsayılarını ve yüz dönüşüm matrislerini çıkarır. Aynı model ve sürüm numarası, tarayıcı ve Python çalışma zamanlarının aynı sonuçları üreteceğini garanti etmez. Tarayıcı ve Python çıktılarının karşılaştırılması, farklı tarayıcılar ve fiziksel kamera ile doğrulama açık kalır. npm paketi, MediaPipe görev API'lerinin kullanım ve performans metrikleri hakkında bir gizlilik bildirimi yayımlar. [npm paket bilgileri ve gizlilik bildirimi](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/1.5.0)

## Doğrulama sonuçları

| Kontrol | Kurulum öncesi | Kurulum sonrası |
| --- | --- | --- |
| Backend ve ML (`pytest`) | 50 geçti, 1 atlandı | — |
| Vitest (`--maxWorkers=2`) | 99 geçti, 0 atlandı | 99 geçti, 0 atlandı |
| ESLint, TypeScript, üretim derlemesi | Geçti | Geçti |
| Playwright Chromium | 7 geçti, 0 atlandı | 7 geçti, 0 atlandı |
| MediaPipe varlıkları | — | Vite geliştirme ve ön izleme sunucularında dosya özetleri doğrulandı. Chromium, harici istekler engelliyken klasik WASM yükleyicisiyle modeli açtı. |

İlk pytest çalıştırmasında varsayılan Windows geçici dizinine erişim engeli nedeniyle iki testin kurulumu başarısız oldu. `--basetemp` ile yeni bir proje içi geçici dizin kullanıldığında 50 test geçti. `RAVDESS_DIR` tanımlı olmadığı için yerel veri seti doğrulaması her iki Python çalıştırmasında da atlandı. İlk Vitest çalıştırmasında 95 test geçti ve 4 test 5 saniye zaman aşımına uğradı. Aynı testler iki işçiyle 99/99 geçti.

MediaPipe paketinin ESM dosyasına doğrudan erişimde Vite, pakette eksik olan kaynak eşlemesi için uyarı verdi. Deneysel `useModule=true` seçeneği Chromium ana iş parçacığında `ModuleFactory not set` hatası verdi. Kurulum, doğrulanmış klasik yükleyiciyi kullanır. pnpm, mevcut `openapi-typescript@7.13.0` için bakım modu uyarısı verdi.

## MP-P02 — Canlı kamera demosu

Varlıkları kurduktan sonra `pnpm --dir frontend dev` komutuyla Vite'ı başlatın ve [Görsel Analiz Demosu](http://localhost:5173/gorsel-demo) adresini açın. Kamerayı başlatıp tarayıcıdaki izni verin. Yüzünüzü kadraja alıp çıkararak durumun değiştiğini, pencereyi daraltarak noktaların önizlemeyle hizalı kaldığını doğrulayın. Birden fazla kamera varsa seçim listesini deneyin. Kamerayı durdurduğunuzda veya sayfadan ayrıldığınızda tarayıcının kamera göstergesinin söndüğünü kontrol edin.

Geliştirme sunucusu demo sayfasında `connect-src 'self'` uygular. Tarayıcı modeli ve WASM dosyalarını aynı kökenden yükler ve SDK'nın harici kullanım ölçümü bağlantısını engeller. Video kareleri, yüz noktaları ve ifade katsayıları tarayıcı içinde işlenir. [MediaPipe gizlilik bildirimi](https://developers.google.com/edge/mediapipe/solutions/privacy)
