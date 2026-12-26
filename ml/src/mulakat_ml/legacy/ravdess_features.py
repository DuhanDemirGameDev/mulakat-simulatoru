"""
RAVDESS videolarindan MediaPipe Face Landmarker ozellikleri cikarir ve CSV'ye yazar.

Kurulum:
    pip install mediapipe opencv-python
    Model: https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task

Kullanim:
    python ravdess_features.py --data RAVDESS_klasoru --model face_landmarker.task --out ravdess_features.csv

RAVDESS dosya adi: Modalite-Kanal-Duygu-Yogunluk-Cumle-Tekrar-Oyuncu.mp4
    Modalite: 01=ses+video, 02=sadece video, 03=sadece ses
    Kanal:    01=konusma, 02=sarki
    Duygu:    01 notr, 02 sakin, 03 mutlu, 04 uzgun, 05 kizgin, 06 korkmus, 07 tiksinmis, 08 saskin
"""
import argparse
import csv
from pathlib import Path

import cv2
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision

EMOTIONS = {
    "01": "neutral", "02": "calm", "03": "happy", "04": "sad",
    "05": "angry", "06": "fearful", "07": "disgust", "08": "surprised",
}


def parse_name(path: Path):
    parts = path.stem.split("-")
    if len(parts) != 7:
        return None
    modality, channel, emotion, intensity, statement, repetition, actor = parts
    return {
        "modality": modality, "channel": channel,
        "emotion": EMOTIONS.get(emotion, emotion), "intensity": intensity,
        "statement": statement, "repetition": repetition, "actor": int(actor),
    }


def sample_frame_indices(total: int, n: int, start: float, end: float):
    """Videonun [start, end] araligindan n kareyi esit aralikla secer (ifade genelde ortada belirgin)."""
    if total <= 0:
        return []
    a, b = int(total * start), max(int(total * end) - 1, int(total * start))
    if n == 1:
        return [(a + b) // 2]
    step = (b - a) / (n - 1)
    return sorted({int(a + i * step) for i in range(n)})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, help="RAVDESS videolarinin bulundugu klasor (alt klasorler taranir)")
    ap.add_argument("--model", required=True, help="face_landmarker.task dosyasi")
    ap.add_argument("--out", default="ravdess_features.csv")
    ap.add_argument("--frames", type=int, default=5, help="video basina orneklenecek kare sayisi")
    ap.add_argument("--start", type=float, default=0.35, help="ornekleme araliginin baslangici (0-1)")
    ap.add_argument("--end", type=float, default=0.75, help="ornekleme araliginin sonu (0-1)")
    ap.add_argument("--speech-only", action="store_true", help="sadece konusma (sarki degil) videolarini al")
    ap.add_argument("--modality", default="02", help="islenecek modalite kodu (varsayilan 02 = sadece video)")
    ap.add_argument("--frames-dir", default=None,
                    help="verilirse secilen kareler JPG olarak buraya kaydedilir: <dir>/<duygu>/Actor_XX/<video>_fNNN.jpg")
    args = ap.parse_args()

    options = vision.FaceLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=args.model),
        running_mode=vision.RunningMode.IMAGE,
        num_faces=1,
        output_face_blendshapes=True,
    )
    landmarker = vision.FaceLandmarker.create_from_options(options)

    videos = sorted(p for p in Path(args.data).rglob("*.mp4"))
    meta_cols = ["file", "actor", "emotion", "intensity", "statement", "repetition", "frame", "face_found"]
    blend_cols = None
    written = skipped = 0

    with open(args.out, "w", newline="", encoding="utf-8") as f:
        writer = None
        for vid in videos:
            info = parse_name(vid)
            # 01 (ses+video) ve 02 (sadece video) ayni goruntunun kopyasi: cift saymamak icin tek modalite alinir
            if info is None or info["modality"] != args.modality:
                continue
            if args.speech_only and info["channel"] != "01":
                continue

            cap = cv2.VideoCapture(str(vid))
            total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            for idx in sample_frame_indices(total, args.frames, args.start, args.end):
                cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
                ok, frame = cap.read()
                if not ok:
                    continue
                if args.frames_dir:
                    jpg_dir = Path(args.frames_dir) / info["emotion"] / f"Actor_{info['actor']:02d}"
                    jpg_dir.mkdir(parents=True, exist_ok=True)
                    cv2.imwrite(str(jpg_dir / f"{vid.stem}_f{idx:03d}.jpg"), frame,
                                [cv2.IMWRITE_JPEG_QUALITY, 92])
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                result = landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb))

                if not result.face_blendshapes:
                    skipped += 1
                    continue  # yuz bulunamadi: egitime alinmaz, sayisi raporlanir
                cats = result.face_blendshapes[0]
                if blend_cols is None:
                    blend_cols = [c.category_name for c in cats]
                    writer = csv.writer(f)
                    writer.writerow(meta_cols + blend_cols)
                writer.writerow(
                    [vid.name, info["actor"], info["emotion"], info["intensity"],
                     info["statement"], info["repetition"], idx, 1]
                    + [round(c.score, 6) for c in cats]
                )
                written += 1
            cap.release()

    landmarker.close()
    print(f"Video: {len(videos)} | yazilan kare: {written} | yuz bulunamayan kare: {skipped} -> {args.out}")


if __name__ == "__main__":
    main()
