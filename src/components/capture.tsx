import { PointerEvent, useEffect, useRef, useState } from 'react';
import { Rect, createRecognizer, editImage, speechSupported } from '../lib/media';

export function Camera({ onCapture, onClose }: { onCapture: (dataUrl: string) => void; onClose: () => void }) {
  const v = useRef<HTMLVideoElement>(null); const [err, setErr] = useState(''); const stream = useRef<MediaStream | null>(null);
  useEffect(() => {
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false })
      .then((s) => { stream.current = s; if (v.current) { v.current.srcObject = s; v.current.play(); } })
      .catch((e) => setErr(e.name === 'NotAllowedError' ? 'Camera permission was denied. You can upload a photo instead.' : 'No camera available. Please upload a photo.'));
    return () => stream.current?.getTracks().forEach((t) => t.stop());
  }, []);
  const snap = () => {
    const vid = v.current!; const c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight;
    c.getContext('2d')!.drawImage(vid, 0, 0); stream.current?.getTracks().forEach((t) => t.stop()); onCapture(c.toDataURL('image/jpeg', 0.9));
  };
  return (
    <div className="camera">
      {err ? <p className="warn">{err}</p> : <video ref={v} playsInline muted aria-label="Camera preview" />}
      <div className="frame-corners" aria-hidden="true"><i /><i /><i /><i /></div>
      <p className="safety">⚠️ Stay safe: photograph from the footpath. Do not approach traffic, live wires or hazardous waste.</p>
      <div className="row gap center">
        <button className="btn ghost" onClick={onClose}>Cancel</button>
        {!err && <button className="btn shutter" onClick={snap} aria-label="Capture photo">●</button>}
      </div>
    </div>
  );
}

export function ImageEditor({ src, onChange }: { src: string; onChange: (s: string) => void }) {
  const [mode, setMode] = useState<'none' | 'crop' | 'blur'>('none'); const [r, setR] = useState<Rect | null>(null);
  const box = useRef<HTMLDivElement>(null); const start = useRef<{ x: number; y: number } | null>(null);
  const pos = (e: PointerEvent) => { const b = box.current!.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y: Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)) }; };
  const down = (e: PointerEvent) => { if (mode === 'none') return; (e.target as Element).setPointerCapture(e.pointerId); start.current = pos(e); setR(null); };
  const move = (e: PointerEvent) => { if (!start.current) return; const p = pos(e); const s = start.current; setR({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) }); };
  const up = () => { start.current = null; };
  const apply = async () => { if (!r || r.w < 0.03 || r.h < 0.03) return; onChange(await editImage(src, mode === 'crop' ? { crop: r } : { blur: r })); setR(null); if (mode === 'crop') setMode('none'); };
  return (
    <div className="editor">
      <div ref={box} className={`ed-img ${mode !== 'none' ? 'selecting' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up}>
        <img src={src} alt="Your photo preview" draggable={false} />
        {r && <div className={`sel ${mode}`} style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` }} />}
      </div>
      <div className="ed-tools">
        <button className="chip" onClick={async () => onChange(await editImage(src, { rotate: true }))}>⟳ Rotate</button>
        <button className={`chip ${mode === 'crop' ? 'on' : ''}`} onClick={() => { setMode(mode === 'crop' ? 'none' : 'crop'); setR(null); }}>✂ Crop</button>
        <button className={`chip ${mode === 'blur' ? 'on' : ''}`} onClick={() => { setMode(mode === 'blur' ? 'none' : 'blur'); setR(null); }}>▦ Blur faces / plates</button>
        {r && <button className="chip solid" onClick={apply}>Apply {mode}</button>}
      </div>
      {mode !== 'none' && <p className="muted small">Drag on the photo to select the area to {mode}.</p>}
    </div>
  );
}

