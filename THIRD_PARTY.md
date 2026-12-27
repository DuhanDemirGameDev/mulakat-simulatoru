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
| React, React Router, Vite, Vitest, Tailwind CSS | MIT | Arayüz |
| Recharts | MIT | Mülakat içerik puanı grafiği |
| shadcn/ui, Radix UI, class-variance-authority, clsx, tailwind-merge | MIT | Arayüz bileşenleri ve sınıf yönetimi |
| Lucide React | ISC | Arayüz simgeleri |
| Inter Variable (Fontsource) | OFL-1.1 | Yerel arayüz yazı tipi |
| Playwright, TypeScript | Apache-2.0 | Test ve derleme |
| PostgreSQL | PostgreSQL License | Veritabanı |

**Veri seti:** RAVDESS, CC BY-NC-SA 4.0. Repoda dağıtılmaz; kaynak gösterimi `ml/README.md` içindedir.

**Planlanan:** Microsoft Rocketbox karakteri, MIT. Eklendiğinde lisans metni dosyaların yanına konur.

## shadcn/ui

Uyarlanan kaynak: [shadcn/ui New York](https://ui.shadcn.com/).

```text
MIT License

Copyright (c) 2023 shadcn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
