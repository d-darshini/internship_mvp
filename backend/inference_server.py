"""
ICSSIT Tamil SER — FastAPI Inference Service
=============================================
Loads the Bidirectional-LSTM (icssit_lstm_best.keras) and the sklearn
LabelEncoder ONCE at startup, then serves /predict for multipart .wav uploads.

Endpoints
---------
GET  /health         → liveness probe (also reports model load status)
GET  /info           → model + preprocessing config (used by Next.js for the
                       Dataset Context panel)
POST /predict        → multipart/form-data, field name `file` (.wav)
                       returns {emotions, dominant, confidence, ...}

Run locally
-----------
    cd backend
    pip install -r requirements.txt
    uvicorn inference_server:app --host 0.0.0.0 --port 8000

Production (Railway / Render / University server)
-------------------------------------------------
    uvicorn inference_server:app --host 0.0.0.0 --port $PORT
"""

from __future__ import annotations

import os
import pickle
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Dict

import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from icssit_preprocess import (
    CONFIG,
    MAX_FRAMES,
    N_FEATURES,
    SAMPLE_RATE,
    audio_duration_seconds,
    preprocess_wav,
)

BASE_DIR = Path(__file__).parent
MODEL_PATH = BASE_DIR / CONFIG["model_path"]
ENCODER_PATH = BASE_DIR / CONFIG["label_encoder_path"]

# Display labels shown in the React UI (capitalized form of encoder classes)
DISPLAY_LABELS = {
    "anger": "Anger",
    "disgust": "Disgust",
    "fear": "Fear",
    "happy": "Happy",
    "neutral": "Neutral",
    "sad": "Sad",
    "surprise": "Surprise",
}

_state: Dict[str, Any] = {"model": None, "label_encoder": None, "ready": False}


def _load_artifacts() -> None:
    # Suppress TF chatter before importing
    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
    from tensorflow.keras.models import load_model  # local import → faster boot

    print(f"[icssit] loading model from {MODEL_PATH} …")
    model = load_model(str(MODEL_PATH), compile=False)
    # Warm-up forward pass so the first real request is fast
    dummy = np.zeros((1, MAX_FRAMES, N_FEATURES), dtype=np.float32)
    _ = model.predict(dummy, verbose=0)

    print(f"[icssit] loading label encoder from {ENCODER_PATH} …")
    with ENCODER_PATH.open("rb") as f:
        label_encoder = pickle.load(f)

    _state["model"] = model
    _state["label_encoder"] = label_encoder
    _state["ready"] = True
    print(f"[icssit] ready · classes={list(label_encoder.classes_)}")


@asynccontextmanager
async def lifespan(app: FastAPI):  # noqa: ARG001
    _load_artifacts()
    yield
    _state.clear()


app = FastAPI(
    title="ICSSIT Tamil SER — Inference Service",
    version=CONFIG.get("model_version", "v1.0"),
    description="Bidirectional-LSTM Tamil Speech Emotion Recognition over MFCC+Δ+ΔΔ.",
    lifespan=lifespan,
)

# CORS — allow the Next.js dev server + any deployed origin via env var.
_allowed = os.environ.get("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _allowed],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "ok": True,
        "ready": _state["ready"],
        "model_version": CONFIG.get("model_version"),
        "time": time.time(),
    }


@app.get("/info")
def info() -> Dict[str, Any]:
    return {
        "model_version": CONFIG.get("model_version"),
        "architecture": CONFIG.get("architecture"),
        "language": CONFIG.get("language"),
        "training_corpus_size": CONFIG.get("training_corpus_size"),
        "sample_rate": SAMPLE_RATE,
        "n_features": N_FEATURES,
        "max_frames": MAX_FRAMES,
        "features": "MFCC-13 + Δ + ΔΔ (39 coefficients)",
        "classes": [DISPLAY_LABELS.get(c, c) for c in CONFIG.get("classes", [])],
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)) -> JSONResponse:
    if not _state["ready"]:
        raise HTTPException(status_code=503, detail="Model not loaded yet.")

    if not file.filename or not file.filename.lower().endswith(".wav"):
        raise HTTPException(status_code=400, detail="Only .wav uploads are supported.")

    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty upload.")

    t0 = time.perf_counter()
    try:
        x = preprocess_wav(raw)              # (1, 246, 39)
        duration = audio_duration_seconds(raw)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Preprocessing failed: {e}")

    t_pre = time.perf_counter() - t0

    t1 = time.perf_counter()
    probs = _state["model"].predict(x, verbose=0)[0]      # (7,)
    t_inf = time.perf_counter() - t1

    le = _state["label_encoder"]
    classes_raw = list(le.classes_)                       # ['anger', 'disgust', ...]

    emotions: Dict[str, float] = {}
    for cls, p in zip(classes_raw, probs):
        label = DISPLAY_LABELS.get(str(cls), str(cls).capitalize())
        emotions[label] = round(float(p) * 100.0, 2)

    dominant_idx = int(np.argmax(probs))
    dominant_raw = str(classes_raw[dominant_idx])
    dominant_label = DISPLAY_LABELS.get(dominant_raw, dominant_raw.capitalize())

    return JSONResponse(
        {
            "emotions": emotions,
            "dominant": dominant_label,
            "confidence": emotions[dominant_label],
            "durationSec": round(duration, 3),
            "sampleRate": SAMPLE_RATE,
            "features": f"MFCC-{CONFIG['n_mfcc']} + Δ + ΔΔ",
            "modelVersion": CONFIG.get("model_version", "icssit-lstm"),
            "timings": {
                "preprocess_ms": round(t_pre * 1000, 1),
                "inference_ms": round(t_inf * 1000, 1),
            },
        }
    )


# Convenience root
@app.get("/")
def root() -> Dict[str, Any]:
    return {
        "service": "icssit-tamil-ser",
        "docs": "/docs",
        "health": "/health",
        "info": "/info",
        "predict": "POST /predict (multipart .wav under field 'file')",
    }
