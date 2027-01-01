# ML deneyleri

Amaç, MediaPipe'ın ürettiği sayısal yüz özelliklerinden **gözlemlenebilir ifade örüntülerini** sınıflandırmak. Çıktı duygu, stres, dürüstlük veya işe uygunluk ölçümü değildir.

## Veri: RAVDESS v1

- 24 oyuncu, 1.440 sessiz konuşma videosu, video başına 5 kare; 7.195 satır × 52 ifade katsayısı. Actor_16'nın iki videosunda toplam 5 kare okunamamıştır.
- Kaynak klasör **salt okunurdur**. Hiçbir betik oraya yazmaz; yeni çıktılar `ml/data/` altına gider ve repoya girmez.
- `configs/ravdess_sources.json`, kullanılan dosyaların SHA-256 özetlerini tutar. Dosya değişmişse deney başlamaz.
- `src/mulakat_ml/legacy/ravdess_features.py`, v1 tablosunu üreten özgün betiktir ve değiştirilmez.

## Bölünme

`splits/ravdess_actors.json`: 4 test oyuncusu ve 4'er kişilik 5 kat, her birinde eşit sayıda kadın ve erkek. Aynı kişi iki tarafta olamaz. Test oyuncuları yalnız son değerlendirmede kullanılır.

## Deneyi çalıştırma

```powershell
$env:RAVDESS_DIR = "C:\tam\yol\RAVDESS"
```
```powershell
uv run python -m mulakat_ml.experiment ml/configs/ravdess_v1_on_model.yaml
```

Birkaç dakika sürer ve `ml/reports/` altına JSON ile okunabilir bir özet yazar. Aynı kod, ayar ve paketlerle aynı bilgisayarda aynı sonucu verir; yalnız süre ölçümleri değişir. Son sonuç: [reports/ravdess_v1_on_model.md](reports/ravdess_v1_on_model.md)

### v2

Önce videolardan özellik çıkarılır (8 süreçle birkaç dakika, yaklaşık 300 MB, `ml/data/` altına), sonra deney çalışır:

```powershell
uv run python -m mulakat_ml.extract
```
```powershell
uv run python -m mulakat_ml.experiment_v2 ml/configs/ravdess_v2.yaml
```

Video klasörü gerekir; yalnız CSV ile v2 çalışmaz. Son sonuç: [reports/ravdess_v2.md](reports/ravdess_v2.md)

### Eski ölçüm

Bu dosyalardan önceki keşif ölçümü (doğrusal model, doğruluk 0,544, macro-F1 0,539) test oyuncuları dahil 24 kişiyle yapılmıştı; karşılaştırmada kullanılmaz.

## Sınırlar

Oyuncular rol yapıyor, İngilizce konuşuyor ve stüdyoda çekilmiş. Sonuçlar gerçek mülakat adaylarına doğrudan genellenemez.

## Lisans ve kaynak

RAVDESS, CC BY-NC-SA 4.0 ile sunulur; videolar, kareler ve özellik tablosu bu public repoya eklenmez.

> Livingstone SR, Russo FA (2018). The Ryerson Audio-Visual Database of Emotional Speech and Song (RAVDESS): A dynamic, multimodal set of facial and vocal expressions in North American English. PLoS ONE 13(5): e0196391. https://doi.org/10.1371/journal.pone.0196391
