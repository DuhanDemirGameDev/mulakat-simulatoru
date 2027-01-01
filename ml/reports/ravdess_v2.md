# ravdess_v2

Bu dosya `mulakat_ml.experiment_v2` tarafından üretilir; elle değiştirmeyin.

20 oyuncu, 1200 video, video başına 1404 özellik; kişi bazlı 5 kat doğrulama. Test oyuncuları (11, 12, 15, 16) kullanılmadı.

## 8 sınıf: macro-F1 (doğruluk)

| Model | Düzeltmesiz | Kişiye göre düzeltilmiş | Kişi yalnız 15 kayıttan tanınınca |
| --- | --- | --- | --- |
| Random Forest | 0,602 (0,605) | 0,788 (0,790) | 0,735 (0,738) |
| XGBoost | 0,621 (0,619) | 0,814 (0,817) | 0,747 (0,751) |
| Doğrusal (LDA) | 0,647 (0,652) | 0,813 (0,813) | 0,768 (0,766) |
| Lojistik regresyon | 0,624 (0,630) | 0,809 (0,810) | 0,765 (0,764) |
| SVM | 0,582 (0,594) | 0,801 (0,805) | 0,736 (0,733) |
| Beş modelin ortalaması | 0,656 (0,662) | 0,828 (0,828) | 0,797 (0,797) |

Düzeltme, kişinin kayıtlarının ortalama ve yayılımını kullanır, etiketini kullanmaz. İkinci sütun kişinin bütün kayıtlarını, üçüncüsü rastgele seçilen ve puanlanmayan az sayıda kaydını görür; gerçek kullanıma daha yakın olan üçüncüsüdür.

Denetim: etiketler karıştırılınca doğrusal modelin macro-F1 değeri 0,122 (şans düzeyi yaklaşık 0,125).

Özellik ve yöntem aynı oyuncularla seçildiği için sonuçlar bir miktar iyimser olabilir; yansız sonuç ayrılmış test oyuncularıyla alınacaktır.

## Random Forest

Kişiye göre düzeltilmiş özellikler. Katlar arası macro-F1 sapması 0,014; oyuncu başına doğruluk 0,60 ile 0,93 arasında.

| Gerçek / tahmin | Nötr | Sakin | Mutlu | Üzgün | Kızgın | Korkmuş | Tiksinmiş | Şaşkın | Precision | Recall | F1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Nötr** | 58 | 9 | 0 | 12 | 0 | 0 | 0 | 1 | 0,84 | 0,72 | 0,78 |
| **Sakin** | 5 | 140 | 10 | 3 | 0 | 0 | 1 | 1 | 0,84 | 0,88 | 0,86 |
| **Mutlu** | 0 | 10 | 147 | 0 | 0 | 3 | 0 | 0 | 0,88 | 0,92 | 0,90 |
| **Üzgün** | 6 | 3 | 4 | 123 | 1 | 6 | 16 | 1 | 0,70 | 0,77 | 0,73 |
| **Kızgın** | 0 | 0 | 0 | 11 | 135 | 6 | 3 | 5 | 0,88 | 0,84 | 0,86 |
| **Korkmuş** | 0 | 0 | 3 | 5 | 2 | 111 | 6 | 33 | 0,69 | 0,69 | 0,69 |
| **Tiksinmiş** | 0 | 0 | 2 | 8 | 8 | 1 | 138 | 3 | 0,83 | 0,86 | 0,84 |
| **Şaşkın** | 0 | 4 | 1 | 14 | 8 | 34 | 3 | 96 | 0,69 | 0,60 | 0,64 |

## XGBoost

Kişiye göre düzeltilmiş özellikler. Katlar arası macro-F1 sapması 0,016; oyuncu başına doğruluk 0,67 ile 0,95 arasında.

| Gerçek / tahmin | Nötr | Sakin | Mutlu | Üzgün | Kızgın | Korkmuş | Tiksinmiş | Şaşkın | Precision | Recall | F1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Nötr** | 62 | 7 | 0 | 11 | 0 | 0 | 0 | 0 | 0,83 | 0,78 | 0,80 |
| **Sakin** | 6 | 145 | 6 | 1 | 2 | 0 | 0 | 0 | 0,85 | 0,91 | 0,88 |
| **Mutlu** | 0 | 8 | 149 | 0 | 0 | 2 | 0 | 1 | 0,94 | 0,93 | 0,93 |
| **Üzgün** | 6 | 5 | 1 | 120 | 3 | 8 | 15 | 2 | 0,73 | 0,75 | 0,74 |
| **Kızgın** | 0 | 1 | 0 | 7 | 145 | 3 | 2 | 2 | 0,84 | 0,91 | 0,87 |
| **Korkmuş** | 1 | 0 | 1 | 8 | 6 | 116 | 4 | 24 | 0,72 | 0,72 | 0,72 |
| **Tiksinmiş** | 0 | 1 | 0 | 12 | 7 | 0 | 138 | 2 | 0,85 | 0,86 | 0,86 |
| **Şaşkın** | 0 | 4 | 2 | 5 | 10 | 31 | 3 | 105 | 0,77 | 0,66 | 0,71 |

## Beş modelin ortalaması

Kişiye göre düzeltilmiş özellikler. Katlar arası macro-F1 sapması 0,018; oyuncu başına doğruluk 0,68 ile 0,95 arasında.

| Gerçek / tahmin | Nötr | Sakin | Mutlu | Üzgün | Kızgın | Korkmuş | Tiksinmiş | Şaşkın | Precision | Recall | F1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Nötr** | 71 | 7 | 0 | 2 | 0 | 0 | 0 | 0 | 0,78 | 0,89 | 0,83 |
| **Sakin** | 9 | 140 | 8 | 1 | 2 | 0 | 0 | 0 | 0,84 | 0,88 | 0,86 |
| **Mutlu** | 0 | 12 | 146 | 0 | 0 | 1 | 0 | 1 | 0,92 | 0,91 | 0,92 |
| **Üzgün** | 5 | 5 | 2 | 130 | 0 | 7 | 10 | 1 | 0,76 | 0,81 | 0,79 |
| **Kızgın** | 0 | 1 | 0 | 10 | 141 | 4 | 2 | 2 | 0,89 | 0,88 | 0,88 |
| **Korkmuş** | 4 | 0 | 1 | 10 | 4 | 112 | 5 | 24 | 0,75 | 0,70 | 0,72 |
| **Tiksinmiş** | 0 | 0 | 0 | 12 | 3 | 0 | 142 | 3 | 0,87 | 0,89 | 0,88 |
| **Şaşkın** | 2 | 1 | 2 | 5 | 9 | 25 | 4 | 112 | 0,78 | 0,70 | 0,74 |

Seed 42, Python 3.13.18 (Windows), mediapipe 1.5.0, numpy 2.5.5, pandas 3.1.2, scikit-learn 1.10.0, xgboost 3.5.0. Kod: `830894d`.
