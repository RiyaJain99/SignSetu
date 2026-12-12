#!/usr/bin/env python3
"""
Merge the INCLUDE references from the Colab notebook (signsetu_references.zip) into the app,
without overwriting the signs that are already there.

    python3 tools/merge_include.py ~/Downloads/signsetu_references          # unzipped folder
    python3 tools/merge_include.py ~/Downloads/signsetu_references.zip      # or the zip itself
    python3 tools/merge_include.py ~/Downloads/signsetu_references --dry-run

Rules:
  * A sign whose id is already in app/public/references/index.json is skipped (your own dataset wins).
  * A sign with a different id but the same word (e.g. "thank-you" vs "thankyou") is skipped as a duplicate.
  * Files that are not valid landmark recordings are skipped and listed.
  * app/public/references/static/ (letters and numbers) is never touched.
Each added sign gets "source": "INCLUDE" in the index so you can tell where it came from.
"""
import argparse
import json
import re
import shutil
import sys
import tempfile
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
REFS = REPO / "app" / "public" / "references"


def word_key(s: str) -> str:
    """'Thank You', 'thank-you' and 'thankyou' all become 'thankyou'."""
    return re.sub(r"[^a-z0-9]", "", s.lower())


def find_index(root: Path) -> Path:
    if (root / "index.json").exists():
        return root / "index.json"
    found = [p for p in root.rglob("index.json") if "static" not in p.parts and "__MACOSX" not in p.parts]
    if not found:
        sys.exit(f"No index.json found in {root}. Is this the unzipped signsetu_references folder?")
    return min(found, key=lambda p: len(p.parts))


def valid_recording(p: Path) -> bool:
    try:
        d = json.loads(p.read_text())
    except (OSError, ValueError):
        return False
    return isinstance(d, dict) and isinstance(d.get("frames"), list) and len(d["frames"]) > 0


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("source", type=Path, help="unzipped signsetu_references folder, or the .zip")
    ap.add_argument("--dry-run", action="store_true", help="show what would change without copying anything")
    args = ap.parse_args()

    src = args.source.expanduser()
    tmp = None
    if src.suffix.lower() == ".zip":
        if not src.exists():
            sys.exit(f"{src} does not exist.")
        tmp = tempfile.TemporaryDirectory()
        with zipfile.ZipFile(src) as z:
            z.extractall(tmp.name)
        src = Path(tmp.name)
    elif not src.is_dir():
        sys.exit(f"{src} is not a folder or a .zip file.")

    src_index_path = find_index(src)
    src_dir = src_index_path.parent
    incoming = json.loads(src_index_path.read_text()).get("signs", [])

    REFS.mkdir(parents=True, exist_ok=True)
    dst_index_path = REFS / "index.json"
    existing = json.loads(dst_index_path.read_text()) if dst_index_path.exists() else {"signs": []}
    signs = existing.get("signs", [])
    have_ids = {s["id"] for s in signs}
    have_words = {word_key(s.get("en", s["id"])): s["id"] for s in signs}

    added, same_id, same_word, broken = [], [], [], []
    for s in incoming:
        sid = s.get("id")
        if not sid:
            continue
        f = src_dir / f"{sid}.json"
        if sid in have_ids:
            same_id.append(sid)
            continue
        wk = word_key(s.get("en", sid))
        if wk in have_words:
            same_word.append(f"{s.get('en', sid)} (already have '{have_words[wk]}')")
            continue
        if not f.exists() or not valid_recording(f):
            broken.append(sid)
            continue
        if not args.dry_run:
            shutil.copyfile(f, REFS / f"{sid}.json")
        signs.append({**s, "source": "INCLUDE"})
        have_ids.add(sid)
        have_words[wk] = sid
        added.append(sid)

    if added and not args.dry_run:
        sources = [x for x in [existing.get("source"), "INCLUDE (Sridhar et al., 2020)"] if x]
        existing["source"] = " + ".join(dict.fromkeys(" + ".join(sources).split(" + ")))
        existing["signs"] = signs
        dst_index_path.write_text(json.dumps(existing, indent=1, ensure_ascii=False) + "\n")

    print(f"{'Would add' if args.dry_run else 'Added'} {len(added)} new signs. The app now has {len(signs)} words.")
    if same_id:
        print(f"Kept your existing version of {len(same_id)} signs: {', '.join(same_id[:15])}{' …' if len(same_id) > 15 else ''}")
    if same_word:
        print(f"Skipped {len(same_word)} duplicate words: {', '.join(same_word[:10])}{' …' if len(same_word) > 10 else ''}")
    if broken:
        print(f"Skipped {len(broken)} missing or broken files: {', '.join(broken[:15])}{' …' if len(broken) > 15 else ''}")
    low = [s.get("en", s["id"]) for s in incoming if s.get("id") in added and s.get("quality", 1) < 0.5]
    if low:
        print(f"Check these (low-quality reference): {', '.join(low)}")
    if tmp:
        tmp.cleanup()


if __name__ == "__main__":
    main()
