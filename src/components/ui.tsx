import { ReactNode, useEffect, useRef, useState } from 'react';
import { CATEGORIES, Category, Complaint, SEVERITY, STATUS, Severity, Status } from '../lib/data';
import { useStore } from '../lib/store';
import { speak } from '../lib/media';

export function Logo({ size = 36, text = true }: { size?: number; text?: boolean }) {
  return (
    <span className="logo" aria-label="CivicAI">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <path d="M10 30a22 22 0 0 1 44 0" fill="none" stroke="#0D9488" strokeWidth="5" strokeLinecap="round" />
        <path d="M12 34h40c0 10-9 19-20 27C21 53 12 44 12 34z" fill="#2563EB" />
        <g fill="#2563EB"><rect x="17" y="24" width="7" height="12" /><rect x="25" y="16" width="8" height="20" /><rect x="34" y="12" width="7" height="24" /><rect x="42" y="22" width="6" height="14" /></g>
        <g fill="#fff"><rect x="27" y="19" width="2" height="2" /><rect x="30" y="19" width="2" height="2" /><rect x="27" y="23" width="2" height="2" /><rect x="30" y="23" width="2" height="2" /><rect x="19" y="27" width="2" height="2" /><rect x="44" y="25" width="2" height="2" /></g>
        <g stroke="#fff" strokeWidth="2.4" strokeLinecap="round"><line x1="20" y1="41" x2="20" y2="44" /><line x1="25" y1="39" x2="25" y2="46" /><line x1="30" y1="37" x2="30" y2="50" className="wave-bar" /><line x1="35" y1="39" x2="35" y2="47" /><line x1="40" y1="40" x2="40" y2="45" /><line x1="44" y1="41" x2="44" y2="43" /></g>
      </svg>
      {text && <b>Civic<span>AI</span></b>}
    </span>
  );
}

/** Photo with lazy loading, graceful fallback, and low-bandwidth mode support. */
export function Img({ src, alt, className = '', example = false }: { src: string; alt: string; className?: string; example?: boolean }) {
  const lowData = useStore((s) => s.settings.lowData);
  const [err, setErr] = useState(false); const [ok, setOk] = useState(false);
  const isData = src.startsWith('data:');
  if ((lowData && !isData) || err) return <div className={`img ph ${className}`} role="img" aria-label={alt}><span>{lowData ? '📷 Photo hidden (low-data mode)' : '📷 ' + alt}</span></div>;
  return (
    <div className={`img ${ok ? 'ok' : ''} ${className}`}>
      <img src={src} alt={alt} loading="lazy" decoding="async" onLoad={() => setOk(true)} onError={() => setErr(true)} />
      {example && <span className="ex-tag">Example photo</span>}
    </div>
  );
}

export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null); const [v, setV] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setV(true); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${v ? 'in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

export function Counter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0; const t0 = performance.now(); const from = 0;
    const step = (t: number) => { const p = Math.min(1, (t - t0) / 900); setN(from + (value - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{Number.isInteger(value) ? Math.round(n) : n.toFixed(1)}{suffix}</>;
}

export function useLang() { return useStore((s) => s.settings.lang); }
export function CatBadge({ c }: { c: Category }) { const l = useLang(); return <span className="badge" style={{ '--c': CATEGORIES[c].color } as any}>{CATEGORIES[c].icon} {l === 'hi' ? CATEGORIES[c].hi : CATEGORIES[c].en}</span>; }
export function SevBadge({ s }: { s: Severity }) { const l = useLang(); return <span className="badge sev" style={{ '--c': SEVERITY[s].color } as any}>● {l === 'hi' ? SEVERITY[s].hi : SEVERITY[s].en}</span>; }
export function StatusBadge({ s }: { s: Status }) { const l = useLang(); return <span className="badge st" style={{ '--c': STATUS[s].color } as any}>{l === 'hi' ? STATUS[s].hi : STATUS[s].en}</span>; }

export function Skeleton({ h = 16, w = '100%' }: { h?: number; w?: number | string }) { return <span className="skel" style={{ height: h, width: w }} />; }

export function ReadAloud({ text, textHi }: { text: string; textHi?: string }) {
  const l = useLang();
  return <button className="icon-btn" type="button" title="Read aloud" aria-label="Read aloud" onClick={() => speak(l === 'hi' && textHi ? textHi : text, l)}>🔊</button>;
}

export function Timeline({ c }: { c: Complaint }) {
  const l = useLang();
  return (
    <ol className="timeline">
      {c.history.map((h, i) => (
        <li key={i} style={{ '--c': STATUS[h.status].color, animationDelay: `${i * 90}ms` } as any}>
          <span className="dot" />
          <div><b>{l === 'hi' ? STATUS[h.status].hi : STATUS[h.status].en}</b>{h.simulated && <span className="sim">Simulated (demo)</span>}
            <p>{h.note}</p><small>{new Date(h.at).toLocaleString()} · {h.by}</small></div>
        </li>
      ))}
    </ol>
  );
}

export function BeforeAfter({ before, after }: { before: string; after: string }) {
  const [p, setP] = useState(50);
  return (
    <div className="ba" aria-label="Before and after comparison">
      <img src={after} alt="After resolution" />
      <div className="ba-before" style={{ clipPath: `inset(0 ${100 - p}% 0 0)` }}><img src={before} alt="Before" /></div>
      <div className="ba-line" style={{ left: `${p}%` }}><span>⇆</span></div>
      <span className="ba-l">Before</span><span className="ba-r">After</span>
      <input type="range" min={0} max={100} value={p} onChange={(e) => setP(+e.target.value)} aria-label="Slide to compare before and after" />
    </div>
  );
}

export function Empty({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) {
  return <div className="empty"><div className="e-ic">{icon}</div><h4>{title}</h4>{children}</div>;
}
export const timeAgo = (iso: string) => { const m = (Date.now() - +new Date(iso)) / 60000; if (m < 1) return 'just now'; if (m < 60) return `${Math.round(m)} min ago`; if (m < 1440) return `${Math.round(m / 60)} h ago`; return `${Math.round(m / 1440)} d ago`; };
