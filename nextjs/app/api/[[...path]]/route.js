import { NextResponse } from 'next/server'
import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'

const MONGO_URL = process.env.MONGO_URL
const DB_NAME = process.env.DB_NAME || 'tamil_ser'
// URL of the FastAPI inference service. Configure for prod via Vercel env var.
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000'

let cachedClient = null
async function getDb() {
  if (!cachedClient) {
    cachedClient = new MongoClient(MONGO_URL)
    await cachedClient.connect()
  }
  return cachedClient.db(DB_NAME)
}

const EMOTIONS = ['Anger', 'Happy', 'Sad', 'Neutral', 'Fear', 'Disgust', 'Surprise']

/* ------------------------------------------------------------------
 * Mock fallback — runs only when the FastAPI ML service is offline,
 * so the demo UI never breaks. Real path is realPredict() below.
 * ----------------------------------------------------------------*/
function hashString(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) { h = (h << 5) - h + s.charCodeAt(i); h |= 0 }
  return Math.abs(h)
}

function mockPredict({ filename, size, durationSec }) {
  const seed = hashString(`${filename}-${size}-${durationSec}`)
  const dominantIdx = seed % 7
  const raw = EMOTIONS.map((_, i) => {
    const distance = Math.min(Math.abs(i - dominantIdx), 7 - Math.abs(i - dominantIdx))
    const noise = ((seed >> (i * 3)) & 0xff) / 255
    return Math.max(0.05, 1 - distance * 0.18) + noise * 0.25
  })
  raw[dominantIdx] *= 2.2
  const sum = raw.reduce((a, b) => a + b, 0)
  const probs = raw.map((v) => v / sum)
  const result = {}
  EMOTIONS.forEach((e, i) => { result[e] = +(probs[i] * 100).toFixed(2) })
  const total = Object.values(result).reduce((a, b) => a + b, 0)
  result[EMOTIONS[dominantIdx]] = +(result[EMOTIONS[dominantIdx]] + (100 - total)).toFixed(2)
  return {
    emotions: result,
    dominant: EMOTIONS[dominantIdx],
    confidence: result[EMOTIONS[dominantIdx]],
    modelVersion: 'tamil-ser-lstm-v0.9-mock',
    sampleRate: 48000,
    features: 'MFCC-40',
    fallback: true,
  }
}

/** Real inference — streams the uploaded wav bytes to the FastAPI service. */
async function realPredict({ file, filename }) {
  const fd = new FormData()
  fd.append('file', file, filename)
  const r = await fetch(`${ML_SERVICE_URL}/predict`, { method: 'POST', body: fd })
  if (!r.ok) {
    const txt = await r.text().catch(() => '')
    throw new Error(`ML service ${r.status}: ${txt || r.statusText}`)
  }
  const data = await r.json()
  return { ...data, fallback: false }
}

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

async function readPath(request) {
  const url = new URL(request.url)
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean)
  return { parts, url }
}

export async function GET(request) {
  const { parts, url } = await readPath(request)
  try {
    if (parts[0] === 'health') return json({ ok: true, time: new Date().toISOString() })

    if (parts[0] === 'profile') {
      // Try to enrich with live info from the ML service; degrade gracefully.
      let live = null
      try {
        const r = await fetch(`${ML_SERVICE_URL}/info`, { cache: 'no-store' })
        if (r.ok) live = await r.json()
      } catch {}
      return json({
        datasetSize: live?.training_corpus_size ?? 7011,
        language: live?.language ?? 'Tamil',
        sampleRate: live?.sample_rate ?? 22050,
        features: live?.features ?? 'MFCC-13 + Δ + ΔΔ (39 coefficients)',
        model: live?.architecture ?? 'LSTM (Bidirectional, 2 layers, 128 units)',
        emotions: live?.classes ?? EMOTIONS,
        trainingSplit: { train: 5609, val: 701, test: 701 },
        status: live ? 'live' : 'mock-fallback',
        version: live?.model_version ?? 'v0.9-mock',
        mlServiceOnline: !!live,
      })
    }

    if (parts[0] === 'history') {
      const userId = url.searchParams.get('userId')
      if (!userId) return json({ items: [] })
      const db = await getDb()
      const items = await db.collection('predictions')
        .find({ userId }).sort({ createdAt: -1 }).limit(100).toArray()
      return json({ items: items.map(({ _id, ...rest }) => rest) })
    }

    return json({ error: 'Not found' }, 404)
  } catch (e) {
    return json({ error: e.message }, 500)
  }
}

export async function POST(request) {
  const { parts } = await readPath(request)
  try {
    const db = await getDb()

    if (parts[0] === 'auth' && parts[1] === 'signup') {
      const { email, password, name } = await request.json()
      if (!email || !password) return json({ error: 'Email and password required' }, 400)
      const existing = await db.collection('users').findOne({ email })
      if (existing) return json({ error: 'Account already exists. Please sign in.' }, 409)
      const user = {
        id: uuidv4(), email, password,
        name: name || email.split('@')[0],
        createdAt: new Date().toISOString(),
      }
      await db.collection('users').insertOne(user)
      const { password: _, ...safe } = user
      return json({ user: safe })
    }

    if (parts[0] === 'auth' && parts[1] === 'signin') {
      const { email, password } = await request.json()
      const u = await db.collection('users').findOne({ email })
      if (!u || u.password !== password) return json({ error: 'Invalid credentials' }, 401)
      const { password: _, _id, ...safe } = u
      return json({ user: safe })
    }

    if (parts[0] === 'predict') {
      // multipart upload from the dashboard
      const form = await request.formData()
      const file = form.get('file')
      const userId = form.get('userId')
      if (!userId) return json({ error: 'userId required' }, 400)
      if (!file || typeof file === 'string') return json({ error: 'file required' }, 400)

      const filename = file.name || 'upload.wav'
      const size = file.size || 0

      let prediction
      try {
        prediction = await realPredict({ file, filename })
      } catch (err) {
        console.warn('[predict] ML service offline → mock fallback:', err.message)
        const durationSec = Number(form.get('durationSec') || 0)
        prediction = mockPredict({ filename, size, durationSec })
      }

      const record = {
        id: uuidv4(), userId, filename, size,
        durationSec: prediction.durationSec ?? Number(form.get('durationSec') || 0),
        createdAt: new Date().toISOString(),
        ...prediction,
      }
      await db.collection('predictions').insertOne(record)
      const { _id, ...safe } = record
      return json({ prediction: safe })
    }

    return json({ error: 'Not found' }, 404)
  } catch (e) {
    return json({ error: e.message }, 500)
  }
}

export async function DELETE(request) {
  const { parts, url } = await readPath(request)
  try {
    if (parts[0] === 'history') {
      const userId = url.searchParams.get('userId')
      if (!userId) return json({ error: 'userId required' }, 400)
      const db = await getDb()
      await db.collection('predictions').deleteMany({ userId })
      return json({ ok: true })
    }
    return json({ error: 'Not found' }, 404)
  } catch (e) {
    return json({ error: e.message }, 500)
  }
}
