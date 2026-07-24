'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Mic2, ShieldCheck, Sparkles, LogOut, UploadCloud, FileAudio, History as HistoryIcon,
  Activity, BarChart3, Brain, ChevronRight, CheckCircle2, Trash2, Loader2, Database, Cpu,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast, Toaster } from 'sonner'

const EMOTIONS = ['Anger', 'Happy', 'Sad', 'Neutral', 'Fear', 'Disgust', 'Surprise']
const EMOTION_META = {
  Anger:   { color: '#ef4444', glow: 'rgba(239,68,68,0.45)',  emoji: '😠' },
  Happy:   { color: '#10b981', glow: 'rgba(16,185,129,0.45)', emoji: '😄' },
  Sad:     { color: '#3b82f6', glow: 'rgba(59,130,246,0.45)', emoji: '😢' },
  Neutral: { color: '#94a3b8', glow: 'rgba(148,163,184,0.45)', emoji: '😐' },
  Fear:    { color: '#a855f7', glow: 'rgba(168,85,247,0.45)', emoji: '😨' },
  Disgust: { color: '#f59e0b', glow: 'rgba(245,158,11,0.45)', emoji: '🤢' },
  Surprise:{ color: '#ec4899', glow: 'rgba(236,72,153,0.45)', emoji: '😲' },
}

