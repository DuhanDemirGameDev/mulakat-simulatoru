# Test

| Katman | Komut | Gereken |
|---|---|---|
| Backend ve ML | `uv run pytest` | Docker veritabanı |
| Veritabanı olmadan | `uv run pytest -m "not integration"` | – |
| Python lint | `uv run ruff check .` | – |
| Frontend birim | `pnpm --dir frontend run test` | – |
| Frontend lint / derleme | `pnpm --dir frontend run lint` / `run build` | – |
| Uçtan uca | `pnpm --dir frontend run e2e` | Docker, Playwright tarayıcısı |
| Hepsi | `powershell -ExecutionPolicy Bypass -File scripts\test.ps1` | Yukarıdakilerin tümü |

## Kurallar

- Entegrasyon testleri geçici bir veritabanı açıp siler; geliştirme verisini değiştirmez.
- Uçtan uca testler ayrı portlarda (8100, 5174) çalışır, açık geliştirme sunucularını etkilemez.
- Testlerde gerçek kişisel veri ve gerçek servis anahtarı kullanılmaz (`MUL_DataIntegrity_04`, `MUL_Sec_10`).
- SRS gereksinimi doğrulayan Python testi `@pytest.mark.mul("MUL_...")` ile, frontend testi adında kimlikle işaretlenir.
- `RAVDESS_DIR` ortam değişkeni tanımlıysa ML testleri yerel veri setinin kayıtlı sürümle aynı olduğunu da denetler; tanımlı değilse bu test atlanır.
