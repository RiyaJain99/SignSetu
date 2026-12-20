<div align="center">

# 🤟 SignSetu

### *Bridging voices and hands — learn Indian Sign Language with real-time AI feedback*

<a href="https://sign-setu-nu.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-sign--setu--nu.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live demo"/></a>

[![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-PWA-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Holistic-0097A7?style=for-the-badge&logo=google&logoColor=white)](https://developers.google.com/mediapipe)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Python](https://img.shields.io/badge/Python-Tools-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)

**Sign to your camera → get feedback on handshape, palm orientation, location and movement → improve.**
🔒 Your video never leaves your device.

**[🌐 Try it live](https://sign-setu-nu.vercel.app)** · [How it works](#-how-it-works) · [Results](#-results) · [Quick start](#-quick-start)

</div>

---

## ✨ What is SignSetu?

**SignSetu** (*Setu* = bridge 🌉) is a camera-based **Indian Sign Language (ISL) tutor**. A learner signs in front of a phone or laptop camera, and SignSetu compares the sign with an **ISLRTC / INCLUDE reference**, telling them *exactly* what to fix, not just "right" or "wrong".

**Why it matters:** most ISL learners, including hearing parents of deaf children, learn from dictionary videos. A video shows the sign but can't tell you whether you made it correctly. Sign-recognition models answer *"which sign is this?"*. A learner needs to know *"what did I get wrong, and how do I fix it?"*. SignSetu answers that second question.

> 🎓 Final Year Project · Vellore Institute of Technology

## 🚀 Features

| | Feature | What it does |
|---|---|---|
| 🔤 | **Alphabet & Numbers** | Learn A–Z and 0–9 with a live hold check |
| 📚 | **Sign Dictionary** | 315 ISL words in 22 categories (INCLUDE + a public ISL video set) |
| 🎥 | **Practice Studio** | Live skeleton tracking with parameter-level feedback |
| ✍️ | **Fingerspelling** | Type any word or name and spell it letter by letter |
| 🧩 | **Sentence Builder** | Turns English into ISL gloss and shows each grammar rule it applied |
| 📖 | **Grammar Lessons** | 8 short lessons: time first, verb last, negation, questions and more |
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

```mermaid
flowchart LR
    A["📷 Camera"] --> B["🦴 MediaPipe Holistic<br/>landmarks, in the browser"]
    B --> C["📐 Normalise<br/>shoulder width, handedness, idle trim"]
    C --> D["🔍 Four checks<br/>against the reference sign"]
    D --> E["💬 One clear tip"]
```

Every attempt is checked on the four parts of a sign:

| Check | What it looks at | Example tip |
|---|---|---|
| ✋ **Handshape** | Finger curl, finger spread, thumb position (alphabet & numbers) | *"Straighten your index finger"* |
| 🔄 **Palm orientation** | Angle between your palm and the reference palm | *"Turn your palm to face the camera"* |
| 📍 **Location** | Where your hand is, mapped to 9 body zones (forehead, chin, chest…) | *"Move your hand to your chin"* |
| 〰️ **Movement** | Path length, direction, and shape via dynamic time warping (DTW) | *"Make the movement a little bigger"* |

- **Fair to every learner:** positions are measured in shoulder widths, so it doesn't matter how far you sit from the camera. Left-handed signers are mirrored and judged the same way.
- **One fix at a time:** if several checks fail, you get one tip for the most important one, plus a one-line summary of all four.
- **No misleading scores:** before recording, a framing check makes sure your shoulders and hands are in view (*"Sit back a little"*).

## 📊 Results

Offline evaluation on all 315 word references and 36 alphabet/number signs (December 2026):

| Test | Result |
|---|---|
| ✅ Same sign at a different speed or distance accepted | **96.7%** (1,219 / 1,260) |
| ❌ Wrong sign rejected | **98.0%** (96,931 / 98,910 pairs) |
| 📍 Hand held too low caught | **98.4%** (310 / 315) |
| 〰️ Movement too small caught | **99.7%** (314 / 315) |
| ✋ Correct alphabet/number handshape accepted | **85.7%** (389 / 454) |
| ✋ Wrong alphabet/number handshape accepted | **4.6%** (727 / 15,890) |

Most handshape mix-ups are genuine look-alikes in ISL, such as the letter **O** and the number **0**, or **2** and **V**.

> ℹ️ These tests use the reference clips and altered copies of them, not real learners. A learner study, with a fluent ISL signer as the rater, is planned.

## 🔒 Privacy

- Video is processed frame by frame **inside your browser** (MediaPipe via WebAssembly). It is never uploaded.
- Accounts are optional. Without sign-in, the app runs in guest mode.
- With sign-in, only your progress (scores, streaks, weak signs) is synced through Firebase.

## 🛠️ Tech Stack

- **Frontend:** React + Vite + TypeScript, Tailwind CSS, installable PWA
- **Vision:** MediaPipe Holistic, running fully in the browser
- **Assessment:** dependency-free TypeScript assessors, unit-tested with Vitest
- **Accounts & sync:** Firebase Authentication + Firestore (optional, guest mode without it)
- **Data tools:** Python, Google Colab (for the 57 GB INCLUDE dataset)
- **Hosting:** Vercel

## 📁 Project Structure

| Folder | What |
| --- | --- |
| `app/` | React + Vite + TS web app (PWA) |
| `tools/` | Python scripts: reference videos → landmark JSON |
| `docs/` | Landmark schema and project notes |
| `data/` | Local datasets and recordings (git-ignored) |

## ⚡ Quick Start

Just want to try it? Open **[sign-setu-nu.vercel.app](https://sign-setu-nu.vercel.app)** and allow camera access.

To run it locally:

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

## ⚠️ Known Limitations

- Handshape is checked for alphabet and number signs, but not yet inside word signs.
- References come from a small number of signers per word, and ISL varies by region.
- Learning gains haven't been measured with real learners yet (see Roadmap).

## 🗺️ Roadmap

- [x] App scaffold, live skeleton capture, landmark normalisation + tests
- [x] Alphabet (A–Z) and Numbers (0–9) modules
- [x] Parameter assessors: handshape, orientation, location, movement (DTW)
- [x] 315 words from INCLUDE and a public ISL video set
- [x] Fingerspelling practice
- [x] Sentence Builder and grammar lessons
- [x] Quiz mode and progress dashboard
- [x] Login, family learners and synced progress
- [x] Offline evaluation of the assessors
- [x] Live deployment on Vercel
- [ ] Handshape checks inside word signs
- [ ] Remaining INCLUDE vocabulary
- [ ] User study with a fluent ISL signer
- [ ] Android app (Capacitor)
- [ ] Research paper 📝 (draft in progress)

## 👩‍💻 Team

- **Riya Jain** · [@RiyaJain99](https://github.com/RiyaJain99)
- **Kashvi Agrawal** · [@kashviagrawal04](https://github.com/kashviagrawal04)

Guided by **Dr. Syamasudha Veeragandham**, School of Computer Science and Engineering, VIT Vellore.

## 🙏 Acknowledgements

- [ISLRTC](https://islrtc.nic.in) for the ISL dictionary
- [INCLUDE dataset](https://zenodo.org/records/4010759) for word-level ISL videos
- [MediaPipe](https://developers.google.com/mediapipe) for on-device landmark tracking

<div align="center">

### 💜 Made with love to make sign language accessible for everyone

**[🌐 Try SignSetu live](https://sign-setu-nu.vercel.app)** · ⭐ **Star this repo if you like it!** ⭐

</div>
