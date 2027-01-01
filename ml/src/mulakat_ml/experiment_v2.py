"""v2 deneyi: kişiye göre düzeltilmiş özelliklerle kişi bazlı 5 kat doğrulama.

Çalıştırma (önce mulakat_ml.extract çalışmış olmalı):
    uv run python -m mulakat_ml.experiment_v2 ml/configs/ravdess_v2.yaml
"""

import argparse
import json
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import yaml
from sklearn.calibration import CalibratedClassifierCV
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, f1_score, precision_recall_fscore_support
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.utils.class_weight import compute_sample_weight
from xgboost import XGBClassifier

from mulakat_ml import ravdess
from mulakat_ml.experiment import CLASSES, environment
from mulakat_ml.extract import OUTPUT
from mulakat_ml.features import load_development, normalize_person, pick_calibration
from mulakat_ml.summary import to_markdown_v2


def fit(name: str, params: dict[str, Any], seed: int, x: np.ndarray, y: np.ndarray) -> Any:
    """Bütün modellerde sınıflara eşit ağırlık verilir."""
    if name == "lda":
        priors = np.full(len(CLASSES), 1 / len(CLASSES))
        lda = LinearDiscriminantAnalysis(solver="lsqr", priors=priors, **params)
        return make_pipeline(StandardScaler(), lda).fit(x, y)
    if name == "logistic":
        logistic = LogisticRegression(class_weight="balanced", **params)
        return make_pipeline(StandardScaler(), logistic).fit(x, y)
    if name == "svm":
        svm = make_pipeline(StandardScaler(), SVC(class_weight="balanced", **params))
        return CalibratedClassifierCV(svm, ensemble=False).fit(x, y)
    if name == "random_forest":
        model = RandomForestClassifier(random_state=seed, n_jobs=-1, **params)
    elif name == "xgboost":
        model = XGBClassifier(random_state=seed, tree_method="hist", n_jobs=-1, **params)
    else:
        raise ValueError(f"Bilinmeyen model: {name}")
    return model.fit(x, y, sample_weight=compute_sample_weight("balanced", y))


def cross_validate(
    train: np.ndarray, held_out: np.ndarray, labels: np.ndarray, folds: np.ndarray, config: dict
) -> dict[str, np.ndarray]:
    """Her model için, kişiyi görmemiş katın olasılıkları ve bütün modellerin ortalaması."""
    shape = (len(labels), len(CLASSES))
    result = {name: np.zeros(shape) for name in config["models"]}
    for fold in np.unique(folds):
        test = folds == fold
        for name, params in config["models"].items():
            model = fit(name, params, config["seed"], train[~test], labels[~test])
            result[name][test] = model.predict_proba(held_out[test])
    result["ensemble"] = np.mean(list(result.values()), axis=0)
    return result


def score(labels: np.ndarray, probabilities: np.ndarray, meta: pd.DataFrame) -> dict[str, Any]:
    predicted = probabilities.argmax(axis=1)
    indices = range(len(CLASSES))
    precision, recall, f1, support = precision_recall_fscore_support(
        labels, predicted, labels=indices, average=None, zero_division=0
    )
    by_fold = [
        f1_score(labels[mask], predicted[mask], labels=indices, average="macro", zero_division=0)
        for mask in (meta["fold"].to_numpy() == fold for fold in sorted(meta["fold"].unique()))
    ]
    correct = pd.Series(labels == predicted)
    actors = correct.groupby(meta["actor"].to_numpy()).mean()
    return {
        "accuracy": float(correct.mean()),
        "macro_f1": float(f1.mean()),
        "fold_macro_f1_std": float(np.std(by_fold, ddof=1)),
        "majority_accuracy": float(np.bincount(labels).max() / len(labels)),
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


def run(meta: pd.DataFrame, features: np.ndarray, config: dict[str, Any]) -> dict[str, Any]:
    actors, folds = meta["actor"].to_numpy(), meta["fold"].to_numpy()
    person = normalize_person(features, actors)
    labels = meta["emotion"].map(CLASSES.index).to_numpy()

    def evaluate(train: np.ndarray, held_out: np.ndarray, scored: np.ndarray) -> dict[str, Any]:
        results = cross_validate(train, held_out, labels, folds, config)
        return {
            name: score(labels[scored], values[scored], meta[scored])
            for name, values in results.items()
        }

    everything = np.ones(len(meta), dtype=bool)
    # Gerçek kullanıma yakın sınama: kişi az kayıttan tanınır, o kayıtlar puanlanmaz.
    calibration = pick_calibration(actors, config["calibration_videos"], config["seed"])
    limited = normalize_person(features, actors, calibration)
    comparison = {
        "raw": evaluate(features, features, everything),
        "person": evaluate(person, person, everything),
        "person_limited": evaluate(person, limited, ~calibration),
    }

    # Denetim: etiketler kişi içinde karıştırılınca sonuç şans düzeyine inmelidir.
    # Üreteç ortaktır; her kişide aynı sıra kullanılsaydı etiketler gerçekte karışmazdı.
    random = np.random.default_rng(config["seed"])
    shuffled = pd.Series(labels).groupby(actors).transform(random.permutation)
    control = cross_validate(
        person, person, shuffled.to_numpy(), folds, config | {"models": {"lda": {"shrinkage": 0.3}}}
    )["lda"]
    return {
        "name": config["name"],
        "seed": config["seed"],
        "calibration_videos": config["calibration_videos"],
        "data": {
            "videos": len(meta),
            "actors": sorted(int(actor) for actor in np.unique(actors)),
            "features": features.shape[1],
            "held_out_test_actors": ravdess.SPLITS["test"],
        },
        "comparison": comparison,
        "classes": CLASSES,
        "shuffled_label_macro_f1": float(
            f1_score(shuffled, control.argmax(axis=1), average="macro")
        ),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="RAVDESS v2 deneyi")
    parser.add_argument("config", type=Path)
    config = yaml.safe_load(parser.parse_args().config.read_text(encoding="utf-8"))
    result = run(*load_development(OUTPUT), config)
    result["environment"] = environment()

    target = ravdess.ML_ROOT / "reports" / result["name"]
    target.with_suffix(".json").write_text(
        json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n"
    )
    target.with_suffix(".md").write_text(to_markdown_v2(result), encoding="utf-8", newline="\n")
    print(f"Yazildi: {target}.json ve .md")


if __name__ == "__main__":
    main()
