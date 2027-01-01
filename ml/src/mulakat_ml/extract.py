"""RAVDESS v2: videonun tamamından ifade katsayısı, yüz noktası ve baş dönüşümü çıkarır.

Çalıştırma (RAVDESS_DIR tanımlı olmalı):
    uv run python -m mulakat_ml.extract

v1'den farkı: video başına 5 yerine her 3 karede bir örnek (yaklaşık 10 fps) ve uygulamadaki gibi
VIDEO modu. Çıktı oyuncu başına bir dosya olarak ml/data/ravdess_v2/ altına yazılır.
"""

import argparse
import os
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions, vision

from mulakat_ml import ravdess

OUTPUT = ravdess.ML_ROOT / "data/ravdess_v2"
FRAME_STEP = 3


def read_video(path: Path, model: Path) -> dict[str, np.ndarray]:
    """Yüz bulunan örnek karelerin sayısal özellikleri; görüntü saklanmaz."""
    options = vision.FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=str(model)),
        running_mode=vision.RunningMode.VIDEO,
        num_faces=1,
        output_face_blendshapes=True,
        output_facial_transformation_matrixes=True,
    )
    blendshapes, landmarks, transforms, seconds = [], [], [], []
    capture = cv2.VideoCapture(str(path))
    fps = capture.get(cv2.CAP_PROP_FPS)
    total = sampled = 0
    with vision.FaceLandmarker.create_from_options(options) as landmarker:
        while capture.grab():
            index, total = total, total + 1
            if index % FRAME_STEP:
                continue
            ok, frame = capture.retrieve()
            if not ok:
                continue
            sampled += 1
            image = mp.Image(
                image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            )
            result = landmarker.detect_for_video(image, round(1000 * index / fps))
            if not result.face_blendshapes:
                continue
            blendshapes.append([category.score for category in result.face_blendshapes[0]])
            landmarks.append([[p.x, p.y, p.z] for p in result.face_landmarks[0]])
            transforms.append(result.facial_transformation_matrixes[0])
            seconds.append(index / fps)
    capture.release()
    return {
        "blendshapes": np.array(blendshapes, dtype=np.float32),
        "landmarks": np.array(landmarks, dtype=np.float32),
        "transforms": np.array(transforms, dtype=np.float32),
        "seconds": np.array(seconds, dtype=np.float32),
        "sampled": np.array(sampled),
    }


def extract_actor(actor: int, source: Path) -> str:
    target = OUTPUT / f"actor_{actor:02d}.npz"
    if target.exists():
        return f"{target.name}: var"
    arrays: dict[str, np.ndarray] = {}
    videos = sorted((source / "videos" / f"Actor_{actor:02d}").glob("02-01-*.mp4"))
    for path in videos:
        for name, values in read_video(path, source / "face_landmarker.task").items():
            arrays[f"{path.stem}/{name}"] = values
    temporary = target.with_suffix(".tmp.npz")
    np.savez_compressed(temporary, **arrays)
    temporary.replace(target)  # yarıda kalan dosya tamamlanmış sayılmaz
    return f"{target.name}: {len(videos)} video"


def main() -> None:
    parser = argparse.ArgumentParser(description="RAVDESS v2 özellik çıkarımı")
    parser.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 2) // 2))
    workers = parser.parse_args().workers
    source = ravdess.source_dir()
    ravdess.verify_sources(source)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    actors = range(1, 25)
    with ProcessPoolExecutor(workers) as pool:
        for message in pool.map(extract_actor, actors, [source] * len(actors)):
            print(message, flush=True)


if __name__ == "__main__":
    main()
