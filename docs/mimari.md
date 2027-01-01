# Mimari

Hedef yapı. Şu anda React → FastAPI → PostgreSQL bağlantısı, veritabanı şeması ve demo verisiyle çalışan arayüz vardır; diğer parçalar kendi aşamalarında eklenir.

```
Tarayıcı: React ── köprü ── Unity Web (yalnız görüntü; ses ve cihaz React'te)
   │      └─ MediaPipe worker → yalnız sayısal özetler
   │ JSON + WAV
FastAPI (tek uygulama, modüllere ayrılmış)
   ├─ portlar: LLM, STT, TTS, e-posta → gerçek veya sahte adaptör
   └─ PostgreSQL
```

## Kurallar

1. Tarayıcı veritabanına ve dış servislere doğrudan bağlanmaz. Anahtarlar yalnız sunucudadır.
2. Ham kamera görüntüsü tarayıcıdan çıkmaz.
3. Oturumun doğru durumu sunucudadır: tek aktif soru, oturum başına tek rapor, tekrar eden isteğe aynı sonuç.
4. Uzun dış çağrılarda veritabanı kilidi tutulmaz. Dönüşte oturum durumu yeniden denetlenir.
5. LLM sayısal ölçümleri değiştiremez. Ölçülemeyen değer "değerlendirilemedi" olur.
6. Loglara kişisel veri, istek gövdesi veya bağlantı adresi yazılmaz.

## Backend düzeni

| Klasör | İçerik |
|---|---|
| `app/api/` | Uç noktalar; iş kuralı ve sorgu içermez |
| `app/core/` | Ayarlar ve ortak hata biçimi |
| `app/db/` | Bağlantı ve tablo modelleri |
| `app/modules/<ad>/` | İş kuralları (hesap, CV, oturum, rapor…); ilk kullanıldığında eklenir |
| `app/adapters/` | LLM, STT, TTS, e-posta ve sahteleri; ilk kullanıldığında eklenir |

Bütün hatalar aynı biçimde döner: `{"error": {"code": "...", "message": "...", "fields": []}}`. İş kuralı hataları için `app.core.errors.AppError` kullanılır. Arayüz `code` alanına göre davranır, `message` kullanıcıya gösterilir.

## Veritabanı şeması

13 tablo, SDD 5.13'teki tasarıma dayanır; farklar [K-12 – K-14](teknik-kararlar.md) kayıtlarındadır.

```
users ─┬─ profiles (1:1)   ├─ auth_sessions   ├─ reset_tokens
       ├─ cvs ──────────────┐ (isteğe bağlı, yalnız kendi özgeçmişi)
       └─ sessions ─────────┘── roles
            ├─ qa ─┬─ speech_metrics (yanıt başına 1)
            │      └─ visual_metrics (pencere başına; soruya bağlı olmayabilir)
            ├─ request_records (yinelenen istek)
            └─ reports (oturum başına 1) ── report_items (ölçüt; genel veya soru bazlı)
```

- Veritabanı şunları kendisi reddeder: ikinci aktif soru, ikinci rapor, başkasının özgeçmişi, başka oturumun sorusuna ölçüm, yinelenen istek, ikiden az öneri.
- Kullanıcı silinince bütün kayıtları silinir. Özgeçmiş silinince oturum kalır, bağlantısı boşalır. Silinen özgeçmişten `sessions.context` içine alınmış bilgiyi uygulama temizler.
- Ses, görüntü ve özgeçmiş dosyası saklanmaz.

## API sözleşmesi

FastAPI'nin OpenAPI çıktısı `frontend/openapi.json` dosyasına, oradan TypeScript tiplerine dönüştürülür. API değişince ikisini de yenileyip commit edin; CI farkı yakalar.

```powershell
uv run --directory backend python -m app.export_openapi
```
```powershell
pnpm --dir frontend run api:types
```

## Veritabanı değişikliği

1. `backend/app/db/models/` içindeki modeli değiştirin. Yeni model `models/__init__.py` içinde içe aktarılmalıdır.
2. `uv run --directory backend alembic revision --autogenerate -m "kisa_aciklama"`
3. Üretilen dosyayı gözden geçirin, `alembic upgrade head` ile uygulayın. Birleştirilmiş geçiş dosyaları değiştirilmez; yenisi eklenir.
