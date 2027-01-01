"""Deney sonucunu okunabilir Markdown tablosuna çevirir."""

from typing import Any

TURKISH = {
    "neutral": "Nötr",
    "calm": "Sakin",
    "happy": "Mutlu",
    "sad": "Üzgün",
    "angry": "Kızgın",
    "fearful": "Korkmuş",
    "disgust": "Tiksinmiş",
    "surprised": "Şaşkın",
    "positive": "Olumlu",
    "negative": "Olumsuz",
}
MODELS = {
    "majority": "En sık sınıf",
    "lda": "Doğrusal (LDA)",
    "random_forest": "Random Forest",
    "xgboost": "XGBoost",
    "svm": "SVM",
    "ensemble": "Dört modelin ortalaması",
}

FEATURES = {"frame": "Tek kare", "video_stats": "Video özeti"}


def _table(header: list[str], rows: list[list[str]]) -> list[str]:
    lines = [header, ["---"] * len(header), *rows]
    return ["| " + " | ".join(line) + " |" for line in lines] + [""]


def _number(value: float, digits: int = 3) -> str:
    return f"{value:.{digits}f}".replace(".", ",")


def _comparison(sets: dict[str, Any]) -> list[str]:
    header = [
        "Özellik", "Model", "Doğruluk", "Macro-F1", "Katlar arası macro-F1",
        "Örnek düzeyinde macro-F1", "Rastgele bölmede macro-F1", "Çıkarım (ms/örnek)",
    ]  # fmt: skip
    rows = []
    for feature_set, models in sets.items():
        for name, model in models.items():
            video = model["video"]
            spread = (
                f"{_number(video['fold_macro_f1_mean'])} ± {_number(video['fold_macro_f1_std'])}"
            )
            rows.append(
                [
                    FEATURES[feature_set],
                    MODELS[name],
                    _number(video["accuracy"]),
                    _number(video["macro_f1"]),
                    spread,
                    _number(model["sample_macro_f1"]),
                    _number(model["random_split_macro_f1"]),
                    _number(model["predict_ms_per_sample"]),
                ]
            )
    return _table(header, rows)


def _details(name: str, sets: dict[str, Any], classes: list[str]) -> list[str]:
    """Modelin en iyi özellik kümesindeki sınıf sonuçları."""
    best = max(sets, key=lambda key: sets[key][name]["video"]["fold_macro_f1_mean"])
    model = sets[best][name]
    video = model["video"]
    actors = video["actor_accuracy"].values()
    labels = [TURKISH[label] for label in classes]
    return [
        f"## {MODELS[name]} ({FEATURES[best].lower()})",
        "",
        f"Seçilen ayar: `{model['params']}`. Oyuncu başına doğruluk "
        f"{_number(min(actors), 2)} ile {_number(max(actors), 2)} arasında.",
        "",
        *_table(
            ["Sınıf", "Precision", "Recall", "F1", "Video"],
            [
                [
                    TURKISH[label],
                    *(_number(values[key], 2) for key in ("precision", "recall", "f1")),
                    str(values["support"]),
                ]
                for label, values in video["per_class"].items()
            ],
        ),
        "Karışıklık matrisi (satır gerçek, sütun tahmin; video sayısı):",
        "",
        *_table(
            ["", *labels],
            [
                [f"**{label}**", *map(str, row)]
                for label, row in zip(labels, video["confusion_matrix"], strict=True)
            ],
        ),
    ]


def to_markdown(result: dict[str, Any]) -> str:
    data, sets = result["data"], result["feature_sets"]
    test_actors = ", ".join(map(str, data["held_out_test_actors"]))
    lines = [
        f"# {result['name']}",
        "",
        "Bu dosya `mulakat_ml.experiment` tarafından üretilir; elle değiştirmeyin.",
        "",
        f"{len(data['actors'])} oyuncu, {data['videos']} video, {data['frames']} kare; kişi bazlı "
        f"5 kat doğrulama, 8 sınıf. Test oyuncuları ({test_actors}) kullanılmadı.",
        "",
        "## Karşılaştırma",
        "",
        *_comparison(sets),
        "Ana sonuçlar video düzeyindedir. Örnek, kare özelliklerinde tek kare, video özetinde "
        "videodur. Rastgele bölme aynı oyuncuyu iki tarafa düşürür ve geçerli bir sonuç değildir; "
        "yalnız şişmeyi gösterir. Çıkarım süresi toplu tahminden hesaplanır. Ayarlar aynı "
        "katlarla seçildiği için sonuçlar bir miktar iyimser olabilir; yansız sonuç ayrılmış "
        "test oyuncularıyla alınacaktır.",
        "",
    ]
    for feature_set, difference in result.get("xgboost_minus_random_forest", {}).items():
        lines += [
            f"XGBoost − Random Forest ({FEATURES[feature_set].lower()}), oyuncu başına doğruluk "
            f"farkı: {_number(difference['mean'])} (%95 aralık {_number(difference['low'])} ile "
            f"{_number(difference['high'])}).",
            "",
        ]
    first = next(iter(sets.values()))
    for name in ("random_forest", "xgboost"):
        if name in first:
            lines += _details(name, sets, result["classes"])
    environment = result.get("environment")
    if environment:
        dirty = " ve commit edilmemiş değişiklikler" if environment["uncommitted_changes"] else ""
        packages = ", ".join(f"{name} {value}" for name, value in environment["packages"].items())
        lines += [
            "## Tekrarlama bilgisi",
            "",
            f"Seed {result['seed']}, Python {environment['python']} ({environment['system']}), "
            f"{packages}. Kod: `{environment['commit'][:7]}`{dirty}. "
            f"Veri özeti: `{result['csv_sha256'][:12]}`.",
            "",
        ]
    return "\n".join(lines).rstrip() + "\n"


