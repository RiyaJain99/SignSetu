#!/usr/bin/env python3
"""Turn sign videos into landmark JSON in the shared SignSetu schema.

Same format as the browser app (app/src/lib/types.ts, docs/landmark-schema.md),
so reference signs and learner attempts can be compared directly.

Usage:
  python tools/extract_landmarks.py videos/mother.mp4 --gloss mother --out app/public/references
  python tools/extract_landmarks.py videos/ --out app/public/references   # gloss = file name
"""
from __future__ import annotations

import argparse
import json
import sys
import urllib.request
from pathlib import Path

import cv2
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python import vision

MODEL_URL = (
    "https://storage.googleapis.com/mediapipe-models/holistic_landmarker/"
    "holistic_landmarker/float16/latest/holistic_landmarker.task"
)
MODEL_PATH = Path(__file__).parent / "models" / "holistic_landmarker.task"
VIDEO_EXTS = {".mp4", ".mov", ".avi", ".mkv", ".webm"}


def ensure_model() -> Path:
    if not MODEL_PATH.exists():
        MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
        print(f"Downloading model to {MODEL_PATH} ...", file=sys.stderr)
        urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
    return MODEL_PATH


def _pts(lms, keep: int | None = None, nd: int = 4) -> list[list[float]] | None:
    """Handle both list-of-landmarks and list-of-lists result shapes."""
    if not lms:
        return None
    if isinstance(lms[0], (list, tuple)):
        lms = lms[0]
        if not lms:
            return None
    if keep:
        lms = lms[:keep]
    return [[round(l.x, nd), round(l.y, nd), round(l.z, nd)] for l in lms]


def extract(video: Path, gloss: str, handedness: str, mirrored: bool, source: str | None,
            max_width: int | None = None, compact: bool = False) -> dict:
    """compact=True keeps upper-body pose only (0-24) and 3 decimals: ~3x smaller files for the app."""
    keep, nd = (25, 3) if compact else (None, 4)
    options = vision.HolisticLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=str(ensure_model())),
        running_mode=vision.RunningMode.VIDEO,
    )
    cap = cv2.VideoCapture(str(video))
    if not cap.isOpened():
        raise RuntimeError(f"cannot open {video}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    frames = []
    idx = 0
    with vision.HolisticLandmarker.create_from_options(options) as lm:
        while True:
            ok, bgr = cap.read()
            if not ok:
                break
            if mirrored:
                bgr = cv2.flip(bgr, 1)
            if max_width and bgr.shape[1] > max_width:
                h, w = bgr.shape[:2]
                bgr = cv2.resize(bgr, (max_width, int(h * max_width / w)))
            rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
            t_ms = int(idx * 1000 / fps)
            res = lm.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb), t_ms)
            frames.append(
                {
                    "t": t_ms,
                    "pose": _pts(res.pose_landmarks, keep, nd),
                    "lh": _pts(res.left_hand_landmarks, None, nd),
                    "rh": _pts(res.right_hand_landmarks, None, nd),
                }
            )
            idx += 1
    cap.release()
    return {
        "schema": 1,
        "gloss": gloss,
        "kind": "reference",
        "source": source or video.name,
        "handedness": handedness,
        # we un-mirror above, so stored frames are always unmirrored
        "mirrored": False,
        "fps": round(fps, 2),
        "frames": frames,
    }


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input", type=Path, help="a video file or a folder of videos")
    ap.add_argument("--gloss", help="sign id (default: video file name without extension)")
    ap.add_argument("--handedness", choices=["right", "left"], default="right")
    ap.add_argument("--mirrored", action="store_true", help="input video is a mirrored selfie recording")
    ap.add_argument("--source", help="original URL, stored for citation")
    ap.add_argument("--out", type=Path, default=Path("app/public/references"))
    args = ap.parse_args()

    videos = sorted(p for p in args.input.iterdir() if p.suffix.lower() in VIDEO_EXTS) if args.input.is_dir() else [args.input]
    if not videos:
        sys.exit(f"no videos found in {args.input}")
    args.out.mkdir(parents=True, exist_ok=True)
    for v in videos:
        gloss = args.gloss if (args.gloss and len(videos) == 1) else v.stem.lower()
        rec = extract(v, gloss, args.handedness, args.mirrored, args.source)
        n = len(rec["frames"])
        seen = sum(1 for f in rec["frames"] if f["rh" if args.handedness == "right" else "lh"])
        out = args.out / f"{gloss}.json"
        out.write_text(json.dumps(rec, separators=(",", ":")))
        warn = "  <-- dominant hand rarely detected, check the video" if n and seen / n < 0.3 else ""
        print(f"{v.name}: {n} frames, dominant hand in {seen} -> {out}{warn}")


if __name__ == "__main__":
    main()
