# Tamil SER — Internship MVP · PRD

## Original problem statement
Sentiment / emotion analysis of Tamil speech. User had a Next.js MVP shell at
https://github.com/d-darshini/internship_mvp.git that previously used a mock
predictor. User supplied 4 model artifacts (model + label encoder; the
preprocess.py & config.json were 0-byte placeholders) and asked us to:
1. Build a FastAPI `inference_server.py` that loads the model once at startup
   and exposes a multipart `.wav` upload endpoint.
2. Pin `backend/requirements.txt`.
3. Replace `mockPredict()` in `app/api/[[...path]]/route.js` with a real
   `fetch()` to the Python service (configurable via `ML_SERVICE_URL`), with
   a mock fallback so the UI never breaks.
4. Update the frontend to stream the actual `.wav` bytes (not just metadata).
5. Final README with VS Code two-terminal run commands.
6. Vercel-deploy guide explaining the FastAPI service belongs on
   Railway / Render / a university server.

## Architecture
- **ML inference**: FastAPI + TensorFlow/Keras + librosa.
- **API gateway / dashboard**: Next.js 15 (App Router) + MongoDB.
- **Inference pipeline**:
  `wav → librosa.load(sr=22050) → trim → 13 MFCC + Δ + ΔΔ (39 feats)
       → per-feature z-score → pad/truncate to 246 frames → (1, 246, 39)`
- **Model**: BiLSTM (2 × 128 units) + Dense(64) + Dense(7 softmax).
  Confirmed input shape from the saved model is `(None, 246, 39)`; 7 classes
  decoded via the sklearn LabelEncoder.

## What's implemented (Jan 2026)
- `backend/inference_server.py` — `/health`, `/info`, `/predict` (multipart
  `.wav`), CORS, lifespan model load + warm-up forward pass.
- `backend/icssit_preprocess.py` — full pipeline reconstructed from the model
  architecture (the user's uploaded file was 0 bytes).
- `backend/icssit_config.json` — single source of truth for sr / n_mfcc /
  hop_length / max_frames / classes / model path.
- `backend/requirements.txt` — pinned tensorflow 2.21, librosa 0.11, fastapi
  0.115, scikit-learn 1.8.
- `nextjs/app/api/[[...path]]/route.js` — `realPredict()` does a real
  multipart `fetch()` to `ML_SERVICE_URL`; `mockPredict()` kept ONLY as a
  fallback when the ML service is unreachable. `/api/profile` now enriches
  its response with live data from `/info`.
- `nextjs/app/page.js` — upload streams the raw `.wav` bytes through
  `FormData`; header pill shows live/mock status; result panel surfaces
  `fallback: true` when mock is used.
- `nextjs/.env.example` — `MONGO_URL`, `DB_NAME`, `ML_SERVICE_URL`.
- `nextjs/README.md` — full VS Code 2-terminal setup, API ref, troubleshooting.
- `nextjs/VERCEL_DEPLOY.md` — Railway / Render / VM deploy + Vercel env vars.
- Supervisor inside this preview pod runs the FastAPI service on port 8001
  via `server.py → from inference_server import app`.

## Verified end-to-end
- `GET  /health`  → 200 `{ok:true, ready:true}`
- `GET  /info`    → 200 with sr=22050, n_features=39, max_frames=246, 7 classes
- `POST /predict` with three different synthetic wavs → three different
  dominant classes, valid 7-class probability distribution.
- Lint: 0 errors across backend Python and Next.js route handler.

## Backlog / next iterations
- P0 — Replace plaintext password storage with bcrypt + JWT.
- P1 — Add `librosa` energy/pitch sanity check to reject obviously-silent
  uploads before MFCC.
- P1 — Save the uploaded `.wav` to GridFS / S3 instead of throwing it away,
  so clinicians can re-play assessments.
- P2 — Streaming inference for >30 s clips (windowed inference + temporal
  smoothing).
- P2 — A confusion-matrix / class-frequency dashboard for the clinician
  (aggregate of all stored predictions).