export const SAMPLE_HI = 'हमारे मोहल्ले में तीन दिनों से बहुत सारा कचरा पड़ा है और सफाई नहीं हुई है।';
const SR_ERRORS: Record<string, string> = {
  'not-allowed': 'Microphone is blocked. Click the 🔒 lock icon left of the web address → Microphone → Allow, then reload the page and tap the mic again.',
  'service-not-allowed': 'Microphone is blocked for this site. Click the 🔒 lock icon → Site settings → Microphone → Allow, then reload.',
  'audio-capture': 'No microphone was found. Plug in or enable a microphone (Windows Settings → Privacy → Microphone → allow apps/Chrome), or type below.',
  'network': "Chrome's speech service could not be reached. Check your internet connection and try again, or type below.",
  'language-not-supported': 'This language is not supported by your browser\'s speech service. Try English (India) or type below.',
  'bad-grammar': 'Speech recognition failed. Please try again or type below.',
};
/** JanVaani: voice-first input with live transcript. Audio is never recorded or stored. */
export function JanVaani({ value, onChange, lang, setLang, onDone }: { value: string; onChange: (s: string) => void; lang: string; setLang: (l: string) => void; onDone?: (t: string) => void }) {
  const [rec, setRec] = useState(false); const [secs, setSecs] = useState(0); const [interim, setInterim] = useState(''); const [err, setErr] = useState(''); const [heard, setHeard] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ctx = useRef<{ stream?: MediaStream; ac?: AudioContext; raf?: number; r?: any; timer?: number; base: string; finalText: string; wanted: boolean; restarts: number }>({ base: '', finalText: '', wanted: false, restarts: 0 });
  const valueRef = useRef(value); valueRef.current = value;
  const supported = speechSupported();
  const secure = typeof window !== 'undefined' && window.isSecureContext;
  const cleanup = () => {
    const c = ctx.current; c.wanted = false;
    try { c.r?.abort?.(); } catch { /* already stopped */ }
    c.stream?.getTracks().forEach((t) => t.stop()); c.stream = undefined; c.ac?.close().catch(() => {}); c.ac = undefined;
    if (c.raf) cancelAnimationFrame(c.raf); clearInterval(c.timer); setRec(false); setInterim('');
  };
  useEffect(() => cleanup, []);
  const finish = () => { const c = ctx.current; c.wanted = false; try { c.r?.stop(); } catch { /* noop */ } setTimeout(() => { cleanup(); onDone?.(valueRef.current); }, 400); };
  const startWave = async () => {
    // Optional visual only. Failure here never blocks speech recognition.
    try {
      const c = ctx.current; const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); c.stream = stream;
      const ac = new AudioContext(); c.ac = ac; const an = ac.createAnalyser(); an.fftSize = 64; ac.createMediaStreamSource(stream).connect(an);
      const data = new Uint8Array(an.frequencyBinCount);
      const draw = () => { const cv = canvas.current; if (cv) { const g = cv.getContext('2d')!; an.getByteFrequencyData(data); g.clearRect(0, 0, cv.width, cv.height);
        const n = 28; const w = cv.width / n; for (let i = 0; i < n; i++) { const v = data[i % data.length] / 255; const h = Math.max(4, v * cv.height); g.fillStyle = i % 2 ? '#0D9488' : '#2563EB'; g.fillRect(i * w + 2, (cv.height - h) / 2, w - 4, h); } }
        c.raf = requestAnimationFrame(draw); }; draw();
    } catch { /* waveform not available */ }
  };
  const launch = () => {
    const c = ctx.current;
    const r = createRecognizer(lang.split('|')[0], (fin, inter) => {
      setHeard(true); setErr('');
      onChange((c.base + (c.finalText ? c.finalText + ' ' : '') + fin).replace(/\s+/g, ' ').trim()); setInterim(inter);
      c.restarts = 0;
    }, () => {
      // Chrome ends recognition after pauses: keep listening until the user presses stop.
      if (c.wanted && c.restarts < 5) { c.restarts++; c.base = valueRef.current ? valueRef.current + ' ' : ''; c.finalText = ''; try { launch(); } catch { cleanup(); } }
      else cleanup();
    }, (e) => {
      if (e === 'no-speech') { if (!heard) setErr("I didn't hear anything. Speak a little louder, closer to the mic."); return; }
      if (e === 'aborted') return;
      c.wanted = false; setErr(SR_ERRORS[e] || `Speech recognition error (${e}). You can type below instead.`);
    });
    if (!r) { setErr('Voice typing is not available in this browser. Please use Google Chrome or Microsoft Edge, or type below.'); cleanup(); return; }
    c.r = r;
    try { r.start(); } catch (e: any) { setErr('Could not start the microphone: ' + (e?.message || e)); cleanup(); }
  };
  const start = () => {
    setErr(''); setHeard(false);
    if (!secure) { setErr('Voice needs a secure (https) page. Open the site with https://'); return; }
    const c = ctx.current; c.base = value ? value + ' ' : ''; c.finalText = ''; c.wanted = true; c.restarts = 0;
    launch(); // recognition first: it asks for microphone permission itself
    setTimeout(() => { if (ctx.current.wanted) startWave(); }, 700);
    setSecs(0); setRec(true);
    c.timer = window.setInterval(() => setSecs((s) => { if (s >= 89) finish(); return s + 1; }), 1000);
  };
  return (
    <div className="janvaani">
      <div className="jv-top">
        <label className="muted small">Language <select value={lang} onChange={(e) => setLang(e.target.value)} disabled={rec}>
          <option value="hi-IN">हिन्दी (Hindi)</option><option value="en-IN">English (India)</option><option value="en-IN|hinglish">Hinglish</option>
        </select></label>
        {!supported && <span className="badge warn-b">Voice typing needs Chrome or Edge: type below</span>}
      </div>
      <ol className="jv-steps"><li>Tap the mic</li><li>Say what, where and since when</li><li>Tap stop & check the text</li></ol>
      <div className="mic-wrap">
        <button className={`mic ${rec ? 'rec' : ''}`} onClick={rec ? finish : start} disabled={!supported} aria-label={rec ? 'Stop recording' : 'Start speaking'}>
          <span>{rec ? '■' : '🎙️'}</span>
        </button>
        {!rec && supported && <b className="muted small">Tap to speak</b>}
        {rec && <><b className="listening">● Listening{lang.startsWith('hi') ? ' (हिन्दी)' : ''}… speak now</b><canvas ref={canvas} width={280} height={56} className="wave" aria-hidden="true" /><div className="row gap center"><b className="timer">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')} / 1:30</b><button className="btn ghost sm" onClick={() => { cleanup(); onChange(ctx.current.base.trim()); }}>Cancel</button></div></>}
      </div>
      {err && <p className="warn" role="alert">⚠️ {err}</p>}
      <textarea value={value + (interim ? ' ' + interim : '')} onChange={(e) => onChange(e.target.value)} rows={3} placeholder="Your words appear here. You can also type or edit. / आपके शब्द यहाँ दिखेंगे, आप टाइप भी कर सकते हैं।" aria-label="Transcript (editable)" />
      <div className="row gap wrap">
        <button className="chip" onClick={() => { onChange(SAMPLE_HI); setLang('hi-IN'); onDone?.(SAMPLE_HI); }}>🎧 Use sample Hindi transcript (demo, no mic)</button>
        <span className="muted small">🔒 Speech is converted to text by your browser's speech service (Chrome/Edge send audio to their own servers). CivicAI never records or stores audio.</span>
      </div>
    </div>
  );
}
