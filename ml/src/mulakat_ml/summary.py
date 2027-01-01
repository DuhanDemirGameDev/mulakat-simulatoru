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
}
MODELS = {
    "majority": "En sık sınıf",
    "lda": "Doğrusal (LDA)",
    "random_forest": "Random Forest",
    "xgboost": "XGBoost",
}


def _table(header: list[str], rows: list[list[str]]) -> list[str]:
    lines = [header, ["---"] * len(header), *rows]
    return ["| " + " | ".join(line) + " |" for line in lines] + [""]


def _number(value: float, digits: int = 3) -> str:
    return f"{value:.{digits}f}".replace(".", ",")


def to_markdown(result: dict[str, Any]) -> str:
    data, models = result["data"], result["models"]
    test_actors = ", ".join(map(str, data["held_out_test_actors"]))
    lines = [
        f"# {result['name']}",
        "",
        "Bu dosya `mulakat_ml.experiment` tarafından üretilir; elle değiştirmeyin.",
        "",
        f"{len(data['actors'])} oyuncu, {data['videos']} video, {data['frames']} kare; kişi bazlı "
        f"5 kat doğrulama, 8 sınıf. Test oyuncuları ({test_actors}) "
        "kullanılmadı.",
        "",
        "## Karşılaştırma",
        "",
        *_table(
            [
                "Model",
                "Doğruluk (kare)",
                "Macro-F1 (kare)",
                "Katlar arası macro-F1",
                "Doğruluk (video)",
                "Macro-F1 (video)",
                "Rastgele bölmede macro-F1",
                "Çıkarım (ms/kare)",
            ],
            [
                [
                    MODELS[name],
                    _number(model["frame"]["accuracy"]),
                    _number(model["frame"]["macro_f1"]),
                    f"{_number(model['frame']['fold_macro_f1_mean'])} ± "
                    f"{_number(model['frame']['fold_macro_f1_std'])}",
                    _number(model["video"]["accuracy"]),
                    _number(model["video"]["macro_f1"]),
                    _number(model["random_split_macro_f1"]),
                    _number(model["predict_ms_per_frame"]),
                ]
                for name, model in models.items()
            ],
        ),
        "Video sonucu, videonun karelerindeki olasılıkların ortalamasıdır. Rastgele bölme aynı "
        "oyuncunun karelerini iki tarafa düşürür ve geçerli "
        "bir sonuç değildir; yalnız şişmeyi gösterir. "
        "Çıkarım süresi toplu tahminden hesaplanır.",
        "",
    ]
    if difference := result.get("comparison_xgboost_minus_random_forest"):
        lines += [
            f"XGBoost − Random Forest, oyuncu başına doğruluk farkı: {_number(difference['mean'])} "
            f"(%95 aralık {_number(difference['low'])} ile {_number(difference['high'])}).",
            "",
        ]
    for name in ("random_forest", "xgboost"):
        if name not in models:
            continue
        model, frame = models[name], models[name]["frame"]
        actors = frame["actor_accuracy"].values()
        labels = [TURKISH[label] for label in result["classes"]]
        lines += [
            f"## {MODELS[name]}",
            "",
            f"Seçilen ayar: `{model['params']}`. Oyuncu başına doğruluk "
            f"{_number(min(actors), 2)} ile {_number(max(actors), 2)} arasında.",
            "",
            *_table(
                ["Sınıf", "Precision", "Recall", "F1", "Kare"],
                [
                    [
                        TURKISH[label],
                        *(_number(values[key], 2) for key in ("precision", "recall", "f1")),
                        str(values["support"]),
                    ]
                    for label, values in frame["per_class"].items()
                ],
            ),
            "Karışıklık matrisi (satır gerçek, sütun tahmin; kare sayısı):",
            "",
            *_table(
                ["", *labels],
                [
                    [f"**{label}**", *map(str, row)]
                    for label, row in zip(labels, frame["confusion_matrix"], strict=True)
                ],
            ),
        ]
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
