#!/usr/bin/env python3
"""Batch-build the app's sign references from a folder-per-word video dataset.

Layout expected (e.g. the 3 GB Kaggle ISL video set):
    <root>/<Word>/<video>.mp4   (one folder per word/phrase)

For each word it processes a few videos, keeps the clearest one as the reference
(app/public/references/<id>.json) and adds the word to references/index.json.
All processed clips go to data/landmarks/<id>/ (git-ignored) for later evaluation.

It is resumable: words that already have a reference are skipped, so you can stop
it (Ctrl+C) and run it again.

Usage:
    python tools/build_references.py ~/Downloads/archive/Video_Dataset/Video_Dataset
    python tools/build_references.py <root> --per-word 2 --limit 10     # quick test on 10 words
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from extract_landmarks import VIDEO_EXTS, extract  # noqa: E402

REPO = Path(__file__).resolve().parents[1]
REF_DIR = REPO / "app" / "public" / "references"
CLIP_DIR = REPO / "data" / "landmarks"

# Light-touch topic grouping for the Learn page. Words not listed go to "Everyday Words".
CATEGORIES = {
    "Animals & Birds": "bear bird cat cow crocodile deer dog donkey elephant fish frog giraffe goat horse lion monkey mouse owl parrot peacock pig pigeon rabbit sheep snake sparrow tiger turtle zebra",
    "Fruits & Vegetables": "apple banana brinjal cabbage carrot cauliflower chilli cucumber garlic ginger grapes lemon mango onion orange peas potato pumpkin radish spinach tomato vegetables watermelon fruit fruits",
    "Family & People": "aunt baby boy brother child daughter family father friend girl grandfather grandmother husband man mother parents sister son uncle wife woman",
    "Feelings": "angry busy cry happy sad scared tired worried love hurt injury sick",
    "Food & Drink": "bread drink eat food milk rice roti tea water sugar salt egg",
    "Questions & Phrases": "",
}


def category_for(word: str) -> str:
    w = word.lower()
    if " " in w and any(q in w for q in ("what", "where", "how", "who", "when", "why", "your", "you")):
        return "Questions & Phrases"
    for cat, words in CATEGORIES.items():
        if w in words.split():
            return cat
    return "Everyday Words"


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def quality(rec: dict, hand: str) -> float:
    fr = rec["frames"]
    if not fr:
        return 0.0
    dom = sum(1 for f in fr if f[hand]) / len(fr)
    body = sum(1 for f in fr if f["pose"]) / len(fr)
    return dom * body


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("root", type=Path, help="folder containing one sub-folder per word")
    ap.add_argument("--per-word", type=int, default=3, help="videos processed per word (default 3)")
    ap.add_argument("--limit", type=int, help="only process this many words (for a quick test)")
    ap.add_argument("--handedness", choices=["right", "left"], default="right")
    ap.add_argument("--source", default="ISL video dataset (Kaggle)", help="dataset name stored in each file")
    args = ap.parse_args()

    root = args.root.expanduser()
    words = sorted(d for d in root.iterdir() if d.is_dir() and not d.name.startswith("."))
    if args.limit:
        words = words[: args.limit]
    if not words:
        sys.exit(f"no word folders found in {root}")
    REF_DIR.mkdir(parents=True, exist_ok=True)
    idx_path = REF_DIR / "index.json"
    index = json.loads(idx_path.read_text()) if idx_path.exists() else {"signs": []}
    known = {s["id"]: s for s in index.get("signs", [])}
    hand = "rh" if args.handedness == "right" else "lh"

    t_start = time.time()
    for n, wdir in enumerate(words, 1):
        word = wdir.name.strip()
        sid = slug(word)
        if (REF_DIR / f"{sid}.json").exists() and sid in known:
            print(f"[{n}/{len(words)}] {word}: already done")
            continue
        videos = sorted(p for p in wdir.rglob("*") if p.suffix.lower() in VIDEO_EXTS)
        if not videos:
            print(f"[{n}/{len(words)}] {word}: no videos, skipped")
            continue
        step = max(1, len(videos) // args.per_word)
        chosen = videos[::step][: args.per_word]
        clips = []
        for v in chosen:
            try:
                rec = extract(v, sid, args.handedness, False, f"{args.source}/{word}/{v.name}", max_width=640, compact=True)
            except Exception as e:  # a broken video should not stop an overnight run
                print(f"    ! {v.name}: {e}")
                continue
            rec["word"] = word
            out = CLIP_DIR / sid / f"{slug(v.stem)}.json"
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(json.dumps(rec, separators=(",", ":")))
            clips.append(rec)
        if not clips:
            continue
        best = max(clips, key=lambda r: quality(r, hand))
        (REF_DIR / f"{sid}.json").write_text(json.dumps(best, separators=(",", ":")))
        known[sid] = {"id": sid, "en": word, "category": category_for(word), "clips": len(clips), "quality": round(quality(best, hand), 2)}
        index["signs"] = sorted(known.values(), key=lambda s: (s["category"], s["en"]))
        index["source"] = args.source
        idx_path.write_text(json.dumps(index, indent=1))  # saved after every word, so progress survives Ctrl+C
        mins = (time.time() - t_start) / 60
        print(f"[{n}/{len(words)}] {word}: {len(clips)} clips, quality {known[sid]['quality']}  ({mins:.1f} min so far)")

    low = [s["en"] for s in index["signs"] if s.get("quality", 1) < 0.5]
    print(f"\nDone: {len(index['signs'])} signs in {idx_path}")
    if low:
        print("Check these (hand often not detected):", ", ".join(low))


if __name__ == "__main__":
    main()
