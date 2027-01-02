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

## MP-P03 — Görsel ölçümler ve yerel JSON

### Baş yönü ve kadraj

Web Face Landmarker, kanonik yüzden gözlenen yüze giden 4×4 dönüşümü sütun sıralı verir. Öteleme son sütundadır. Demo, sol üstteki 3×3 bölümün sütun normlarını ölçek olarak çıkarır, her sütunu kendi normuna böler ve dik, sağ elli bir dönüşüm elde edildiğini denetler. Bozuk matrislerden değer üretilmez. Ayrıştırma `R = Rz(roll) × Ry(yaw) × Rx(pitch)` düzenini kullanır. `|yaw| ≈ 90°` tekilliğinde eşdeğer çözüm için roll sıfır kabul edilir. [Web paketinde matris aktarımı](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/web/vision/face_landmarker/face_landmarker.ts), [MediaPipe sütun sırası](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/framework/formats/matrix_data.proto), [MediaPipe Face Geometry koordinatları](https://developers.googleblog.com/en/mediapipe-3d-face-transform/)

Kamera uzayında +X ham görüntüde sağa, +Y yukarı, +Z kameraya doğrudur. İşaretler ve yön etiketleri kişiye göredir. Kamera görüntüsünü arayüzde aynalamak bu işaretleri değiştirmez. Canlı açılarda en kısa açı farkının %35'i ile üstel yumuşatma uygulanır. Poz veya yüz kaybolunca yumuşatma sıfırlanır. JSON ortalamaları ham açılardan dairesel olarak alınır. [Eşik ayarları](../frontend/src/dev/visual-demo/faceMeasurements.ts)

| Açı | Pozitif yön | Negatif yön | Geçici nötr aralığı |
| --- | --- | --- | --- |
| Yaw | Sola dönük | Sağa dönük | Mutlak değer 12°'nin altında |
| Pitch | Aşağı dönük | Yukarı dönük | Mutlak değer 10°'nin altında |
| Roll | Sağa eğik | Sola eğik | Mutlak değer 10°'nin altında |

**Yüz görünürlüğü**, geçerli bir nokta kümesindeki `x` ve `y` koordinatları `[0, 1]` içinde olan noktaların oranıdır. Bir yüz, noktaların en az %95'i dört kenardan %3 içerideki `[0,03; 0,97]` bölgesindeyse kadraj içinde sayılır. Bu eşikler sunum için ayarlanabilir geometri eşikleridir. Kadraj hesabı için en az üç sonlu nokta ve iki eksende sıfırdan büyük yayılım gerekir. Nokta oranı fiziksel yüz alanını veya örtülmeyi ölçmez. MediaPipe görüntü dışına taşan ya da örtülen yerler için de nokta tahmin edebilir. Poz, sanal kamera modeline, görüş açısına ve yüzün görüntüdeki yerine duyarlıdır. Ölçümler göz teması, dikkat veya duygu çıkarımı için kullanılmaz.

### Katsayılar ve performans

Tarayıcı `categoryName` alanını, RAVDESS v1 CSV'sinin `category_name` başlıklarıyla bire bir eşler. RAVDESS v2 dizileri, Python API'sinin döndürdüğü sırayı kullanır. Demo, bu sırayı varsaymak yerine adları anahtar olarak kullanır ve 52 katsayının tamamını gösterebilir. Sonlu ve `[0, 1]` içinde olan değerler kullanılır. `_neutral` tam listede ve JSON'da yer alır. Öne çıkan listede sıfırdan büyük en yüksek yedi hareket katsayısı gösterilir. [RAVDESS v1 CSV çıkarımı](../ml/src/mulakat_ml/legacy/ravdess_features.py), [RAVDESS v2 çıkarımı](../ml/src/mulakat_ml/extract.py), [MediaPipe Face Landmarker çıktıları](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker)

- **Önizleme FPS** `requestVideoFrameCallback` tarafından bildirilen sunulan kare sayaçlarının farkının, iki ölçüm arasındaki geçen süreye bölünmesiyle ölçülür. Geri dönüş yolunda tarayıcı destekliyorsa `totalVideoFrames - droppedVideoFrames` kullanılır. 30 FPS bir hedef değerdir. [Video kare geri çağrısı](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback), [Oynatma kalitesi sayacı](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/getVideoPlaybackQuality)
- **Çıkarım FPS** ilk ve son başarılı çıkarım başlangıcı arasındaki çıkarım aralıklarının sayısının süreye bölünmesidir. Model yalnızca yeni kareleri ve yaklaşık 100 ms aralıklarla işler. **Ortalama çıkarım süresi** yalnız `detectForVideo()` çağrısının `performance.now()` ile ölçülen süresidir. Model yükleme ve çizim bu süreye katılmaz.
- Arayüz için son iki saniye kullanılır ve değerler yaklaşık 250 ms'de bir yenilenir. FPS için en az 500 ms'ye yayılmış iki ölçüm, ortalama süre için en az iki çıkarım gerekir. JSON performans değerleri yalnız tamamlanan ölçüm penceresine aittir.

### JSON alanları

Model hazır olduğunda birbirini izleyen, yaklaşık beş saniyelik pencereler açılır. Süre, gerçek geçen süreyi gösterir. Kamera durdurulduğunda, yeniden başlatıldığında, değiştirildiğinde veya analiz bittiğinde arayüz ile pencere sıfırlanır. Yüz kaybı canlı yüz ölçümlerini temizler. Tamamlanmış bir pencere, bir sonraki özet hazır olana kadar açık oturumda görünür. Sonuçlar bellekte tutulur ve yalnız **JSON Kopyala** seçildiğinde kullanıcı panosuna yazılır. Kamera görüntüsü, ham yüz noktaları ve katsayılar sunucuya gönderilmez.

| Alan | Anlamı |
| --- | --- |
| `window_duration_ms` | Pencerenin gerçek süresi, ms |
| `analyzed_count` | Başarılı çıkarım yapılan kare sayısı. Yüz bulunamayan kareler dahildir. |
| `face_detected_count` | En az bir yüz noktası kümesi dönen kare sayısı |
| `valid_count` | Yüz geometrisiyle görünürlük ve kadraj hesaplanabilen kare sayısı. Boş ölçümde 0. |
| `adequately_framed_count` | Kadraj eşiğini geçen geçerli kare sayısı |
| `face_detection_ratio` | Algılanan kare sayısı / incelenen kare sayısı |
| `face_visibility_ratio` | Geçerli karelerdeki nokta görünürlük oranlarının ortalaması |
| `framing_ratio` | Kadraja uyan kare sayısı / geçerli kare sayısı |
| `mean_head_pose_deg` | `yaw`, `pitch`, `roll` için mevcut açılardan dairesel ortalama, derece |
| `mean_blendshapes` | Her özgün ad için yalnız o katsayının mevcut `[0, 1]` değerlerinin ortalaması |
| `preview_fps`, `inference_fps`, `mean_inference_ms` | Pencerenin FPS ve milisaniye cinsinden performans ölçümleri |

Oranlar `[0, 1]` aralığındadır. Ölçüm veya payda yoksa sonuç `null` olur. Aşağıdaki değerler biçimi göstermek içindir:

```json
{
  "window_duration_ms": 5001.4,
  "analyzed_count": 46,
  "face_detected_count": 41,
  "valid_count": 40,
  "adequately_framed_count": 36,
  "face_detection_ratio": 0.8913,
  "face_visibility_ratio": 0.976,
  "framing_ratio": 0.9,
  "mean_head_pose_deg": { "yaw": 5.2, "pitch": -3.1, "roll": 1.5 },
  "mean_blendshapes": { "eyeBlinkLeft": 0.12, "jawOpen": 0.07 },
  "preview_fps": 29.9,
  "inference_fps": 9.2,
  "mean_inference_ms": 15.4
}
```

Bu biçim yerel demoya aittir. `visual_metrics` tablosunda `valid_count` negatif olamaz. Tablo oturum kimliği, isteğe bağlı soru kimliği, ölçüm zamanı ve `metrics` JSONB alanı kullanır. Kare geçerliliği için burada seçilen ölçüt demo tanımıdır. Demo özeti kimlik veya ölçüm zamanı içermez ve OpenAPI sözleşmesinde görsel ölçüm gönderme uç noktası yoktur. [Veritabanı modeli](../backend/app/db/models/interviews.py), [OpenAPI sözleşmesi](../frontend/openapi.json)

Sunumdan önce fiziksel kamerayla kendi solunuza ve sağınıza dönün, yukarı ve aşağı bakacak şekilde başınızı hareket ettirin ve iki yana eğin. Yüzü önce kenara, sonra kadrajın dışına taşıyın. Yüz algılama ile kadraj durumunun ayrı değiştiğini, canlı değerlerin kayıpta temizlendiğini ve JSON'un sonraki pencerede güncellendiğini kontrol edin. **JSON Kopyala** ile metni yerel bir düzenleyicide doğrulayın. Birden fazla kamera varsa geçiş yapıp eski özetin temizlendiğini kontrol edin.