/* =========================  AUTH PORTAL  ========================= */
function AuthPortal({ onAuth }) {
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const r = await fetch(`/api/auth/${mode === 'signin' ? 'signin' : 'signup'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Failed')
      toast.success(mode === 'signin' ? 'Welcome back' : 'Account created')
      onAuth(data.user)
    } catch (err) { toast.error(err.message) } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 dot-grid">
      <div className="relative w-full max-w-5xl grid lg:grid-cols-2 gap-8 items-center">
        <div className="hidden lg:flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl glass-strong flex items-center justify-center btn-glow">
              <Mic2 className="w-6 h-6 text-purple-300" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.25em] text-purple-300/70">Mental Health Portal</div>
              <div className="text-2xl font-bold text-gradient" style={{fontFamily:'Space Grotesk'}}>Tamil SER</div>
            </div>
          </div>
          <h1 className="text-5xl leading-[1.05] font-extrabold tracking-tight" style={{fontFamily:'Space Grotesk'}}>
            Decode <span className="text-gradient">emotion</span><br/> from Tamil voice with clinical precision.
          </h1>
          <p className="text-purple-100/70 text-lg max-w-md">
            A premium analytics workspace powered by a bidirectional LSTM trained on <span className="text-emerald-400 font-semibold">7,011</span> Tamil speech recordings with MFCC + Δ + ΔΔ features.
          </p>
          <div className="grid grid-cols-3 gap-3 mt-2 max-w-md">
            {[
              { k: '7,011', v: 'Tamil files' },
              { k: '7', v: 'Emotions' },
              { k: '39', v: 'MFCC feats' },
            ].map((s) => (
              <div key={s.v} className="glass rounded-xl p-3">
                <div className="text-xl font-bold text-white">{s.k}</div>
                <div className="text-xs text-purple-200/60">{s.v}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-purple-200/60 mt-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Privacy-first · Local inference ready · Internship MVP
          </div>
        </div>

        <div className="glass-strong rounded-3xl p-8 sm:p-10 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full blur-3xl" style={{background:'radial-gradient(closest-side, rgba(168,85,247,0.45), transparent)'}} />
          <div className="flex items-center justify-between mb-7 relative">
            <div className="text-sm tracking-widest uppercase text-purple-300/70">Secure Access</div>
            <div className="flex p-1 rounded-full bg-black/30 border border-purple-500/20">
              <button data-testid="auth-signin-tab" onClick={() => setMode('signin')} className={`px-4 py-1.5 text-sm rounded-full transition ${mode==='signin' ? 'bg-purple-500 text-white' : 'text-purple-200/70'}`}>Sign In</button>
              <button data-testid="auth-signup-tab" onClick={() => setMode('signup')} className={`px-4 py-1.5 text-sm rounded-full transition ${mode==='signup' ? 'bg-purple-500 text-white' : 'text-purple-200/70'}`}>Create</button>
            </div>
          </div>
          <h2 className="text-3xl font-bold mb-1" style={{fontFamily:'Space Grotesk'}}>
            {mode === 'signin' ? 'Welcome back, clinician.' : 'Begin your assessment journey.'}
          </h2>
          <p className="text-purple-200/60 mb-6 text-sm">Enter the workspace to analyze Tamil speech samples.</p>
          <form onSubmit={submit} className="space-y-4 relative">
            {mode === 'signup' && (
              <div>
                <Label className="text-purple-200/80 text-xs uppercase tracking-wider">Full Name</Label>
                <Input data-testid="auth-name-input" value={name} onChange={(e)=>setName(e.target.value)} placeholder="Dr. Priya Ramesh" className="mt-1.5 bg-black/40 border-purple-500/30 text-white placeholder:text-purple-200/30 h-12 rounded-xl" />
              </div>
            )}
            <div>
              <Label className="text-purple-200/80 text-xs uppercase tracking-wider">Email</Label>
              <Input data-testid="auth-email-input" type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="you@clinic.in" className="mt-1.5 bg-black/40 border-purple-500/30 text-white placeholder:text-purple-200/30 h-12 rounded-xl" />
            </div>
            <div>
              <Label className="text-purple-200/80 text-xs uppercase tracking-wider">Password</Label>
              <Input data-testid="auth-password-input" type="password" required value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="••••••••••" className="mt-1.5 bg-black/40 border-purple-500/30 text-white placeholder:text-purple-200/30 h-12 rounded-xl" />
            </div>
            <Button data-testid="auth-submit-btn" type="submit" disabled={loading} className="w-full h-12 rounded-xl bg-gradient-to-r from-purple-600 to-violet-700 hover:from-purple-500 hover:to-violet-600 text-white font-semibold btn-glow text-base">
              {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
              {mode === 'signin' ? 'Enter Workspace' : 'Create Account'}
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </form>
          <div className="mt-6 text-xs text-purple-200/40 text-center">By continuing you acknowledge the MVP analytics agreement.</div>
        </div>
      </div>
    </div>
  )
}

/* =========================  ANALYTICS BAR  ========================= */
function AnalyticsBar({ emotions, dominant }) {
  const items = useMemo(() => EMOTIONS.map((e) => ({ name: e, value: emotions?.[e] ?? 0 })).sort((a, b) => b.value - a.value), [emotions])
  return (
    <div className="space-y-3" data-testid="emotion-bars">
      {items.map((it) => {
        const meta = EMOTION_META[it.name]
        const isDom = it.name === dominant
        return (
          <div key={it.name} className="group">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className="text-lg">{meta.emoji}</span>
                <span className={`text-sm font-semibold ${isDom ? 'text-white' : 'text-purple-100/80'}`}>{it.name}</span>
                {isDom && <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">Dominant</span>}
              </div>
              <span className="text-sm tabular-nums font-bold" style={{ color: meta.color }}>{it.value.toFixed(2)}%</span>
            </div>
            <div className="relative h-3 rounded-full bg-black/50 border border-purple-500/15 overflow-hidden bar-anim">
              <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(2, it.value)}%`, background: `linear-gradient(90deg, ${meta.color}99, ${meta.color})`, boxShadow: `0 0 18px ${meta.glow}` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* =========================  HISTORY LOGS  ========================= */
function HistoryLogs({ items, onClear }) {
  if (!items?.length) {
    return (
      <div className="text-center py-12 text-purple-200/50 text-sm" data-testid="history-empty">
        <HistoryIcon className="w-8 h-8 mx-auto mb-2 opacity-40" />
        No assessments yet. Upload a Tamil .wav file to begin.
      </div>
    )
  }
  return (
    <div className="overflow-hidden rounded-xl border border-purple-500/15" data-testid="history-table">
      <div className="flex items-center justify-between px-4 py-2.5 bg-black/30 border-b border-purple-500/15">
        <div className="text-xs uppercase tracking-widest text-purple-200/60">{items.length} session{items.length>1?'s':''}</div>
        <button data-testid="history-clear-btn" onClick={onClear} className="text-xs text-red-300/80 hover:text-red-300 flex items-center gap-1"><Trash2 className="w-3 h-3" /> Clear log</button>
      </div>
      <div className="max-h-[340px] overflow-y-auto scrollbar-thin">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-black/60 backdrop-blur text-[10px] uppercase tracking-widest text-purple-300/60">
            <tr><th className="text-left px-4 py-2.5">File</th><th className="text-left px-4 py-2.5">Time</th><th className="text-left px-4 py-2.5">Dominant</th><th className="text-right px-4 py-2.5">Confidence</th></tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const meta = EMOTION_META[it.dominant] || EMOTION_META.Neutral
              return (
                <tr key={it.id} className="border-t border-purple-500/10 hover:bg-purple-500/5">
                  <td className="px-4 py-3"><div className="flex items-center gap-2"><FileAudio className="w-4 h-4 text-purple-300/80" /><span className="text-purple-100/90 truncate max-w-[180px]">{it.filename}</span></div></td>
                  <td className="px-4 py-3 text-purple-200/60 text-xs">{new Date(it.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3"><span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full" style={{ color: meta.color, background: `${meta.color}1a`, border: `1px solid ${meta.color}40` }}><span>{meta.emoji}</span>{it.dominant}</span></td>
                  <td className="px-4 py-3 text-right tabular-nums font-bold" style={{ color: meta.color }}>{it.confidence?.toFixed(2)}%</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* =========================  DROPZONE  ========================= */
function Dropzone({ onFile, busy }) {
  const inputRef = useRef(null)
  const [drag, setDrag] = useState(false)
  const pick = () => inputRef.current?.click()
  const handle = (f) => {
    if (!f) return
    if (!f.name.toLowerCase().endsWith('.wav')) { toast.error('Only .wav files are supported'); return }
    onFile(f)
  }
  return (
    <div
      data-testid="speech-dropzone"
      onDragOver={(e)=>{e.preventDefault(); setDrag(true)}}
      onDragLeave={()=>setDrag(false)}
      onDrop={(e)=>{ e.preventDefault(); setDrag(false); handle(e.dataTransfer.files?.[0]) }}
      onClick={pick}
      className={`relative cursor-pointer rounded-2xl p-8 text-center transition-all border-2 border-dashed ${drag ? 'border-purple-400 bg-purple-500/10' : 'border-purple-500/30 bg-black/30 hover:border-purple-400/60 hover:bg-purple-500/5'}`}
    >
      <input data-testid="speech-file-input" ref={inputRef} type="file" accept=".wav,audio/wav" hidden onChange={(e)=>handle(e.target.files?.[0])} />
      <div className="w-14 h-14 mx-auto rounded-2xl glass flex items-center justify-center mb-4 pulse-ring">
        <UploadCloud className="w-7 h-7 text-purple-300" />
      </div>
      <div className="font-semibold text-white">{busy ? 'Analyzing speech sample…' : 'Drop a Tamil .wav file'}</div>
      <div className="text-xs text-purple-200/60 mt-1">or click to browse · streamed to LSTM inference</div>
    </div>
  )
}

/* =========================  DASHBOARD  ========================= */
function Dashboard({ user, onSignOut }) {
  const [profile, setProfile] = useState(null)
  const [history, setHistory] = useState([])
  const [busy, setBusy] = useState(false)
  const [current, setCurrent] = useState(null)
  const [stage, setStage] = useState('idle')
  const [currentFile, setCurrentFile] = useState(null)

  const loadHistory = async () => {
    const r = await fetch(`/api/history?userId=${user.id}`)
    const d = await r.json()
    setHistory(d.items || [])
  }

  useEffect(() => { fetch('/api/profile').then(r=>r.json()).then(setProfile); loadHistory() }, [])

  const getDuration = (file) => new Promise((res) => {
    try {
      const url = URL.createObjectURL(file)
      const a = new Audio()
      a.src = url
      a.onloadedmetadata = () => { res(a.duration || 0); URL.revokeObjectURL(url) }
      a.onerror = () => res(0)
    } catch { res(0) }
  })

  const onFile = async (file) => {
    setBusy(true); setCurrent(null); setCurrentFile(file)
    try {
      setStage('reading'); await new Promise(r=>setTimeout(r, 250))
      const durationSec = await getDuration(file)
      setStage('extracting'); await new Promise(r=>setTimeout(r, 250))
      setStage('inferring')

      // Stream the actual wav bytes to /api/predict (which forwards to FastAPI)
      const fd = new FormData()
      fd.append('file', file, file.name)
      fd.append('userId', user.id)
      fd.append('durationSec', String(durationSec))

      const r = await fetch('/api/predict', { method: 'POST', body: fd })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Inference failed')

      setStage('done')
      setCurrent(d.prediction)
      loadHistory()
      const note = d.prediction.fallback ? ' (mock — ML service offline)' : ''
      toast.success(`Detected: ${d.prediction.dominant} (${d.prediction.confidence.toFixed(1)}%)${note}`)
    } catch (e) { toast.error(e.message); setStage('idle') } finally { setBusy(false) }
  }

  const clearHistory = async () => {
    await fetch(`/api/history?userId=${user.id}`, { method: 'DELETE' })
    loadHistory(); toast.success('History cleared')
  }

  const modelBadge = profile?.mlServiceOnline
    ? <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live · {profile?.version}</span>
    : <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" /> Mock fallback</span>

  return (
    <div className="min-h-screen" data-testid="dashboard-root">
      <header className="sticky top-0 z-30 glass-strong border-b border-purple-500/20">
        <div className="max-w-[1500px] mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl glass flex items-center justify-center"><Mic2 className="w-5 h-5 text-purple-300" /></div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-purple-300/70">Mental Health Portal</div>
              <div className="font-bold text-gradient text-lg leading-none" style={{fontFamily:'Space Grotesk'}}>Tamil SER</div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs">
            {modelBadge}
            <span className="px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-200">{profile?.datasetSize?.toLocaleString() || '7,011'} baseline</span>
            <span className="px-3 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-200">{profile?.features || 'MFCC-39'}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs text-purple-200/60">Signed in</div>
              <div className="text-sm font-semibold text-white">{user.name || user.email}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-violet-700 flex items-center justify-center font-bold text-white">{(user.name||user.email)[0].toUpperCase()}</div>
            <Button data-testid="sign-out-btn" onClick={onSignOut} variant="ghost" className="text-purple-200/80 hover:text-white hover:bg-purple-500/10"><LogOut className="w-4 h-4 mr-1.5" /> Sign Out</Button>
          </div>
        </div>
      </header>

      <main className="max-w-[1500px] mx-auto px-6 py-8 grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 space-y-6">
          <div className="glass-strong rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-4"><UploadCloud className="w-4 h-4 text-purple-300" /><h3 className="font-bold tracking-tight" style={{fontFamily:'Space Grotesk'}}>Speech Intake</h3></div>
            <Dropzone onFile={onFile} busy={busy} />
            {currentFile && (
              <div className="mt-4 flex items-center justify-between text-xs bg-black/30 rounded-lg px-3 py-2 border border-purple-500/15">
                <div className="flex items-center gap-2 truncate"><FileAudio className="w-4 h-4 text-purple-300" /><span className="truncate text-purple-100/90">{currentFile.name}</span></div>
                <span className="text-purple-200/60">{(currentFile.size/1024).toFixed(1)} KB</span>
              </div>
            )}
          </div>

          <div className="glass-strong rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-4"><Database className="w-4 h-4 text-emerald-300" /><h3 className="font-bold tracking-tight" style={{fontFamily:'Space Grotesk'}}>Dataset Context</h3></div>
            <div className="space-y-3 text-sm">
              {[
                ['Corpus size', profile ? `${profile.datasetSize.toLocaleString()} files` : '—'],
                ['Language', profile?.language || '—'],
                ['Sample rate', profile ? `${profile.sampleRate.toLocaleString()} Hz` : '—'],
                ['Features', profile?.features || '—'],
                ['Architecture', profile?.model || '—'],
                ['Train / Val / Test', profile ? `${profile.trainingSplit.train} / ${profile.trainingSplit.val} / ${profile.trainingSplit.test}` : '—'],
              ].map(([k,v]) => (
                <div key={k} className="flex items-start justify-between gap-4 border-b border-purple-500/10 pb-2 last:border-0">
                  <span className="text-purple-200/60 text-xs uppercase tracking-wider">{k}</span>
                  <span className="text-purple-50 text-right text-xs font-semibold">{v}</span>
                </div>
              ))}
              <div className="flex items-center gap-2 pt-1">
                <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${profile?.mlServiceOnline ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                <span className={`text-xs ${profile?.mlServiceOnline ? 'text-emerald-300/80' : 'text-amber-300/80'}`}>
                  {profile?.mlServiceOnline ? 'Live LSTM inference active' : 'ML service offline — using mock fallback'}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-8 space-y-6">
          <div className="glass-strong rounded-3xl p-6 relative overflow-hidden">
            <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full blur-3xl opacity-50" style={{background:'radial-gradient(closest-side, rgba(168,85,247,0.5), transparent)'}} />
            <div className="flex items-center justify-between mb-5 relative">
              <div className="flex items-center gap-2"><Brain className="w-4 h-4 text-purple-300" /><h3 className="font-bold tracking-tight" style={{fontFamily:'Space Grotesk'}}>Intelligence Layer</h3></div>
              {current && (<div className="text-xs text-purple-200/60">Model · <span className="text-emerald-300 font-semibold">{current.modelVersion}</span></div>)}
            </div>

            {busy && (
              <div className="relative" data-testid="inference-progress">
                <div className="flex items-center gap-3 mb-4"><Loader2 className="w-5 h-5 text-purple-300 animate-spin" /><span className="text-purple-100/80">{stage==='reading'?'Decoding audio waveform…':stage==='extracting'?'Extracting MFCC + Δ + ΔΔ (39 coeffs)…':'Forwarding through bidirectional LSTM…'}</span></div>
                <div className="space-y-2">
                  {['reading','extracting','inferring'].map((s, i) => (
                    <div key={s} className="flex items-center gap-3 text-xs">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center border ${stage===s?'border-purple-400 bg-purple-500/30':'border-purple-500/30 bg-black/30'}`}>
                        {['reading','extracting','inferring'].indexOf(stage) > i ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : <span className="text-[10px]">{i+1}</span>}
                      </div>
                      <span className="text-purple-100/80">{s==='reading'?'Waveform ingestion':s==='extracting'?'MFCC extraction':'LSTM inference'}</span>
                      <div className="flex-1 h-1 rounded-full bg-black/40 overflow-hidden">{stage===s && <div className="h-full shimmer" />}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!busy && current && (
              <div className="grid md:grid-cols-5 gap-6" data-testid="inference-result">
                <div className="md:col-span-2">
                  <div className="rounded-2xl p-5 border border-purple-500/20 bg-black/30">
                    <div className="text-xs uppercase tracking-widest text-purple-300/60 mb-2">Dominant Emotion</div>
                    <div className="flex items-center gap-3">
                      <div className="text-5xl">{EMOTION_META[current.dominant].emoji}</div>
                      <div>
                        <div className="text-3xl font-extrabold" style={{ color: EMOTION_META[current.dominant].color, fontFamily:'Space Grotesk' }} data-testid="dominant-emotion">{current.dominant}</div>
                        <div className="text-sm text-purple-200/70">Confidence <span className="font-bold" style={{ color: EMOTION_META[current.dominant].color }}>{current.confidence.toFixed(2)}%</span></div>
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div className="glass rounded-lg p-2.5"><div className="text-purple-200/50 uppercase tracking-wider text-[10px]">Sample rate</div><div className="text-white font-semibold">{current.sampleRate?.toLocaleString()} Hz</div></div>
                      <div className="glass rounded-lg p-2.5"><div className="text-purple-200/50 uppercase tracking-wider text-[10px]">Features</div><div className="text-white font-semibold">{current.features}</div></div>
                    </div>
                    {current.fallback && <div className="mt-3 text-[10px] text-amber-300 uppercase tracking-widest">⚠ mock fallback — start backend</div>}
                  </div>
                </div>
                <div className="md:col-span-3">
                  <div className="flex items-center gap-2 mb-3"><BarChart3 className="w-4 h-4 text-purple-300" /><div className="text-xs uppercase tracking-widest text-purple-300/60">7-Class Probability Matrix</div></div>
                  <AnalyticsBar emotions={current.emotions} dominant={current.dominant} />
                </div>
              </div>
            )}

            {!busy && !current && (
              <div className="py-10 text-center" data-testid="inference-empty">
                <Cpu className="w-10 h-10 text-purple-400/50 mx-auto mb-3" />
                <div className="text-purple-100/80 font-semibold">Awaiting input</div>
                <div className="text-xs text-purple-200/50 mt-1">Upload a Tamil .wav recording on the left to see the emotion analysis.</div>
              </div>
            )}
          </div>

          <div className="glass-strong rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-4"><HistoryIcon className="w-4 h-4 text-purple-300" /><h3 className="font-bold tracking-tight" style={{fontFamily:'Space Grotesk'}}>Assessment History</h3><div className="ml-auto flex items-center gap-2 text-xs text-purple-200/50"><Activity className="w-3.5 h-3.5" /> persisted</div></div>
            <HistoryLogs items={history} onClear={clearHistory} />
          </div>
        </section>
      </main>

      <footer className="max-w-[1500px] mx-auto px-6 py-6 text-xs text-purple-200/40 flex items-center justify-between">
        <span>© {new Date().getFullYear()} Tamil SER · Internship MVP</span>
        <span>Crafted for clinical-grade emotion analytics · v1.0</span>
      </footer>
    </div>
  )
}

/* =========================  APP ROOT  ========================= */
function App() {
  const [user, setUser] = useState(null)
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    try { const raw = localStorage.getItem('tamil-ser-user'); if (raw) setUser(JSON.parse(raw)) } catch {}
    setHydrated(true)
  }, [])
  const handleAuth = (u) => { setUser(u); try { localStorage.setItem('tamil-ser-user', JSON.stringify(u)) } catch {} }
  const signOut = () => { setUser(null); try { localStorage.removeItem('tamil-ser-user') } catch {} }
  if (!hydrated) return null
  return (
    <>
      <Toaster theme="dark" position="top-right" toastOptions={{ style: { background: '#160a2a', border: '1px solid rgba(168,85,247,0.3)', color: '#fff' } }} />
      {user ? <Dashboard user={user} onSignOut={signOut} /> : <AuthPortal onAuth={handleAuth} />}
    </>
  )
}

export default App
