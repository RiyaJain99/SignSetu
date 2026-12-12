#!/usr/bin/env python3
"""Build hand-shape templates for still signs (ISL alphabet A-Z, numbers 0-9) from a photo dataset.

Works with any layout where each letter/number has its own folder of images, e.g.
    original_images/A/*.jpg, original_images/B/*.jpg, ..., original_images/1/*.jpg
(folders can be nested: the script finds every folder that directly contains images).

For each label it detects up to 2 hands in ~15 photos and writes
    app/public/references/static/<id>.json   (hand landmark samples)
    app/public/references/static/index.json  (list of letters/numbers)
Re-running skips labels that are already done.

Usage:
    python tools/build_static_references.py ~/Downloads/original_images
"""
from __future__ import annotations

import argparse
import json
import sys
import urllib.request
from pathlib import Path

import cv2
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions, vision

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "app" / "public" / "references" / "static"
MODEL = Path(__file__).parent / "models" / "hand_landmarker.task"
MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task"
IMG_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def label_info(name: str) -> tuple[str, str, str] | None:
    """Folder name -> (id, display, module). Only single letters / digits count."""
    n = name.strip()
    if len(n) == 1 and n.isalpha():
        return f"letter-{n.lower()}", n.upper(), "Alphabet"
    if n.isdigit() and len(n) <= 2:
        return f"number-{int(n)}", str(int(n)), "Numbers"
    return None


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("root", type=Path)
    ap.add_argument("--per-label", type=int, default=15, help="hand samples kept per letter/number")
    args = ap.parse_args()
    root = args.root.expanduser()

    if not MODEL.exists():
        MODEL.parent.mkdir(parents=True, exist_ok=True)
        print("Downloading hand model...")
        urllib.request.urlretrieve(MODEL_URL, MODEL)

    # every folder that directly contains images, grouped by label
    groups: dict[str, list[Path]] = {}
    for d in sorted({p.parent for p in root.rglob("*") if p.suffix.lower() in IMG_EXTS}):
        info = label_info(d.name)
        if info:
            groups.setdefault(d.name.strip().upper(), []).extend(sorted(p for p in d.iterdir() if p.suffix.lower() in IMG_EXTS))
    if not groups:
        sys.exit(f"No letter/number folders found under {root}. Expected folders named A, B, ... or 1, 2, ...")
    print(f"Found {len(groups)} labels: {' '.join(sorted(groups))}")

    OUT.mkdir(parents=True, exist_ok=True)
    idx_path = OUT / "index.json"
    index = json.loads(idx_path.read_text()) if idx_path.exists() else {"signs": []}
    known = {s["id"]: s for s in index["signs"]}

    opts = vision.HandLandmarkerOptions(base_options=BaseOptions(model_asset_path=str(MODEL)), num_hands=2, min_hand_detection_confidence=0.3)
    with vision.HandLandmarker.create_from_options(opts) as lm:
        for name, imgs in sorted(groups.items()):
            sid, display, module = label_info(name)
            if sid in known and (OUT / f"{sid}.json").exists():
                print(f"{display}: already done")
                continue
            step = max(1, len(imgs) // (args.per_label * 3))
            samples, tried = [], 0
            for p in imgs[::step]:
                if len(samples) >= args.per_label:
                    break
                tried += 1
                bgr = cv2.imread(str(p))
                if bgr is None:
                    continue
                h, w = bgr.shape[:2]
                if max(h, w) < 400:  # small crops detect better when upscaled
                    k = 400 / max(h, w)
                    bgr = cv2.resize(bgr, (int(w * k), int(h * k)))
                res = lm.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)))
                # x is scaled by the aspect ratio so angles match the true image (the app does the same for the webcam)
                ar = bgr.shape[1] / bgr.shape[0]
                hands = [[[round(l.x * ar, 4), round(l.y, 4), round(l.z, 4)] for l in hand] for hand in res.hand_landmarks]
                if hands:
                    samples.append({"hands": hands, "source": p.name})
            if not samples:
                print(f"{display}: no hands detected in {tried} photos, skipped")
                continue
            # most samples agree on the number of hands; drop the odd ones out
            two = sum(1 for s in samples if len(s["hands"]) == 2)
            want = 2 if two > len(samples) / 2 else 1
            samples = [s for s in samples if len(s["hands"]) == want]
            (OUT / f"{sid}.json").write_text(json.dumps({"id": sid, "en": display, "module": module, "hands": want, "samples": samples}, separators=(",", ":")))
            known[sid] = {"id": sid, "en": display, "module": module, "hands": want, "samples": len(samples)}
            index["signs"] = sorted(known.values(), key=lambda s: (s["module"] != "Alphabet", len(s["en"]), s["en"]))
            idx_path.write_text(json.dumps(index, indent=1))
            print(f"{display}: {len(samples)} samples, {want} hand{'s' if want == 2 else ''} (tried {tried} photos)")
    print(f"\nDone: {len(index['signs'])} still signs in {idx_path}")


if __name__ == "__main__":
    main()
