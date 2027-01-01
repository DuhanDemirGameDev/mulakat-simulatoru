"""Ön model deneyi: kişi bazlı 5 kat doğrulama ile model karşılaştırması.

Çalıştırma (RAVDESS_DIR tanımlı olmalı):
    uv run python -m mulakat_ml.experiment ml/configs/ravdess_v1_on_model.yaml

Test oyuncuları daha ilk adımda ayrılır; bu modül onlar için hiçbir sonuç üretmez.
"""

import argparse
import json
import platform
import subprocess
import time
from importlib.metadata import version
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import yaml
from sklearn.base import ClassifierMixin
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_recall_fscore_support,
)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.utils.class_weight import compute_sample_weight
from xgboost import XGBClassifier

from mulakat_ml import ravdess
from mulakat_ml.summary import to_markdown

CLASSES = ["neutral", "calm", "happy", "sad", "angry", "fearful", "disgust", "surprised"]


def development_rows(table: pd.DataFrame) -> pd.DataFrame:
    """Test oyuncularını çıkarır ve kalan satırlara sabit kat adını yazar."""
    rows = table.assign(fold=ravdess.assign_partition(table["actor"]))
    return rows[rows["fold"] != "test"].reset_index(drop=True)


def build_model(name: str, params: dict[str, Any], seed: int) -> ClassifierMixin:
    match name:
        case "majority":
            return DummyClassifier(strategy="most_frequent")
        case "lda":
            # Eşit sınıf olasılığı, nötr sınıfının azlığını dengeler.
            priors = np.full(len(CLASSES), 1 / len(CLASSES))
            lda = LinearDiscriminantAnalysis(solver="lsqr", priors=priors, **params)
            return make_pipeline(StandardScaler(), lda)
        case "random_forest":
            return RandomForestClassifier(**params, random_state=seed, n_jobs=-1)
        case "xgboost":
            return XGBClassifier(**params, random_state=seed, tree_method="hist", n_jobs=-1)
    raise ValueError(f"Bilinmeyen model: {name}")


def out_of_fold(
    rows: pd.DataFrame, folds: np.ndarray, name: str, params: dict[str, Any], seed: int
) -> tuple[np.ndarray, float]:
    """Her satırın olasılığını, o satırın katını hiç görmemiş modelden alır."""
    features = rows.drop(columns=[*ravdess.META_COLUMNS, "fold"]).to_numpy(dtype=np.float32)
    labels = rows["emotion"].map(CLASSES.index).to_numpy()
    probabilities = np.zeros((len(rows), len(CLASSES)))
    predict_seconds = 0.0
    for fold in np.unique(folds):
        held_out = folds == fold
        model = build_model(name, params, seed)
        if name in {"random_forest", "xgboost"}:
            # Nötr sınıfı diğerlerinin yarısı kadardır.
            weights = compute_sample_weight("balanced", labels[~held_out])
            model.fit(features[~held_out], labels[~held_out], sample_weight=weights)
        else:
            model.fit(features[~held_out], labels[~held_out])
        start = time.perf_counter()
        probabilities[held_out] = model.predict_proba(features[held_out])
        predict_seconds += time.perf_counter() - start
    return probabilities, 1000 * predict_seconds / len(rows)


def evaluate(rows: pd.DataFrame, probabilities: np.ndarray) -> dict[str, Any]:
    labels = rows["emotion"].map(CLASSES.index).to_numpy()
    predicted = probabilities.argmax(axis=1)
    indices = list(range(len(CLASSES)))
    precision, recall, f1, support = precision_recall_fscore_support(
        labels, predicted, labels=indices, average=None, zero_division=0
    )
    by_fold = [
        f1_score(labels[mask], predicted[mask], labels=indices, average="macro", zero_division=0)
        for mask in (rows["fold"] == fold for fold in sorted(rows["fold"].unique()))
    ]
    actors = pd.Series(labels == predicted).groupby(rows["actor"].to_numpy()).mean()
    return {
        "accuracy": accuracy_score(labels, predicted),
        "macro_f1": f1_score(labels, predicted, labels=indices, average="macro", zero_division=0),
        "fold_macro_f1": by_fold,
        "fold_macro_f1_mean": float(np.mean(by_fold)),
        "fold_macro_f1_std": float(np.std(by_fold, ddof=1)),
        "actor_accuracy": {str(actor): float(value) for actor, value in actors.items()},
        "per_class": {
            label: {
                "precision": float(precision[i]),
                "recall": float(recall[i]),
                "f1": float(f1[i]),
                "support": int(support[i]),
            }
            for i, label in enumerate(CLASSES)
        },
        "confusion_matrix": confusion_matrix(labels, predicted, labels=indices).tolist(),
    }


def per_video(rows: pd.DataFrame, probabilities: np.ndarray) -> tuple[pd.DataFrame, np.ndarray]:
    """Bir videonun karelerindeki olasılıkların ortalaması alınır."""
    grouped = pd.DataFrame(probabilities).groupby(rows["file"].to_numpy(), sort=False).mean()
    videos = rows.drop_duplicates("file").set_index("file").loc[grouped.index].reset_index()
    return videos, grouped.to_numpy()