def to_markdown_v2(result: dict[str, Any]) -> str:
    data, environment = result["data"], result.get("environment")
    test_actors = ", ".join(map(str, data["held_out_test_actors"]))
    variants = {
        "raw": "Düzeltmesiz",
        "person": "Kişiye göre düzeltilmiş",
        "person_limited": f"Kişi yalnız {result['calibration_videos']} kayıttan tanınınca",
    }
    lines = [
        f"# {result['name']}",
        "",
        "Bu dosya `mulakat_ml.experiment_v2` tarafından üretilir; elle değiştirmeyin.",
        "",
        f"{len(data['actors'])} oyuncu, {data['videos']} video, video başına {data['features']} "
        f"özellik; kişi bazlı 5 kat doğrulama. Test oyuncuları ({test_actors}) kullanılmadı.",
        "",
        "## 8 sınıf: macro-F1 (doğruluk)",
        "",
        *_table(
            ["Model", *variants.values()],
            [
                [
                    MODELS[model],
                    *(
                        f"{_number(result['comparison'][key][model]['macro_f1'])} "
                        f"({_number(result['comparison'][key][model]['accuracy'])})"
                        for key in variants
                    ),
                ]
                for model in result["comparison"]["raw"]
            ],
        ),
        "Düzeltme, kişinin kayıtlarının ortalama ve yayılımını kullanır, etiketini kullanmaz. "
        "İkinci sütun kişinin bütün kayıtlarını, üçüncüsü rastgele seçilen ve puanlanmayan az sayıda "
        "kaydını görür; gerçek kullanıma daha yakın olan üçüncüsüdür.",
        "",
        f"Denetim: etiketler karıştırılınca doğrusal modelin macro-F1 değeri "
        f"{_number(result['shuffled_label_macro_f1'])} (şans düzeyi yaklaşık 0,125).",
        "",
        "## Sınıf sayısının etkisi: macro-F1 (doğruluk)",
        "",
        *_table(
            ["Sınıflar", *(MODELS[model] for model in result["comparison"]["raw"]), "En sık sınıf"],
            [
                [
                    name,
                    *(
                        f"{_number(model['macro_f1'])} ({_number(model['accuracy'])})"
                        for model in group["models"].values()
                    ),
                    _number(group["models"]["ensemble"]["majority_accuracy"]),
                ]
                for name, group in result["class_sets"].items()
            ],
        ),
        "Özellik ve yöntem aynı oyuncularla seçildiği için sonuçlar bir miktar iyimser olabilir; "
        "yansız sonuç ayrılmış test oyuncularıyla alınacaktır.",
        "",
    ]
    for name, group in result["class_sets"].items():
        best = group["models"]["ensemble"]
        actors = best["actor_accuracy"].values()
        labels = [TURKISH[label] for label in group["classes"]]
        lines += [
            f"## {name}: dört modelin ortalaması",
            "",
            f"Katlar arası macro-F1 sapması {_number(best['fold_macro_f1_std'])}; oyuncu başına "
            f"doğruluk {_number(min(actors), 2)} ile {_number(max(actors), 2)} arasında.",
            "",
            *_table(
                ["Gerçek \\ Tahmin", *labels, "Precision", "Recall", "F1"],
                [
                    [
                        f"**{label}**",
                        *map(str, row),
                        *(_number(values[key], 2) for key in ("precision", "recall", "f1")),
                    ]
                    for label, row, values in zip(
                        labels, best["confusion_matrix"], best["per_class"].values(), strict=True
                    )
                ],
            ),
        ]
    if environment:
        packages = ", ".join(f"{name} {value}" for name, value in environment["packages"].items())
        lines += [
            f"Seed {result['seed']}, Python {environment['python']} ({environment['system']}), "
            f"{packages}. Kod: `{environment['commit'][:7]}`.",
            "",
        ]
    return "\n".join(lines).rstrip() + "\n"
