# Tamil SER — Internship MVP

A clinical-grade **Tamil Speech Emotion Recognition** workspace.

- **Frontend / API gateway** — Next.js 15 (App Router) + MongoDB + shadcn/ui
- **ML inference** — FastAPI service wrapping a Bidirectional-LSTM (`icssit_lstm_best.keras`)
  trained on **7,011 Tamil speech samples** over 7 emotions:
  `anger · disgust · fear · happy · neutral · sad · surprise`
- **Feature pipeline** — 13 MFCC + Δ + ΔΔ = **39 features × 246 frames**

The Next.js `/api/predict` route streams the raw `.wav` bytes to the FastAPI
service. If the ML service is offline, it gracefully falls back to a mock so
the UI never breaks.

---

## 1 · Repo layout

```
internship_mvp/
├── backend/                          ← FastAPI inference service
│   ├── inference_server.py           ← loads model once at startup
│   ├── icssit_preprocess.py          ← raw .wav → (1, 246, 39)
│   ├── icssit_config.json            ← preprocessing + model config
│   ├── icssit_label_encoder.pkl      ← sklearn LabelEncoder
│   ├── icssit_lstm_best.keras        ← trained Keras BiLSTM
│   └── requirements.txt
├── app/                              ← Next.js App Router
│   ├── api/[[...path]]/route.js      ← REAL fetch() to ML_SERVICE_URL + fallback
│   ├── page.js                       ← streams the .wav via FormData
│   ├── layout.js
│   ├── providers.js
│   └── globals.css
├── components/ui/                    ← shadcn/ui primitives (button, input, label, …)
├── .env.example
├── package.json
├── README.md                         ← you are here
└── VERCEL_DEPLOY.md                  ← production hosting guide
```

---

## 2 · Quick start in VS Code

### Prerequisites
- Python **3.10 – 3.12**
- Node.js **18.18+** (Next.js 15 requirement)
- MongoDB running locally (`mongod`) **or** an Atlas connection string
- `yarn` or `npm`

### Step 1 — clone & configure
```bash
git clone https://github.com/d-darshini/internship_mvp.git
cd internship_mvp
cp .env.example .env.local
# edit .env.local — set MONGO_URL & ML_SERVICE_URL if needed
```

### Step 2 — terminal **1**: start the FastAPI inference server
```bash
cd backend
python -m venv .venv
source .venv/bin/activate           # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn inference_server:app --host 0.0.0.0 --port 8000
```
First boot loads `icssit_lstm_best.keras` (~3 s) and runs a warm-up forward
pass. You should see:
```
[icssit] ready · classes=['anger','disgust','fear','happy','neutral','sad','surprise']
INFO:     Uvicorn running on http://0.0.0.0:8000
```

Sanity-check the service:
```bash
curl http://localhost:8000/health
curl http://localhost:8000/info
curl -F "file=@your_tamil_sample.wav" http://localhost:8000/predict
```

### Step 3 — terminal **2**: start the Next.js app
```bash
# from the repo root
npm install        # or: yarn install
npm run dev        # or: yarn dev
```
Open **http://localhost:3000** → sign up → upload a Tamil `.wav`.

The dashboard shows a **green “Live · icssit-lstm-v1.0”** pill when the
FastAPI service is reachable, and an **amber “Mock fallback”** pill when it
isn’t — so you can demo the UI even without the model running.

---

## 3 · API reference

### FastAPI (`http://localhost:8000`)
| Method | Path        | Purpose                                                |
| ------ | ----------- | ------------------------------------------------------ |
| GET    | `/health`   | liveness + `ready` flag                                |
| GET    | `/info`     | model + preprocessing metadata                         |
| POST   | `/predict`  | multipart/form-data, field `file` (.wav) → 7-class JSON|

Sample `/predict` response:
```json
{
  "emotions": { "Anger": 1.2, "Disgust": 0.4, "Fear": 0.3,
                "Happy": 95.7, "Neutral": 1.1, "Sad": 0.6, "Surprise": 0.7 },
  "dominant": "Happy",
  "confidence": 95.7,
  "durationSec": 3.142,
  "sampleRate": 22050,
  "features": "MFCC-13 + Δ + ΔΔ",
  "modelVersion": "icssit-lstm-v1.0",
  "timings": { "preprocess_ms": 38.4, "inference_ms": 22.1 }
}
```

### Next.js API gateway (`http://localhost:3000/api`)
| Method | Path                  | Body                                            |
| ------ | --------------------- | ----------------------------------------------- |
| POST   | `/api/auth/signup`    | `{ email, password, name }`                     |
| POST   | `/api/auth/signin`    | `{ email, password }`                           |
| GET    | `/api/profile`        | enriched with live `/info` from FastAPI         |
| POST   | `/api/predict`        | **multipart** `file` (.wav) + `userId`          |
| GET    | `/api/history?userId` | list of past predictions                        |
| DELETE | `/api/history?userId` | clear user’s history                            |

---

## 4 · How the preprocessing matches the model

The `Masking(mask_value=0.0)` input layer expects `(246, 39)` per sample. The
pipeline in `backend/icssit_preprocess.py` reproduces it exactly:

```
raw .wav
  → librosa.load(sr=22050, mono=True)        # resample to model rate
  → librosa.effects.trim(top_db=30)          # drop leading/trailing silence
  → librosa.feature.mfcc(n_mfcc=13, n_fft=2048, hop_length=512)
  → np.concatenate([mfcc, Δmfcc, ΔΔmfcc])    # 39 features
  → per-feature z-score normalization
  → pad/truncate to 246 frames (pad value = 0.0 — caught by Masking)
  → shape (1, 246, 39)
```

All knobs live in `backend/icssit_config.json`, so retraining → new config →
no code changes needed.

---

## 5 · Production deployment

See **[VERCEL_DEPLOY.md](./VERCEL_DEPLOY.md)** for the full walkthrough.
TL;DR — host the **Next.js** app on Vercel, host the **FastAPI** service on
Railway / Render / your university server (Vercel can’t run long-lived Python
inference workers), then set `ML_SERVICE_URL` in Vercel’s env vars.

---

## 6 · Troubleshooting

| Symptom                                                          | Fix                                                                                          |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Dashboard shows **amber “Mock fallback”** pill                   | FastAPI not reachable. Check `uvicorn` is running and `ML_SERVICE_URL` matches.              |
| `Preprocessing failed: Empty audio waveform`                      | The .wav is silent or corrupted. Try a longer, louder clip.                                  |
| `InconsistentVersionWarning: ... LabelEncoder from version 1.x`  | Harmless — the encoder is fully readable. Pin `scikit-learn==1.8.0` in `requirements.txt` to silence. |
| Predictions take >1 s on the first request                        | Cold-start TensorFlow init. Subsequent calls are typically <50 ms.                           |
| Mongo connection refused                                          | Start `mongod` locally or set `MONGO_URL` to an Atlas string in `.env.local`.                |
