# ML deneyleri

Amaç, MediaPipe'ın ürettiği sayısal yüz özelliklerinden **gözlemlenebilir ifade örüntülerini** sınıflandırmak. Çıktı duygu, stres, dürüstlük veya işe uygunluk ölçümü değildir.

## Veri: RAVDESS v1

- 24 oyuncu, 1.440 sessiz konuşma videosu, video başına 5 kare; 7.195 satır × 52 ifade katsayısı. Actor_16'nın iki videosunda toplam 5 kare okunamamıştır.
- Kaynak klasör **salt okunurdur**. Hiçbir betik oraya yazmaz; yeni çıktılar `ml/data/` altına gider ve repoya girmez.
- `configs/ravdess_sources.json`, kullanılan dosyaların SHA-256 özetlerini tutar. Dosya değişmişse deney başlamaz.
- `src/mulakat_ml/legacy/ravdess_features.py`, v1 tablosunu üreten özgün betiktir ve değiştirilmez.

## Bölünme

`splits/ravdess_actors.json`: 4 test oyuncusu ve 4'er kişilik 5 kat, her birinde eşit sayıda kadın ve erkek. Aynı kişi iki tarafta olamaz. Test oyuncuları yalnız son değerlendirmede kullanılır.

Bu dosyadan önce yapılan ilk keşif ölçümü 24 oyuncunun tamamını kullanmıştı (kişi bazlı 6 kat, 8 sınıf, doğrusal sınıflandırıcı: doğruluk 0,544, macro-F1 0,539). Bu değer yalnız başlangıç noktasıdır; Aşama 1'de bu paketle yeniden üretilecektir.

## Sınırlar

Oyuncular rol yapıyor, İngilizce konuşuyor ve stüdyoda çekilmiş. Sonuçlar gerçek mülakat adaylarına doğrudan genellenemez.

## Lisans ve kaynak

RAVDESS, CC BY-NC-SA 4.0 ile sunulur; videolar, kareler ve özellik tablosu bu public repoya eklenmez.

> Livingstone SR, Russo FA (2018). The Ryerson Audio-Visual Database of Emotional Speech and Song (RAVDESS): A dynamic, multimodal set of facial and vocal expressions in North American English. PLoS ONE 13(5): e0196391. https://doi.org/10.1371/journal.pone.0196391
