import os
from pathlib import Path

import pandas as pd
import pytest

from mulakat_ml import legacy, ravdess

ACTORS = range(1, 25)


def test_every_actor_is_in_exactly_one_partition() -> None:
    groups = [ravdess.SPLITS["test"], *ravdess.SPLITS["folds"]]
    assert sorted(actor for group in groups for actor in group) == list(ACTORS)


def test_partitions_have_equal_male_and_female_actors() -> None:
    # RAVDESS'te tek numaralı oyuncular erkek, çift numaralılar kadındır.
    for group in [ravdess.SPLITS["test"], *ravdess.SPLITS["folds"]]:
        assert sum(actor % 2 for actor in group) == len(group) / 2


def test_all_frames_of_an_actor_stay_together() -> None:
    actors = pd.Series([actor for actor in ACTORS for _ in range(5)])
    partitions = ravdess.assign_partition(actors)
    assert (partitions.groupby(actors).nunique() == 1).all()


def test_unknown_actor_is_rejected() -> None:
    with pytest.raises(ValueError, match="oyuncu"):
        ravdess.assign_partition(pd.Series([99]))


def test_original_extraction_script_is_unchanged() -> None:
    script = Path(legacy.__path__[0]) / "ravdess_features.py"
    assert ravdess.sha256(script) == ravdess.SOURCES["sha256"]["ravdess_features.py"]


def test_changed_source_is_detected(tmp_path: Path) -> None:
    for name in ravdess.SOURCES["sha256"]:
        (tmp_path / name).write_text("değişmiş", encoding="utf-8")
    with pytest.raises(ValueError, match="farklı"):
        ravdess.verify_sources(tmp_path)


@pytest.mark.skipif(not os.environ.get("RAVDESS_DIR"), reason="RAVDESS_DIR tanımlı değil")
def test_local_dataset_matches_record() -> None:
    folder = ravdess.source_dir()
    ravdess.verify_sources(folder)
    table = ravdess.load_features(folder / "ravdess_features.csv")
    assert len(table) == ravdess.SOURCES["expected_rows"]
    assert table["file"].nunique() == ravdess.SOURCES["expected_videos"]
    assert not table.drop(columns=ravdess.META_COLUMNS).isna().any().any()
