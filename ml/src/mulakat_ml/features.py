"""v2 özellikleri: videonun tamamından hareket, yüz geometrisi ve baş duruşu özeti.

Kişiye göre düzeltme etiket kullanmaz; yalnız kişinin kendi kayıtlarının ortalamasını ve
yayılımını kullanır. Uygulamadaki karşılığı, görüşme sırasında kişinin yüzünü tanımaktır.
"""

from pathlib import Path

import numpy as np
import pandas as pd

from mulakat_ml import ravdess

EMOTIONS = {
    "01": "neutral", "02": "calm", "03": "happy", "04": "sad",
    "05": "angry", "06": "fearful", "07": "disgust", "08": "surprised",
}  # fmt: skip
META = ["file", "actor", "emotion", "intensity", "fold"]
FRAME_SIZE = np.array([1280, 720, 1280])  # z, x ile aynı ölçektedir
TIME_PARTS = 4
NOSE, RIGHT_EYE, LEFT_EYE = 1, 33, 263
# Göz, kaş, dudak, burun, yanak ve yüz kenarından seyrek nokta kümesi
POINTS = [
    1, 33, 133, 159, 145, 362, 263, 386, 374, 70, 63, 105, 66, 107, 336, 296, 334, 293, 300, 61,
    291, 0, 17, 13, 14, 78, 308, 81, 178, 311, 402, 37, 267, 84, 314, 152, 234, 454, 10, 98, 327,
    50, 280, 117, 346, 55, 285, 46, 276,
]  # fmt: skip


def face_geometry(landmarks: np.ndarray, transforms: np.ndarray) -> np.ndarray:
    """Baş dönüşü, konumu ve kameraya uzaklığı giderilmiş yüz noktaları (x, y)."""
    points = landmarks * FRAME_SIZE
    points = (points - points[:, [NOSE]]) * [1, -1, -1]  # görüntü ekseninden yüz eksenine
    points = points @ transforms[:, :3, :3]
    scale = np.linalg.norm(points[:, LEFT_EYE] - points[:, RIGHT_EYE], axis=1)
    return (points[:, POINTS, :2] / scale[:, None, None]).reshape(len(points), -1)


def head_pose(transforms: np.ndarray) -> np.ndarray:
    """Roll, yaw, pitch (radyan) ve başın konumu."""
    rotation = transforms[:, :3, :3]
    roll = np.arctan2(rotation[:, 1, 0], rotation[:, 0, 0])
    yaw = np.arcsin(np.clip(-rotation[:, 2, 0], -1, 1))
    pitch = np.arctan2(rotation[:, 2, 1], rotation[:, 2, 2])
    return np.column_stack([roll, yaw, pitch, transforms[:, :3, 3]])


def summarize(frames: np.ndarray) -> np.ndarray:
    """Ortalama, yayılım, uç değerler, kareler arası değişim ve dört zaman diliminin ortalaması."""
    if len(frames) < TIME_PARTS:
        raise ValueError("Özet için yeterli kare yok.")
    change = np.abs(np.diff(frames, axis=0))
    return np.concatenate(
        [
            frames.mean(axis=0),
            frames.std(axis=0),
            np.percentile(frames, 10, axis=0),
            np.percentile(frames, 90, axis=0),
            change.mean(axis=0),
            # İfadenin zaman içindeki seyri
            *(part.mean(axis=0) for part in np.array_split(frames, TIME_PARTS)),
        ]
    )


def load_development(folder: Path) -> tuple[pd.DataFrame, np.ndarray]:
    """Geliştirme oyuncularının videoları. Test oyuncularının dosyası hiç açılmaz."""
    meta, features = [], []
    for index, actors in enumerate(ravdess.SPLITS["folds"]):
        for actor in actors:
            with np.load(folder / f"actor_{actor:02d}.npz") as arrays:
                for file in sorted({name.split("/")[0] for name in arrays.files}):
                    transforms = arrays[f"{file}/transforms"]
                    geometry = face_geometry(arrays[f"{file}/landmarks"], transforms)
                    frames = [arrays[f"{file}/blendshapes"], geometry, head_pose(transforms)]
                    _, _, emotion, intensity, *_ = file.split("-")
                    meta.append((file, actor, EMOTIONS[emotion], intensity, f"fold_{index}"))
                    features.append(np.concatenate([summarize(group) for group in frames]))
    return pd.DataFrame(meta, columns=META), np.array(features, dtype=np.float64)


def normalize_person(
    features: np.ndarray, actors: np.ndarray, calibration: np.ndarray | None = None
) -> np.ndarray:
    """Her kişinin değerlerini kendi kayıtlarına göre düzeltir.

    calibration verilirse ortalama ve yayılım yalnız işaretli kayıtlardan hesaplanır.
    """
    if calibration is None:
        calibration = np.ones(len(features), dtype=bool)
    result = np.empty_like(features)
    for actor in np.unique(actors):
        own = actors == actor
        reference = features[own & calibration]
        result[own] = (features[own] - reference.mean(axis=0)) / (reference.std(axis=0) + 1e-3)
    return result


def pick_calibration(actors: np.ndarray, count: int, seed: int) -> np.ndarray:
    """Her kişiden, etiketine bakmadan rastgele kayıt seçer."""
    random = np.random.default_rng(seed)
    mask = np.zeros(len(actors), dtype=bool)
    for actor in np.unique(actors):
        mask[random.choice(np.flatnonzero(actors == actor), count, replace=False)] = True
    return mask
