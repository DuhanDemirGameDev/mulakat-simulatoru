import numpy as np
import pandas as pd
import pytest
from scipy.spatial.transform import Rotation

from mulakat_ml import experiment_v2, features, ravdess
from mulakat_ml.summary import to_markdown_v2

RNG = np.random.default_rng(0)


def transform(angles: list[float]) -> np.ndarray:
    matrix = np.eye(4)
    matrix[:3, :3] = Rotation.from_euler("ZYX", angles).as_matrix()
    return matrix[None]


def test_geometry_ignores_head_rotation_distance_and_position() -> None:
    face = RNG.normal(size=(478, 3)) * 50
    rotated = face @ transform([0.2, 0.4, -0.3])[0, :3, :3].T

    def as_landmarks(points: np.ndarray) -> np.ndarray:
        return (points * [1, -1, -1] / features.FRAME_SIZE)[None]

    expected = features.face_geometry(as_landmarks(face), transform([0, 0, 0]))
    actual = features.face_geometry(as_landmarks(rotated * 1.7) + 0.2, transform([0.2, 0.4, -0.3]))
    assert actual == pytest.approx(expected, abs=1e-6)


def test_head_pose_recovers_angles() -> None:
    pose = features.head_pose(transform([0.1, 0.4, -0.3]))[0]
    assert pose[:3] == pytest.approx([0.1, 0.4, -0.3])


def test_person_correction_removes_personal_offset_and_scale() -> None:
    values = RNG.normal(size=(10, 3))
    both = np.vstack([values, values * 4 + 100])
    result = features.normalize_person(both, np.repeat([1, 2], 10))
    assert result[:10] == pytest.approx(result[10:], abs=0.01)


def test_limited_correction_uses_only_calibration_rows() -> None:
    values, actors = RNG.normal(size=(20, 3)), np.repeat([1, 2], 10)
    mask = features.pick_calibration(actors, 4, seed=1)
    assert [mask[actors == actor].sum() for actor in (1, 2)] == [4, 4]
    changed = values.copy()
    changed[np.flatnonzero(~mask)[0]] += 100
    before = features.normalize_person(values, actors, mask)
    after = features.normalize_person(changed, actors, mask)
    assert (before[1:] != after[1:]).any(axis=1).sum() <= 1


def test_only_development_actor_files_are_opened(tmp_path) -> None:
    # Test oyuncularının dosyası yoktur; yükleyici onları ararsa test hata verir.
    for actor in (actor for fold in ravdess.SPLITS["folds"] for actor in fold):
        name = f"02-01-03-01-01-01-{actor:02d}"
        np.savez(
            tmp_path / f"actor_{actor:02d}.npz",
            **{
                f"{name}/blendshapes": RNG.random((4, 52)),
                f"{name}/landmarks": RNG.random((4, 478, 3)),
                f"{name}/transforms": np.repeat(np.eye(4)[None], 4, axis=0),
            },
        )
    meta, values = features.load_development(tmp_path)
    assert not set(meta["actor"]) & set(ravdess.SPLITS["test"])
    assert set(meta["emotion"]) == {"happy"}
    assert values.shape == (20, 9 * (52 + 2 * len(features.POINTS) + 6))
    assert np.isfinite(values).all()


def test_experiment_learns_signal_but_not_shuffled_labels() -> None:
    rows, values = [], []
    emotions = list(features.EMOTIONS.values())
    for fold, actors in enumerate(ravdess.SPLITS["folds"]):
        for actor in actors:
            for index in range(24):
                label = index % 8
                rows.append((f"{actor}-{index}", actor, emotions[label], "01", f"fold_{fold}"))
                values.append(RNG.normal(size=12) + 4 * (np.arange(12) == label) + actor)
    config = {
        "name": "deneme",
        "seed": 1,
        "calibration_videos": 12,
        "models": {
            "lda": {"shrinkage": 0.3},
            "logistic": {"alpha": 1},
            "svm": {"C": 1},
            "random_forest": {"n_estimators": 20},
            "xgboost": {"n_estimators": 10, "max_depth": 2},
        },
    }
    result = experiment_v2.run(pd.DataFrame(rows, columns=features.META), np.array(values), config)
    assert result["comparison"]["person"]["ensemble"]["macro_f1"] > 0.9
    assert result["comparison"]["person_limited"]["ensemble"]["macro_f1"] > 0.8
    assert result["shuffled_label_macro_f1"] < 0.25
    matrix = result["comparison"]["person"]["ensemble"]["confusion_matrix"]
    limited = result["comparison"]["person_limited"]["ensemble"]["confusion_matrix"]
    assert np.sum(matrix) == 480
    assert np.sum(limited) == 480 - 20 * 12  # kişinin tanındığı kayıtlar puanlanmaz
    assert "kullanılmadı" in to_markdown_v2(result)
