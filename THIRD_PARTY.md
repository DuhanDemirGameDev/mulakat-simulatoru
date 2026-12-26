# Üçüncü taraf bileşenler

Doğrudan kullanılan başlıca bileşenler. Kesin sürümler `uv.lock` ve `frontend/pnpm-lock.yaml` dosyalarındadır. Son denetim: 26.12.2026.

| Bileşen | Lisans | Kullanım |
|---|---|---|
| FastAPI, SQLAlchemy, Alembic, Pydantic | MIT | Sunucu |
| Uvicorn | BSD-3-Clause | Sunucu |
| psycopg | LGPL-3.0 | PostgreSQL sürücüsü, değiştirilmeden kullanılır |
| Azure Speech SDK | Microsoft yazılım lisansı (tescilli) | Türkçe STT/TTS |
| librosa | ISC | Akustik analiz |
| scikit-learn | BSD-3-Clause | ML |
| XGBoost | Apache-2.0 | ML |
| MediaPipe ve Face Landmarker modeli | Apache-2.0 | Yüz özellikleri; model dosyası repoda değil |
| React, Vite, Vitest, Tailwind CSS | MIT | Arayüz |
| Playwright, TypeScript | Apache-2.0 | Test ve derleme |
| PostgreSQL | PostgreSQL License | Veritabanı |

**Veri seti:** RAVDESS, CC BY-NC-SA 4.0. Repoda dağıtılmaz; kaynak gösterimi `ml/README.md` içindedir.

**Planlanan:** Microsoft Rocketbox karakteri, MIT. Eklendiğinde lisans metni dosyaların yanına konur.
