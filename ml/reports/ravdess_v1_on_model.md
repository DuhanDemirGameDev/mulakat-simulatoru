# ravdess_v1_on_model

Bu dosya `mulakat_ml.experiment` tarafından üretilir; elle değiştirmeyin.

20 oyuncu, 1200 video, 6000 kare; kişi bazlı 5 kat doğrulama, 8 sınıf. Test oyuncuları (11, 12, 15, 16) kullanılmadı.

## Karşılaştırma

| Özellik | Model | Doğruluk | Macro-F1 | Katlar arası macro-F1 | Örnek düzeyinde macro-F1 | Rastgele bölmede macro-F1 | Çıkarım (ms/örnek) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tek kare | En sık sınıf | 0,133 | 0,029 | 0,029 ± 0,000 | 0,029 | 0,077 | 0,000 |
| Tek kare | Doğrusal (LDA) | 0,504 | 0,486 | 0,476 ± 0,044 | 0,419 | 0,479 | 0,001 |
| Tek kare | Random Forest | 0,469 | 0,451 | 0,448 ± 0,035 | 0,400 | 0,721 | 0,068 |
| Tek kare | XGBoost | 0,509 | 0,494 | 0,484 ± 0,071 | 0,427 | 0,722 | 0,009 |
| Video özeti | En sık sınıf | 0,133 | 0,029 | 0,029 ± 0,000 | 0,029 | 0,055 | 0,000 |
| Video özeti | Doğrusal (LDA) | 0,534 | 0,529 | 0,525 ± 0,075 | 0,529 | 0,638 | 0,003 |
| Video özeti | Random Forest | 0,527 | 0,518 | 0,512 ± 0,028 | 0,518 | 0,716 | 0,307 |
| Video özeti | XGBoost | 0,527 | 0,519 | 0,512 ± 0,036 | 0,519 | 0,747 | 0,011 |

Ana sonuçlar video düzeyindedir. Örnek, kare özelliklerinde tek kare, video özetinde videodur. Rastgele bölme aynı oyuncuyu iki tarafa düşürür ve geçerli bir sonuç değildir; yalnız şişmeyi gösterir. Çıkarım süresi toplu tahminden hesaplanır. Ayarlar aynı katlarla seçildiği için sonuçlar bir miktar iyimser olabilir; yansız sonuç ayrılmış test oyuncularıyla alınacaktır.

XGBoost − Random Forest (tek kare), oyuncu başına doğruluk farkı: 0,040 (%95 aralık 0,012 ile 0,067).

XGBoost − Random Forest (video özeti), oyuncu başına doğruluk farkı: 0,001 (%95 aralık -0,022 ile 0,024).

## Random Forest (video özeti)

Seçilen ayar: `{'n_estimators': 400, 'min_samples_leaf': 1, 'max_features': 'sqrt'}`. Oyuncu başına doğruluk 0,38 ile 0,73 arasında.

| Sınıf | Precision | Recall | F1 | Video |
| --- | --- | --- | --- | --- |
| Nötr | 0,48 | 0,59 | 0,53 | 80 |
| Sakin | 0,53 | 0,62 | 0,57 | 160 |
| Mutlu | 0,77 | 0,81 | 0,79 | 160 |
| Üzgün | 0,36 | 0,34 | 0,35 | 160 |
| Kızgın | 0,56 | 0,61 | 0,58 | 160 |
| Korkmuş | 0,40 | 0,28 | 0,33 | 160 |
| Tiksinmiş | 0,63 | 0,68 | 0,65 | 160 |
| Şaşkın | 0,38 | 0,31 | 0,34 | 160 |

Karışıklık matrisi (satır gerçek, sütun tahmin; video sayısı):

|  | Nötr | Sakin | Mutlu | Üzgün | Kızgın | Korkmuş | Tiksinmiş | Şaşkın |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Nötr** | 47 | 2 | 0 | 20 | 0 | 9 | 0 | 2 |
| **Sakin** | 8 | 99 | 16 | 21 | 1 | 3 | 9 | 3 |
| **Mutlu** | 0 | 15 | 130 | 3 | 1 | 2 | 2 | 7 |
| **Üzgün** | 22 | 31 | 6 | 55 | 3 | 13 | 25 | 5 |
| **Kızgın** | 3 | 9 | 3 | 5 | 97 | 10 | 11 | 22 |
| **Korkmuş** | 6 | 11 | 9 | 17 | 28 | 45 | 7 | 37 |
| **Tiksinmiş** | 3 | 11 | 1 | 18 | 9 | 2 | 109 | 7 |
| **Şaşkın** | 8 | 10 | 4 | 14 | 34 | 29 | 11 | 50 |

## XGBoost (video özeti)

Seçilen ayar: `{'n_estimators': 300, 'max_depth': 3, 'learning_rate': 0.1, 'subsample': 0.8, 'colsample_bytree': 0.5}`. Oyuncu başına doğruluk 0,38 ile 0,77 arasında.

| Sınıf | Precision | Recall | F1 | Video |
| --- | --- | --- | --- | --- |
| Nötr | 0,50 | 0,49 | 0,49 | 80 |
| Sakin | 0,51 | 0,57 | 0,54 | 160 |
| Mutlu | 0,77 | 0,79 | 0,78 | 160 |
| Üzgün | 0,39 | 0,34 | 0,37 | 160 |
| Kızgın | 0,56 | 0,65 | 0,60 | 160 |
| Korkmuş | 0,42 | 0,33 | 0,37 | 160 |
| Tiksinmiş | 0,61 | 0,68 | 0,64 | 160 |
| Şaşkın | 0,38 | 0,34 | 0,36 | 160 |

Karışıklık matrisi (satır gerçek, sütun tahmin; video sayısı):

|  | Nötr | Sakin | Mutlu | Üzgün | Kızgın | Korkmuş | Tiksinmiş | Şaşkın |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Nötr** | 39 | 4 | 0 | 21 | 3 | 6 | 1 | 6 |
| **Sakin** | 9 | 92 | 16 | 18 | 5 | 5 | 8 | 7 |
| **Mutlu** | 0 | 19 | 126 | 1 | 1 | 2 | 3 | 8 |
| **Üzgün** | 13 | 37 | 7 | 55 | 4 | 14 | 25 | 5 |
| **Kızgın** | 4 | 7 | 1 | 2 | 104 | 10 | 11 | 21 |
| **Korkmuş** | 6 | 10 | 9 | 14 | 27 | 53 | 9 | 32 |
| **Tiksinmiş** | 3 | 4 | 2 | 19 | 10 | 3 | 109 | 10 |
| **Şaşkın** | 4 | 9 | 3 | 10 | 33 | 32 | 14 | 55 |

## Tekrarlama bilgisi

Seed 42, Python 3.13.18 (Windows), numpy 2.5.5, pandas 3.1.2, scikit-learn 1.10.0, xgboost 3.5.0. Kod: `3c2963d`. Veri özeti: `3c966471a8b8`.
