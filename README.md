# 3D Mülakat Simülatörü

Üç boyutlu bir sanal mülakatçıyla Türkçe mülakat pratiği yapılan web tabanlı eğitim platformu. Yanıtın içeriğini, konuşma özelliklerini ve kameralı görüşmede gözlemlenebilir görsel göstergeleri ayrı ayrı değerlendirip gelişim önerileri sunar.

Gazi Üniversitesi Bilgisayar Mühendisliği bitirme projesi, 2026-2027. Geliştirenler: Duhan Demir ve Zeynep Gerçekdoğan. Danışman: Prof. Dr. Hacer Karacan.

> Sistem işe alım kararı, aday eleme, kişilik analizi veya psikolojik değerlendirme üretmez.

**Durum:** Aşama 0, geliştirme ortamı ve iskelet. Mülakat özellikleri henüz yok.

## Hızlı başlangıç (Windows)

İlk kez kuruyorsanız önce [docs/kurulum.md](docs/kurulum.md) belgesini izleyin. Programlar hazırsa proje klasöründe sırayla:

```powershell
Copy-Item .env.example .env
```
```powershell
docker compose up -d --wait
```
```powershell
uv sync --all-packages
```
```powershell
uv run --directory backend alembic upgrade head
```
```powershell
pnpm --dir frontend install --frozen-lockfile
```

Ardından API ve web için iki ayrı terminal açın:

```powershell
uv run --directory backend uvicorn app.main:app --reload --port 8000
```
```powershell
pnpm --dir frontend dev
```

- Web: http://localhost:5173 (API ve veritabanı "bağlı" görünmeli)
- API belgesi: http://localhost:8000/api/v1/docs

Hiçbir dış servis anahtarı gerekmez; `TEST_MODE=true` varsayılandır.

## Test

Uçtan uca testler için tarayıcı bir kez indirilir:

```powershell
pnpm --dir frontend exec playwright install chromium
```
```powershell
powershell -ExecutionPolicy Bypass -File scripts\test.ps1
```

Tek tek çalıştırma ve test kuralları: [docs/test.md](docs/test.md)

## Klasörler

| Klasör | İçerik |
|---|---|
| `backend/` | FastAPI sunucusu, veritabanı geçişleri, testler |
| `frontend/` | React arayüzü, birim ve uçtan uca testler |
| `ml/` | Yüz ifadesi örüntüsü deneyleri; veri seti repoda yoktur |
| `unity/` | 3D mülakat sahnesi (Aşama 1'de eklenecek) |
| `docs/` | Kurulum, mimari, test ve teknik kararlar |
| `scripts/` | Ortam denetimi ve toplu test |

## Birlikte çalışma

1. `main` dalına doğrudan commit atılmaz. Dal adları: `feat/…`, `fix/…`, `docs/…`, `ml/…`
2. Değişiklik PR ile gelir, diğer kişi inceler, CI yeşil olunca **merge commit** ile birleştirilir.
3. Herkes kendi bilgisayarından kendi Git kimliğiyle commit atar.
4. Belgelerden sapan veya sonradan alınan kararlar [docs/teknik-kararlar.md](docs/teknik-kararlar.md) dosyasına yazılır.

Repoya **eklenmez:** `.env`, anahtarlar, veri setleri, model dosyaları, ses ve kamera kayıtları, gerçek özgeçmişler, öğrenci numarası içeren belgeler.

## Lisans

Projenin lisansı henüz seçilmedi; seçilene kadar tüm haklar saklıdır. Üçüncü taraf bileşenler: [THIRD_PARTY.md](THIRD_PARTY.md)
