# Mimari

Hedef yapı. **Aşama 0'da yalnız React → FastAPI → PostgreSQL bağlantısı vardır**; diğer parçalar kendi aşamalarında eklenir.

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

## API sözleşmesi

FastAPI'nin OpenAPI çıktısı `frontend/openapi.json` dosyasına, oradan TypeScript tiplerine dönüştürülür. API değişince ikisini de yenileyip commit edin; CI farkı yakalar.

```powershell
uv run --directory backend python -m app.export_openapi
```
```powershell
pnpm --dir frontend run api:types
```

## Veritabanı değişikliği

1. SQLAlchemy modelini değiştirin ve `backend/alembic/env.py` içinde içe aktarıldığından emin olun.
2. `uv run --directory backend alembic revision --autogenerate -m "kisa_aciklama"`
3. Üretilen dosyayı gözden geçirin, `alembic upgrade head` ile uygulayın. Birleştirilmiş geçiş dosyaları değiştirilmez; yenisi eklenir.
