# Deploying Tamil SER to production

Vercel is perfect for the Next.js + MongoDB layer, but it **cannot run the
FastAPI inference service** (TensorFlow + librosa exceed the Vercel function
size/cold-start limits, and the model needs a long-lived process). So the
production architecture is:

```
   ┌───────────────────────┐                ┌────────────────────────────┐
   │  Vercel (Next.js)     │  ── HTTPS ──▶ │ Railway / Render / Uni box  │
   │  /api/predict route   │   multipart   │ FastAPI + Keras + librosa   │
   │  MongoDB Atlas        │ ◀──  JSON  ── │ icssit_lstm_best.keras      │
   └───────────────────────┘                └────────────────────────────┘
```

---

## A · Deploy the FastAPI service (pick ONE)

### Option 1 — Railway (recommended, free trial)

1. Push the repo to GitHub.
2. <https://railway.app/new> → **Deploy from GitHub repo**.
3. After import:
   - **Root Directory** → `backend`
   - **Build command** → `pip install -r requirements.txt`
   - **Start command** → `uvicorn inference_server:app --host 0.0.0.0 --port $PORT`
4. **Variables** tab → optional:
   - `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`
5. Wait for the build (~3 min — TensorFlow is chunky), then copy the public
   URL Railway gives you, e.g. `https://tamil-ser-api.up.railway.app`.
6. Sanity check:
   ```bash
   curl https://tamil-ser-api.up.railway.app/health
   ```

### Option 2 — Render

Identical knobs — **New Web Service** → connect repo →
- Root: `backend`
- Build: `pip install -r requirements.txt`
- Start: `uvicorn inference_server:app --host 0.0.0.0 --port $PORT`
- Instance type: **Standard** (free tier may OOM during TF load).

### Option 3 — Your university server / a VM

```bash
git clone https://github.com/d-darshini/internship_mvp.git
cd internship_mvp/backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# behind nginx/systemd:
uvicorn inference_server:app --host 0.0.0.0 --port 8000 --workers 1
```
Expose port 8000 (or terminate TLS via nginx) and grab the resulting URL.

---

## B · Deploy the Next.js app on Vercel

1. **MongoDB Atlas** — create a free M0 cluster, get the SRV connection
   string, allow `0.0.0.0/0` in Network Access (or restrict to Vercel egress
   ranges).
2. <https://vercel.com/new> → import the GitHub repo.
3. **Framework preset** = *Next.js* (auto-detected).
4. **Environment Variables** — add three:

   | Key              | Value                                            |
   | ---------------- | ------------------------------------------------ |
   | `MONGO_URL`      | `mongodb+srv://USER:PASS@cluster.xxxx.mongodb.net` |
   | `DB_NAME`        | `tamil_ser`                                      |
   | `ML_SERVICE_URL` | `https://tamil-ser-api.up.railway.app` *(from step A)* |

5. Click **Deploy**.
6. Open the deployed URL → sign up → upload a Tamil `.wav`.
   The header pill should read **“Live · icssit-lstm-v1.0”**.

---

## C · Verifying production end-to-end

```bash
# 1. ML service healthy?
curl https://<ml-url>/health
curl https://<ml-url>/info

# 2. Next.js gateway forwards correctly?
curl -F "file=@sample.wav" -F "userId=test-user" \
     https://<vercel-app>.vercel.app/api/predict
```

You should get a JSON body with `"fallback": false` and a real `modelVersion`
of `icssit-lstm-v1.0`. If it shows `"fallback": true`, your `ML_SERVICE_URL`
isn’t reachable from Vercel’s edge — double-check the URL, CORS, and that the
Railway/Render service is not asleep.

---

## D · Cost & scaling notes

| Component        | Free tier?                    | Watch out for                                  |
| ---------------- | ----------------------------- | ---------------------------------------------- |
| Vercel hobby     | ✅                            | 10 s function timeout (we’re well under it)    |
| MongoDB Atlas M0 | ✅                            | 512 MB storage                                 |
| Railway          | ✅ trial → $5/mo               | ~700 MB RAM needed for TF + librosa            |
| Render free      | ✅ but **sleeps after 15 min** | Cold start ≈ 30 s — Standard tier avoids this  |

For an internship demo, **Railway Hobby ($5/mo) + Vercel Hobby + Atlas M0**
is the sweet spot.