def actor_difference(first: dict[str, Any], second: dict[str, Any], seed: int) -> dict[str, float]:
    """İki modelin oyuncu başına doğruluk farkı ve %95 bootstrap aralığı."""
    a, b = first["actor_accuracy"], second["actor_accuracy"]
    differences = np.array([a[actor] - b[actor] for actor in a])
    samples = np.random.default_rng(seed).choice(differences, (10_000, len(differences)))
    low, high = np.percentile(samples.mean(axis=1), [2.5, 97.5])
    return {"mean": float(differences.mean()), "low": float(low), "high": float(high)}


def video_stats(rows: pd.DataFrame) -> pd.DataFrame:
    """Her videoyu, karelerinin ortalama, standart sapma ve en yüksek değerleriyle özetler."""
    meta = [*ravdess.META_COLUMNS, "fold"]
    grouped = rows.groupby("file", sort=False)
    stats = grouped[rows.columns.drop(meta).tolist()].agg(["mean", "std", "max"])
    stats.columns = [f"{feature}_{statistic}" for feature, statistic in stats.columns]
    return grouped[meta].first().join(stats.fillna(0)).reset_index(drop=True)


def compare_models(rows: pd.DataFrame, config: dict[str, Any]) -> dict[str, Any]:
    seed = config["seed"]
    folds = rows["fold"].to_numpy()
    # Aynı oyuncunun iki tarafa düştüğü yanlış bölme; yalnız şişmeyi göstermek için.
    leaky_folds = np.random.default_rng(seed).permutation(folds)

    models: dict[str, Any] = {}
    for name, candidates in config["models"].items():
        trials = []
        for params in candidates:
            probabilities, milliseconds = out_of_fold(rows, folds, name, params, seed)
            video = evaluate(*per_video(rows, probabilities))
            trials.append((video, evaluate(rows, probabilities), params, milliseconds))
            print(f"{name} {params}: {video['fold_macro_f1_mean']:.3f}", flush=True)
        video, sample, params, milliseconds = max(
            trials, key=lambda trial: trial[0]["fold_macro_f1_mean"]
        )
        leaky, _ = out_of_fold(rows, leaky_folds, name, params, seed)
        models[name] = {
            "params": params,
            "trials": [
                {"params": trial[2], "fold_macro_f1_mean": trial[0]["fold_macro_f1_mean"]}
                for trial in trials
            ],
            "video": video,
            "sample_accuracy": sample["accuracy"],
            "sample_macro_f1": sample["macro_f1"],
            "random_split_macro_f1": evaluate(rows, leaky)["macro_f1"],
            "predict_ms_per_sample": milliseconds,
        }
    return models


def run(table: pd.DataFrame, config: dict[str, Any]) -> dict[str, Any]:
    rows = development_rows(table)
    tables = {"frame": lambda: rows, "video_stats": lambda: video_stats(rows)}
    return {
        "name": config["name"],
        "seed": config["seed"],
        "data": {
            "frames": len(rows),
            "videos": int(rows["file"].nunique()),
            "actors": sorted(int(actor) for actor in rows["actor"].unique()),
            "held_out_test_actors": ravdess.SPLITS["test"],
        },
        "classes": CLASSES,
        "feature_sets": {
            name: compare_models(tables[name](), config) for name in config["feature_sets"]
        },
    }


def environment() -> dict[str, Any]:
    def git(*args: str) -> str:
        return subprocess.run(  # noqa: S603
            ["git", *args],  # noqa: S607
            cwd=ravdess.ML_ROOT,
            capture_output=True,
            text=True,
            check=True,
        ).stdout.strip()

    return {
        "commit": git("rev-parse", "HEAD"),
        "uncommitted_changes": bool(git("status", "--porcelain", "--", "src", "configs", "splits")),
        "python": platform.python_version(),
        "system": platform.system(),
        "packages": {
            name: version(name)
            for name in ("mediapipe", "numpy", "pandas", "scikit-learn", "xgboost")
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="RAVDESS ön model deneyi")
    parser.add_argument("config", type=Path)
    config = yaml.safe_load(parser.parse_args().config.read_text(encoding="utf-8"))

    folder = ravdess.source_dir()
    ravdess.verify_sources(folder)
    result = run(ravdess.load_features(folder / "ravdess_features.csv"), config)
    result["xgboost_minus_random_forest"] = {
        name: actor_difference(
            models["xgboost"]["video"], models["random_forest"]["video"], result["seed"]
        )
        for name, models in result["feature_sets"].items()
    }
    result["environment"] = environment()
    result["csv_sha256"] = ravdess.SOURCES["sha256"]["ravdess_features.csv"]

    target = ravdess.ML_ROOT / "reports" / result["name"]
    target.parent.mkdir(exist_ok=True)
    target.with_suffix(".json").write_text(
        json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n"
    )
    target.with_suffix(".md").write_text(to_markdown(result), encoding="utf-8", newline="\n")
    print(f"Yazildi: {target}.json ve .md")


if __name__ == "__main__":
    main()
