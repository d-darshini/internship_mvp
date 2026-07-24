"""
ICSSIT Tamil SER — Preprocessing Pipeline
==========================================
Reconstructs the EXACT preprocessing the icssit_lstm_best.keras model expects:

    raw .wav  →  load @ 22050 Hz mono
              →  13 MFCC (n_fft=2048, hop=512)
              →  ΔMFCC + ΔΔMFCC   (= 39 feature columns)
              →  per-feature z-score normalization
              →  pad / truncate to 246 frames (mask value 0.0)
              →  shape (1, 246, 39)  ready for model.predict()

The model's first layer is Masking(mask_value=0.0) over (246, 39) input,
followed by 2 LSTM layers and a Dense(7) softmax head. This module returns
a tensor exactly in that shape.
"""

from __future__ import annotations

import io
import json
import os
from pathlib import Path
from typing import Tuple

import librosa
import numpy as np

_CONFIG_PATH = Path(__file__).parent / "icssit_config.json"
with _CONFIG_PATH.open("r") as _f:
    CONFIG = json.load(_f)

SAMPLE_RATE: int = CONFIG["sample_rate"]
N_MFCC: int = CONFIG["n_mfcc"]
N_FFT: int = CONFIG["n_fft"]
HOP_LENGTH: int = CONFIG["hop_length"]
WIN_LENGTH: int = CONFIG["win_length"]
USE_DELTAS: bool = CONFIG["use_deltas"]
N_FEATURES: int = CONFIG["n_features"]
MAX_FRAMES: int = CONFIG["max_frames"]
MASK_VALUE: float = CONFIG["mask_value"]


def load_wav(source) -> Tuple[np.ndarray, int]:
    """Load a .wav file (path, file-like, or raw bytes) at the model's sample rate."""
    if isinstance(source, (bytes, bytearray)):
        source = io.BytesIO(source)
    y, sr = librosa.load(source, sr=SAMPLE_RATE, mono=True)
    if y.size == 0:
        raise ValueError("Empty audio waveform.")
    # Trim leading/trailing silence — small win for short clips
    y, _ = librosa.effects.trim(y, top_db=30)
    if y.size == 0:
        raise ValueError("Audio is entirely silent after trimming.")
    return y, sr


def extract_mfcc_features(y: np.ndarray, sr: int = SAMPLE_RATE) -> np.ndarray:
    """Compute MFCC + Δ + ΔΔ → (frames, 39)."""
    mfcc = librosa.feature.mfcc(
        y=y,
        sr=sr,
        n_mfcc=N_MFCC,
        n_fft=N_FFT,
        hop_length=HOP_LENGTH,
        win_length=WIN_LENGTH,
    )  # (13, frames)

    if USE_DELTAS:
        delta = librosa.feature.delta(mfcc, order=1)
        delta2 = librosa.feature.delta(mfcc, order=2)
        feats = np.concatenate([mfcc, delta, delta2], axis=0)  # (39, frames)
    else:
        feats = mfcc

    feats = feats.T  # (frames, 39)
    assert feats.shape[1] == N_FEATURES, (
        f"Expected {N_FEATURES} feature columns, got {feats.shape[1]}"
    )
    return feats.astype(np.float32)


def normalize_features(feats: np.ndarray) -> np.ndarray:
    """Per-feature z-score normalization across the time axis."""
    mean = feats.mean(axis=0, keepdims=True)
    std = feats.std(axis=0, keepdims=True) + 1e-8
    return ((feats - mean) / std).astype(np.float32)


def pad_or_truncate(feats: np.ndarray, max_frames: int = MAX_FRAMES) -> np.ndarray:
    """Pad with MASK_VALUE or truncate to (max_frames, n_features)."""
    n_frames, n_feat = feats.shape
    if n_frames >= max_frames:
        return feats[:max_frames]
    pad = np.full(
        (max_frames - n_frames, n_feat),
        fill_value=MASK_VALUE,
        dtype=np.float32,
    )
    return np.concatenate([feats, pad], axis=0)


def preprocess_wav(source) -> np.ndarray:
    """
    Full pipeline: raw wav → (1, 246, 39) float32 tensor ready for model.predict().

    `source` may be a filesystem path, a file-like object, or raw bytes.
    """
    y, sr = load_wav(source)
    feats = extract_mfcc_features(y, sr)
    feats = normalize_features(feats)
    feats = pad_or_truncate(feats, MAX_FRAMES)
    return np.expand_dims(feats, axis=0)  # (1, 246, 39)


def audio_duration_seconds(source) -> float:
    """Helper for the API to report duration without re-loading."""
    y, sr = load_wav(source)
    return float(len(y) / sr)


__all__ = [
    "CONFIG",
    "SAMPLE_RATE",
    "N_MFCC",
    "N_FEATURES",
    "MAX_FRAMES",
    "load_wav",
    "extract_mfcc_features",
    "normalize_features",
    "pad_or_truncate",
    "preprocess_wav",
    "audio_duration_seconds",
]
