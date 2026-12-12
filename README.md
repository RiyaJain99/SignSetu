# SignSetu

A camera-based Indian Sign Language (ISL) tutor. A learner signs to a phone or laptop camera and gets
specific feedback on handshape, palm orientation, location and movement, compared with an ISLRTC reference sign.
Final year project.

## Layout

| Folder | What |
| --- | --- |
| `app/` | React + Vite + TypeScript web app (installable PWA). MediaPipe Holistic runs in the browser; video never leaves the device. |
| `tools/` | Python scripts: reference videos → landmark JSON. |
| `docs/` | Landmark schema and project notes. |
| `data/` | Local datasets and recordings (git-ignored, not committed). |

## Run the app

```bash
npm install        # from the repo root (or inside app/, both work)
npm run dev        # open the printed localhost URL; allow camera access
npm test           # unit tests (normalisation etc.)
npm run build      # production build + service worker
```

The camera only works on `localhost` or HTTPS. To try it on a phone, deploy (e.g. Vercel) or use `npm run dev -- --host` with an HTTPS tunnel.

## Accounts and synced progress (optional)

Sign-in (email or Google) and progress synced across devices use Firebase. Without keys the app runs in guest mode.
Setup: [docs/firebase-setup.md](docs/firebase-setup.md). Keys go in `app/.env.local` (never committed).

## Make reference signs from videos

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r tools/requirements.txt
python tools/extract_landmarks.py path/to/mother.mp4 --gloss mother --source "<ISLRTC video URL>"
# or a whole folder (file names become sign ids):
python tools/extract_landmarks.py path/to/videos/ --out app/public/references
```

On Linux servers without a display you may need `libegl1` and `libgles2`.

## Add the full ISL vocabulary (INCLUDE dataset)

INCLUDE is 57 GB, so it is processed in Google Colab, not on a laptop:

1. Open `tools/colab/include_to_landmarks.ipynb` in [Google Colab](https://colab.research.google.com) (File → Upload notebook).
2. Runtime → Run all, allow Google Drive access. It downloads one category zip at a time, extracts
   landmarks for 3 videos per word, deletes the zip, and saves progress to Drive. If Colab disconnects, Run all again: it resumes.
   Tip: first set `ONLY_CATEGORIES = ['Greetings']` to test quickly.
3. Download `MyDrive/signsetu_include/signsetu_references.zip` and merge it in (do not unzip it over
   `app/public/references/`, that would replace the existing `index.json`):
   `python3 tools/merge_include.py ~/Downloads/signsetu_references.zip` (add `--dry-run` to preview). It adds new
   signs, keeps any id or word you already have, and skips broken files. Then commit and push.

The app reads `references/index.json`, so Learn, Dictionary and Practice automatically cover every sign.
Hand-written lessons in `app/src/data/lessons.ts` add illustrations and coaching text on top.

## Status

- [x] Day 1: app scaffold, live skeleton capture with countdown + JSON export, shared landmark schema,
      normalisation (scale, position, handedness, mirroring, idle trimming) with tests, reference extraction tool
- [ ] Parameter assessors: location, palm orientation, movement (DTW), handshape
- [ ] Feedback engine, skeleton replay, progress, labelling mode
- [ ] Evaluation, Android build (Capacitor)
