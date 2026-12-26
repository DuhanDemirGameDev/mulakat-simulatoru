"""RAVDESS özellik tablosuna salt okunur erişim ve kişi bazlı bölünme.

Kaynak klasör RAVDESS_DIR ile verilir. Bu modül oraya hiçbir şey yazmaz.
"""

import hashlib
import json
import os
from pathlib import Path

import pandas as pd

ML_ROOT = Path(__file__).resolve().parents[2]
SOURCES = json.loads((ML_ROOT / "configs/ravdess_sources.json").read_text(encoding="utf-8"))
SPLITS = json.loads((ML_ROOT / "splits/ravdess_actors.json").read_text(encoding="utf-8"))
META_COLUMNS = [
    "file", "actor", "emotion", "intensity", "statement", "repetition", "frame", "face_found",
]  # fmt: skip


def sha256(path: Path) -> str:
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def source_dir() -> Path:
    value = os.environ.get("RAVDESS_DIR")
    if not value or not Path(value).is_dir():
        raise FileNotFoundError("RAVDESS_DIR ortam değişkeni geçerli bir klasörü göstermeli.")
    return Path(value)


def verify_sources(folder: Path) -> None:
    """Dosyalar kayıtlı sürümden farklıysa deney başlamaz; sonuçlar karşılaştırılamaz olurdu."""
    changed = [
        name for name, expected in SOURCES["sha256"].items() if sha256(folder / name) != expected
    ]
    if changed:
        raise ValueError(f"RAVDESS kaynağı kayıtlı sürümden farklı: {', '.join(changed)}")


def load_features(csv_path: Path) -> pd.DataFrame:
    return pd.read_csv(
        csv_path, dtype={"intensity": "string", "statement": "string", "repetition": "string"}
    )


def assign_partition(actors: pd.Series) -> pd.Series:
    """Her satıra 'test' veya 'fold_N' yazar. Bir oyuncunun bütün kareleri aynı bölümdedir."""
    lookup = {actor: "test" for actor in SPLITS["test"]}
    for index, fold in enumerate(SPLITS["folds"]):
        lookup.update({actor: f"fold_{index}" for actor in fold})
    result = actors.map(lookup)
    if result.isna().any():
        raise ValueError("Bölünme dosyasında bulunmayan oyuncu var.")
    return result
