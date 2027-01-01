"""Hat, küçük sentetik veriyle sınanır; RAVDESS gerekmez."""

import numpy as np
import pandas as pd
import pytest

from mulakat_ml import experiment, ravdess
from mulakat_ml.summary import to_markdown

CONFIG = {
    "name": "deneme",
    "seed": 1,
    "models": {
        "majority": [{}],
        "random_forest": [{"n_estimators": 5}, {"n_estimators": 20}],
        "xgboost": [{"n_estimators": 5, "max_depth": 2}],
    },
}


@pytest.fixture(scope="module")
def table() -> pd.DataFrame:
    """24 oyuncu × 8 sınıf × 1 video × 5 kare; sınıf bilgisi ilk özelliklerde."""
    random = np.random.default_rng(0)
    records = []
    for actor in range(1, 25):
        for index, emotion in enumerate(experiment.CLASSES):
            for frame in range(5):
                meta = dict.fromkeys(ravdess.META_COLUMNS, "01") | {
                    "file": f"{actor}-{emotion}",
                    "actor": actor,
                    "emotion": emotion,
                    "frame": frame,
                }
                values = random.normal(size=10) + 3 * (np.arange(10) == index)
                records.append(meta | {f"b{i}": value for i, value in enumerate(values)})
    return pd.DataFrame(records)


@pytest.fixture(scope="module")
def result(table: pd.DataFrame) -> dict:
    return experiment.run(table, CONFIG)


def test_test_actors_never_enter_the_experiment(table: pd.DataFrame, result: dict) -> None:
    test_actors = ravdess.SPLITS["test"]
    assert not set(experiment.development_rows(table)["actor"]) & set(test_actors)

    # Test oyuncularının verisi bozulsa bile hiçbir sonuç değişmemeli.
    changed = table.copy()
    changed.loc[changed["actor"].isin(test_actors), "b0"] = 1e6
    again = experiment.run(changed, CONFIG)
    for name, model in result["models"].items():
        assert again["models"][name]["frame"] == model["frame"]
        assert again["models"][name]["video"] == model["video"]


def test_predictions_come_from_models_that_did_not_see_the_actor(
    table: pd.DataFrame, monkeypatch: pytest.MonkeyPatch
) -> None:
    rows = experiment.development_rows(table)
    rows["b9"] = rows["actor"].astype(float)
    seen: list[tuple[set, set]] = []

    class Spy:
        def fit(self, features, labels, **_):
            self.actors = set(features[:, -1])

        def predict_proba(self, features):
            seen.append((self.actors, set(features[:, -1])))
            return np.zeros((len(features), 8))

    monkeypatch.setattr(experiment, "build_model", lambda *_: Spy())
    experiment.out_of_fold(rows, rows["fold"].to_numpy(), "lda", {}, 1)
    assert len(seen) == 5
    assert all(not train & held_out for train, held_out in seen)


def test_metrics_cover_every_development_row(result: dict) -> None:
    for model in result["models"].values():
        assert np.sum(model["frame"]["confusion_matrix"]) == 20 * 8 * 5
        assert np.sum(model["video"]["confusion_matrix"]) == 20 * 8
    assert result["models"]["random_forest"]["frame"]["macro_f1"] > 0.5
    assert result["models"]["majority"]["frame"]["accuracy"] == pytest.approx(1 / 8)


def test_best_validation_setting_is_selected(result: dict) -> None:
    model = result["models"]["random_forest"]
    best = max(model["trials"], key=lambda trial: trial["fold_macro_f1_mean"])
    assert model["params"] == best["params"]


def test_video_result_averages_frame_probabilities() -> None:
    rows = pd.DataFrame({"file": ["a", "a", "b"], "emotion": ["calm", "calm", "sad"]})
    videos, probabilities = experiment.per_video(rows, np.array([[1.0, 0], [0, 1], [0.2, 0.8]]))
    assert list(videos["file"]) == ["a", "b"]
    assert probabilities.tolist() == [[0.5, 0.5], [0.2, 0.8]]


def test_report_lists_models_and_untouched_test_actors(result: dict) -> None:
    text = to_markdown(result)
    assert "Random Forest" in text and "XGBoost" in text
    assert "(11, 12, 15, 16) kullanılmadı" in text
