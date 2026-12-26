"""ML kütüphaneleri küçük sentetik veriyle gerçekten çalışıyor mu?"""

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GroupKFold, cross_val_score
from xgboost import XGBClassifier

RNG = np.random.default_rng(42)
LABELS = np.tile([0, 1], 60)
GROUPS = np.repeat(np.arange(12), 10)
FEATURES = RNG.normal(size=(120, 4)) + LABELS[:, None] * 3


def test_random_forest_and_xgboost_learn_with_person_split() -> None:
    models = [
        RandomForestClassifier(n_estimators=30, random_state=42),
        XGBClassifier(n_estimators=30, random_state=42, n_jobs=2),
    ]
    for model in models:
        scores = cross_val_score(
            model, FEATURES, LABELS, groups=GROUPS, cv=GroupKFold(3), scoring="f1_macro"
        )
        assert scores.mean() > 0.9


def test_mediapipe_image_api_loads() -> None:
    import mediapipe as mp
    from mediapipe.tasks.python import vision

    image = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.zeros((32, 32, 3), dtype=np.uint8))
    assert (image.width, image.height) == (32, 32)
    assert hasattr(vision, "FaceLandmarker")
