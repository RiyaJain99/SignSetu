<div align="center">

# 🤟 SignSetu

### *Bridging voices and hands — learn Indian Sign Language with real-time AI feedback*

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-PWA-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Holistic-0097A7?style=for-the-badge&logo=google&logoColor=white)](https://developers.google.com/mediapipe)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Python](https://img.shields.io/badge/Python-Tools-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)

**Sign to your camera → get feedback on handshape, palm orientation, location and movement → improve.**
🔒 Your video never leaves your device.

</div>

---

## ✨ What is SignSetu?

**SignSetu** (*Setu* = bridge 🌉) is a camera-based **Indian Sign Language (ISL) tutor**. A learner signs in front of a phone or laptop camera, and SignSetu compares the sign with an **ISLRTC / INCLUDE reference**, telling them *exactly* what to fix, not just "right" or "wrong".

> 🎓 Final Year Project

## 🚀 Features

| | Feature | What it does |
|---|---|---|
| 🔤 | **Alphabet & Numbers** | Learn A–Z and 0–9 with a live hold check |
| 📚 | **Sign Dictionary** | 200+ ISL words from the INCLUDE dataset |
| 🎥 | **Practice Studio** | Live skeleton tracking with parameter-level feedback |
| ✍️ | **Fingerspelling** | Type any word or name and spell it letter by letter |
| 🧠 | **Quiz Mode** | Topic decks plus a "weak signs" deck |
| 📈 | **Progress Dashboard** | Accuracy, day streaks, badges and weak signs |
| 👨‍👩‍👧 | **Family Learners** | One account, several learners, synced across devices |
| 📱 | **Installable PWA** | Works like an app on phone and laptop |

## 📸 Screenshots

<div align="center">

| Login | Practice Studio |
|---|---|
| <img src="docs/screenshots/login.png" width="400"/> | <img src="docs/screenshots/practice-studio.png" width="400"/> |
| **Sign Dictionary** | **Quiz** |
| <img src="docs/screenshots/sign-dictionary.png" width="400"/> | <img src="docs/screenshots/quiz-question.png" width="400"/> |
| **Progress Dashboard** | **Family Learners** |
| <img src="docs/screenshots/progress-dashboard.png" width="400"/> | <img src="docs/screenshots/family-learners.png" width="400"/> |

</div>

## 🧠 How it works

```
📷 Camera ──► 🦴 MediaPipe Holistic ──► 📐 Normalise ──► 🔍 Assess vs reference ──► 💬 Feedback
              (in-browser landmarks)    (scale, position,   ✋ Handshape (finger curl)
                                         handedness,         🔄 Palm orientation (palm normal)
                                         mirroring, idle)    📍 Location (body zones)
                                                             〰️ Movement (DTW)
```

## 🛠️ Tech Stack

- **Frontend:** React + Vite + TypeScript, installable PWA
- **Vision:** MediaPipe Holistic, running fully in the browser
- **Accounts & sync:** Firebase Authentication + Firestore (optional, guest mode without it)
- **Data tools:** Python, Google Colab (for the 57 GB INCLUDE dataset)

## 📁 Project Structure

| Folder | What |
| --- | --- |
| `app/` | React + Vite + TS web app (PWA) |
| `tools/` | Python scripts: reference videos → landmark JSON |
| `docs/` | Landmark schema and project notes |
| `data/` | Local datasets and recordings (git-ignored) |

## ⚡ Quick Start

```bash
npm install        # from the repo root (or inside app/)
npm run dev        # open the localhost URL and allow camera access
npm test           # unit tests
npm run build      # production build + service worker
```

> 📷 The camera only works on `localhost` or HTTPS. For a phone, deploy (e.g. Vercel) or use `npm run dev -- --host` with an HTTPS tunnel.

<details>
<summary>🔐 <b>Accounts and synced progress (Firebase)</b></summary>

Sign-in (email or Google) and cross-device progress use Firebase. Without keys the app runs in guest mode.
Setup guide: [docs/firebase-setup.md](docs/firebase-setup.md). Keys go in `app/.env.local` (never committed).

</details>

<details>
<summary>🎬 <b>Make reference signs from videos</b></summary>

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r tools/requirements.txt
python tools/extract_landmarks.py path/to/mother.mp4 --gloss mother --source "<ISLRTC video URL>"
# or a whole folder (file names become sign ids):
python tools/extract_landmarks.py path/to/videos/ --out app/public/references
```

On Linux servers without a display you may need `libegl1` and `libgles2`.

</details>

<details>
<summary>📦 <b>Add the full ISL vocabulary (INCLUDE dataset)</b></summary>

INCLUDE is 57 GB, so it is processed in Google Colab:

1. Open `tools/colab/include_to_landmarks.ipynb` in [Google Colab](https://colab.research.google.com).
2. **Runtime → Run all** and allow Drive access. It processes one category at a time and resumes if Colab disconnects.
   Tip: set `ONLY_CATEGORIES = ['Greetings']` to test quickly.
3. Download `MyDrive/signsetu_include/signsetu_references.zip` and merge it (don't unzip over `app/public/references/`):
   ```bash
   python3 tools/merge_include.py ~/Downloads/signsetu_references.zip   # --dry-run to preview
   ```

The app reads `references/index.json`, so Learn, Dictionary and Practice cover every sign automatically.

</details>

## 🗺️ Roadmap

- [x] App scaffold, live skeleton capture, landmark normalisation + tests
- [x] Alphabet (A–Z) and Numbers (0–9) modules
- [x] Parameter assessors: handshape, orientation, location, movement (DTW)
- [x] 200+ words from the INCLUDE dataset
- [x] Fingerspelling practice
- [x] Quiz mode and progress dashboard
- [x] Login, family learners and synced progress
- [ ] Remaining INCLUDE vocabulary
- [ ] User study and evaluation
- [ ] Android app (Capacitor)
- [ ] Research paper 📝

## 🙏 Acknowledgements

- [ISLRTC](https://islrtc.nic.in) for the ISL dictionary
- [INCLUDE dataset](https://zenodo.org/records/4010759) for word-level ISL videos
- [MediaPipe](https://developers.google.com/mediapipe) for on-device landmark tracking

<div align="center">

### 💜 Made with love to make sign language accessible for everyone

⭐ **Star this repo if you like it!** ⭐

</div>
