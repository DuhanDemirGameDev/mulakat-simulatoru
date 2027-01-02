# Kurulum (Windows 10/11)

Boş bir bilgisayardan çalışan projeye kadar bütün adımlar. Komutlar PowerShell içindir. Yaklaşık 10 GB boş alan ayırın; Unity için ayrıca yer gerekir.

## 1. Programlar

| Program | Sürüm | Komut |
|---|---|---|
| Git | 2.x | `winget install Git.Git` |
| Git LFS | 3.x | `winget install GitHub.GitLFS` |
| Node.js | 26 LTS | `winget install OpenJS.NodeJS.LTS` |
| uv | 0.14 veya üzeri | `winget install astral-sh.uv` |
| Docker Desktop | güncel | `winget install Docker.DockerDesktop` |
| VS Code (isteğe bağlı) | güncel | `winget install Microsoft.VisualStudioCode` |

Kurulumdan sonra terminali kapatıp yeniden açın ve pnpm'i kurun:

```powershell
npm install -g pnpm@11.21.0
```

- **Python'u ayrıca kurmayın.** `uv`, doğru sürümü (3.13) kendisi indirir; bilgisayardaki diğer Python'lara dokunmaz.
- Docker Desktop ilk açılışta WSL 2 isteyebilir. İsterse yönetici PowerShell'de `wsl --install` çalıştırıp bilgisayarı yeniden başlatın.
- FFmpeg, CUDA, Redis veya ayrı bir PostgreSQL gerekmez.

## 2. Git kimliği ve projeyi indirme

Commit'lerin kendi hesabınıza bağlanması için Git'e **kendi** adınızı ve GitHub'ın size verdiği `noreply` adresini tanıtın. Repo herkese açık olduğundan kişisel e-postanızı kullanmayın. Adımlar: [GitHub: commit e-postasını ayarlama](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address)

```powershell
git lfs install
```
```powershell
git clone https://github.com/DuhanDemirGameDev/mulakat-simulatoru.git
```
```powershell
Set-Location mulakat-simulatoru
```

## 3. Ayar dosyası

```powershell
Copy-Item .env.example .env
```

| Değişken | Şimdi gerekli mi? | Açıklama |
|---|---|---|
| `APP_ENV` | Evet, hazır | `local`, `test` veya `production` |
| `TEST_MODE` | Evet, hazır | `true` iken anahtar gerekmez; `production` ile birlikte kullanılamaz |
| `DATABASE_URL` | Evet, hazır | Docker'daki yerel veritabanı |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Hayır | Türkçe ses denemesinde (Aşama 1) |
| `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL` | Hayır | LLM seçiminden sonra (Aşama 2) |
| `RAVDESS_DIR` | Hayır | Yalnız ML deneyleri |

`.env` repoya girmez. Anahtarları sohbette, e-postada veya ekran görüntüsünde paylaşmayın.

## 4. Ortamı denetleme

Docker Desktop'ı açın, sonra:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\check-env.ps1
```

Betik eksikleri ve çözüm komutlarını listeler, hiçbir şey kurmaz.

## 5. Çalıştırma

[README](../README.md) içindeki "Hızlı başlangıç" adımlarını izleyin. http://localhost:5173 adresinde API ve veritabanı "bağlı" görünüyorsa kurulum tamamdır.

Durdurmak için iki terminalde `Ctrl+C`, veritabanı için:

```powershell
docker compose stop
```

Veriler korunur. **Yerel veritabanını tamamen silip** baştan başlamak isterseniz: `docker compose down -v`

## 6. Unity (Aşama 1'deki D5 denemesinden önce)

1. Unity Hub: `winget install Unity.UnityHub`
2. Hub → Installs → Install Editor → **Unity 6.3 LTS (6000.3.x)**. İki bilgisayarda aynı yama sürümü kurulmalıdır; kesin sürüm proje eklendiğinde `unity/README.md` dosyasına yazılır.
3. Modüllerden **Web Build Support** seçin.

Diğer Unity sürümleri ve projeleri etkilenmez.

## 7. RAVDESS (yalnız ML deneyleri)

Veri seti repoda yoktur. [Zenodo](https://zenodo.org/records/1188976) üzerinden indirilir veya özellik tablosu ekip içinde özel olarak paylaşılır. Klasörün tam yolu `RAVDESS_DIR` ile verilir. Ayrıntı: [ml/README.md](../ml/README.md)

## 8. Tarayıcıda MediaPipe varlıkları

Face Landmarker modelini ve yerel WASM dosyalarını hazırlamak için [MP-P01 kurulumunu](mediapipe-kurulum.md) izleyin.

## Sık karşılaşılan sorunlar

| Belirti | Çözüm |
|---|---|
| `uv`, `node` veya `pnpm` tanınmıyor | Terminali kapatıp yeniden açın |
| `running scripts is disabled` | Betiği yukarıdaki gibi `-ExecutionPolicy Bypass` ile çalıştırın; `pnpm` için `pnpm.cmd` yazın |
| `failed to connect to the docker API` | Docker Desktop'ı açıp hazır olmasını bekleyin |
| Port 5433 dolu | `docker ps` ile bakın. `compose.yaml` ve `.env` içindeki portu birlikte değiştirin, değişikliği commit etmeyin |
| Veritabanı işlemleri 2 saniye gecikiyor | `.env` içindeki `DATABASE_URL` adresinde `localhost` yerine `127.0.0.1` yazın |
| Port 8000 veya 5173 dolu | Önceki terminal açık kalmıştır; orada `Ctrl+C` |
| Sayfada veritabanı "ulaşılamıyor" | `docker compose up -d --wait`, sonra "Yeniden dene" |
| `database_url Field required` | `.env` oluşturulmamış; 3. adım |
| Uçtan uca testte `Executable doesn't exist` | `pnpm --dir frontend exec playwright install chromium` |
