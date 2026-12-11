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
cd app
npm install
npm run dev        # open the printed localhost URL; allow camera access
npm test           # unit tests (normalisation etc.)
npm run build      # production build + service worker
```

The camera only works on `localhost` or HTTPS. To try it on a phone, deploy (e.g. Vercel) or use `npm run dev -- --host` with an HTTPS tunnel.

## Make reference signs from videos

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r tools/requirements.txt
python tools/extract_landmarks.py path/to/mother.mp4 --gloss mother --source "<ISLRTC video URL>"
# or a whole folder (file names become sign ids):
python tools/extract_landmarks.py path/to/videos/ --out app/public/references
```

On Linux servers without a display you may need `libegl1` and `libgles2`.

## Status

- [x] Day 1: app scaffold, live skeleton capture with countdown + JSON export, shared landmark schema,
      normalisation (scale, position, handedness, mirroring, idle trimming) with tests, reference extraction tool
- [ ] Parameter assessors: location, palm orientation, movement (DTW), handshape
- [ ] Feedback engine, skeleton replay, progress, labelling mode
- [ ] Evaluation, Android build (Capacitor)
