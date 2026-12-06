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
/** JanVaani: voice-first input with waveform, timer, live transcript. Audio is never recorded or stored. */
export function JanVaani({ value, onChange, lang, setLang, onDone }: { value: string; onChange: (s: string) => void; lang: string; setLang: (l: string) => void; onDone?: (t: string) => void }) {
  const [rec, setRec] = useState(false); const [secs, setSecs] = useState(0); const [interim, setInterim] = useState(''); const [err, setErr] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null); const ctx = useRef<{ stream?: MediaStream; ac?: AudioContext; raf?: number; r?: any; timer?: number; base: string }>({ base: '' });
  const supported = speechSupported();
  const stopAll = () => {
    const c = ctx.current; c.r?.stop(); c.stream?.getTracks().forEach((t) => t.stop()); c.ac?.close(); if (c.raf) cancelAnimationFrame(c.raf); clearInterval(c.timer); setRec(false); setInterim('');
  };
  useEffect(() => stopAll, []);
  const start = async () => {
    setErr(''); const c = ctx.current; c.base = value ? value + ' ' : '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); c.stream = stream;
      const ac = new AudioContext(); c.ac = ac; const an = ac.createAnalyser(); an.fftSize = 64; ac.createMediaStreamSource(stream).connect(an);
      const data = new Uint8Array(an.frequencyBinCount);
      const draw = () => {
        const cv = canvas.current; if (cv) { const g = cv.getContext('2d')!; an.getByteFrequencyData(data); g.clearRect(0, 0, cv.width, cv.height);
          const n = 28; const w = cv.width / n; for (let i = 0; i < n; i++) { const v = data[i % data.length] / 255; const h = Math.max(4, v * cv.height); g.fillStyle = i % 2 ? '#0D9488' : '#2563EB'; g.beginPath(); (g as any).roundRect?.(i * w + 2, (cv.height - h) / 2, w - 4, h, 3); g.fill(); } }
        c.raf = requestAnimationFrame(draw);
      }; draw();
    } catch { setErr('Microphone permission was denied or no microphone found. You can type instead.'); return; }
    const r = createRecognizer(lang.split('|')[0], (fin, inter) => { onChange((c.base + fin).trim()); setInterim(inter); }, () => { stopAll(); }, (e) => { if (e !== 'aborted' && e !== 'no-speech') setErr(`Speech recognition error: ${e}. You can type or edit below.`); });
    c.r = r; r?.start(); setSecs(0); setRec(true);
    c.timer = window.setInterval(() => setSecs((s) => { if (s >= 59) { stopAll(); } return s + 1; }), 1000);
  };
  return (
    <div className="janvaani">
      <div className="jv-top">
        <label className="muted small">Language <select value={lang} onChange={(e) => setLang(e.target.value)} disabled={rec}>
          <option value="hi-IN">हिन्दी (Hindi)</option><option value="en-IN">English (India)</option><option value="en-IN|hinglish">Hinglish</option>
        </select></label>
        {!supported && <span className="badge warn-b">Live transcription not supported in this browser: type below</span>}
      </div>
      <ol className="jv-steps"><li>Tap the mic</li><li>Say what, where and since when</li><li>Tap stop & check the text</li></ol>
      <div className="mic-wrap">
        <button className={`mic ${rec ? 'rec' : ''}`} onClick={rec ? () => { stopAll(); onDone?.(value); } : start} disabled={!supported} aria-label={rec ? 'Stop recording' : 'Start speaking'}>
          <span>{rec ? '■' : '🎙️'}</span>
        </button>
        {rec && <><canvas ref={canvas} width={280} height={56} className="wave" aria-hidden="true" /><div className="row gap center"><b className="timer">0:{String(secs).padStart(2, '0')} / 1:00</b><button className="btn ghost sm" onClick={() => { stopAll(); onChange(ctx.current.base.trim()); }}>Cancel</button></div></>}
      </div>
      {err && <p className="warn">{err}</p>}
      <textarea value={value + (interim ? ' ' + interim : '')} onChange={(e) => onChange(e.target.value)} rows={3} placeholder="Your words appear here. You can edit them. / आपके शब्द यहाँ दिखेंगे।" aria-label="Transcript (editable)" />
      <div className="row gap wrap">
        <button className="chip" onClick={() => { onChange(SAMPLE_HI); setLang('hi-IN'); onDone?.(SAMPLE_HI); }}>🎧 Use sample Hindi transcript (demo, no mic)</button>
        <span className="muted small">🔒 Audio is processed live by your browser's speech service and never recorded or stored by CivicAI.</span>
      </div>
    </div>
  );
}
