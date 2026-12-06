import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AREAS, CATEGORIES, Category, Complaint, SEVERITY, STATUS } from '../lib/data';
import { getState, useStore } from '../lib/store';
import { CatBadge, Img, SevBadge, StatusBadge, timeAgo } from '../components/ui';
import { Page } from '../components/shell';
import { embedUrl, gLinks, GMAPS_KEY, GView, placeQuery } from '../lib/gmaps';

/** Live city view: a REAL map (OpenStreetMap) with animated complaint pins, and a Google Maps panel
 *  (satellite / map / Street View) for the selected place, so anyone can see a spot without going there.
 *  Complaint pins are fictional demo records placed at approximate points in real Jabalpur localities. */
type Sel = { kind: 'place'; name: string; lat: number; lng: number; free?: boolean } | { kind: 'complaint'; c: Complaint };

function popCard(c: Complaint) {
  const k = CATEGORIES[c.category]; const sv = SEVERITY[c.severity]; const st = STATUS[c.status]; const l = gLinks('', c);
  const d = document.createElement('div'); d.className = 'lv-popcard';
  d.innerHTML = `${c.images[0] ? `<div class="ph"><img src="${c.images[0]}" alt="" /><span>Example photo</span></div>` : ''}<b class="t"></b><div class="bd"><span style="--c:${sv.color}"></span><span style="--c:${st.color}"></span></div><small></small><div class="ac"><a href="${l.street}" target="_blank" rel="noopener noreferrer">🚶 Street View</a><a href="${l.maps}" target="_blank" rel="noopener noreferrer">🗺️ Google Maps</a><a class="go" href="/track/${c.id}">Open ${c.id} →</a></div>`;
  (d.querySelector('.t') as HTMLElement).textContent = `${k.icon} ${c.title}`;
  const bd = d.querySelectorAll('.bd span'); bd[0].textContent = `${sv.en} priority`; bd[1].textContent = st.en;
  (d.querySelector('small') as HTMLElement).textContent = `${c.area}, Jabalpur · approximate point · fictional demo record`;
  return d;
}

export default function LiveView() {
  const complaints = useStore((s) => s.complaints); const all = useMemo(() => complaints.filter((c) => !c.mergedInto), [complaints]);
  const [cat, setCat] = useState<Category | ''>(''); const [openOnly, setOpenOnly] = useState(true);
  const gol = AREAS.find((a) => a.name === 'Gol Bazar')!;
  const [sel, setSel] = useState<Sel>({ kind: 'place', name: gol.name, lat: gol.lat, lng: gol.lng });
  const [view, setView] = useState<GView>('satellite'); const [search, setSearch] = useState(''); const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<Complaint | null>(null);
  const items = useMemo(() => all.filter((c) => (!cat || c.category === cat) && (!openOnly || c.status !== 'resolved')), [all, cat, openOnly]);
  const el = useRef<HTMLDivElement>(null); const map = useRef<L.Map | null>(null); const layer = useRef<L.LayerGroup | null>(null); const pins = useRef(new Map<string, { mk: L.Marker; sig: string }>()); const first = useRef(true); const seen = useRef(new Set<string>()); const here = useRef<L.Marker | null>(null);

  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: true, scrollWheelZoom: false }).setView([23.168, 79.935], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(m);
    m.on('focus click', () => m.scrollWheelZoom.enable()); m.on('mouseout', () => m.scrollWheelZoom.disable());
    layer.current = L.layerGroup().addTo(m); map.current = m;
    const Locate = L.Control.extend({ onAdd: () => { const b = L.DomUtil.create('button', 'lv-locate'); b.type = 'button'; b.title = 'Show issues near me'; b.textContent = '◎'; L.DomEvent.on(b, 'click', (ev) => { L.DomEvent.stop(ev); navigator.geolocation?.getCurrentPosition((p) => { m.flyTo([p.coords.latitude, p.coords.longitude], 15); L.circleMarker([p.coords.latitude, p.coords.longitude], { radius: 8, color: '#fff', weight: 3, fillColor: '#2563EB', fillOpacity: 1 }).addTo(m).bindTooltip('You are here'); }); }); return b; } });
    new Locate({ position: 'topleft' }).addTo(m);
    return () => { m.remove(); map.current = null; pins.current.clear(); };
  }, []);

  // Animated pins, updated in place: first load drops in one by one; a report that arrives later lands with a ripple + toast;
  // status / priority changes restyle the pin live. Hover = photo preview, click = photo card on the map.
  useEffect(() => {
    const g = layer.current; if (!g) return;
    const ids = new Set(items.map((c) => c.id));
    pins.current.forEach((v, id) => { if (!ids.has(id)) { g.removeLayer(v.mk); pins.current.delete(id); } });
    let fresh: Complaint | null = null;
    items.forEach((c, i) => {
      const k = CATEGORIES[c.category]; const sv = SEVERITY[c.severity]; const res = c.status === 'resolved';
      const isNew = !first.current && !seen.current.has(c.id); seen.current.add(c.id); if (isNew) fresh = c;
      const sig = `${c.status}|${c.severity}|${c.category}`; const old = pins.current.get(c.id);
      if (old && old.sig === sig) return;
      const icon = L.divIcon({ className: '', iconSize: [40, 48], iconAnchor: [20, 46],
        html: `<div class="lv-pin ${res ? 'res' : ''} ${isNew ? 'new' : ''} ${old ? 'upd' : ''} sev-${c.severity}" style="--c:${k.color};--s:${sv.color};--d:${first.current ? i * 70 : 0}ms">${res ? '' : '<i class="lv-pulse"></i><i class="lv-pulse b"></i>'}<div class="lv-head"><span>${res ? '✓' : k.icon}</span></div><b class="lv-shadow"></b></div>` });
      if (old) { old.mk.setIcon(icon); old.sig = sig; return; }
      const mk = L.marker([c.lat, c.lng], { icon, title: `${k.en} · ${c.area} (demo)`, keyboard: true, riseOnHover: true });
      const tip = document.createElement('div'); tip.className = 'lv-hover';
      tip.innerHTML = `${c.images[0] ? `<img src="${c.images[0]}" alt="" />` : ''}<div><b></b><small></small></div>`;
      (tip.querySelector('b') as HTMLElement).textContent = `${k.icon} ${c.title}`;
      (tip.querySelector('small') as HTMLElement).textContent = `${c.area} · ${sv.en} priority · demo`;
      mk.bindTooltip(tip, { direction: 'top', offset: [0, -44], className: 'lv-tt', opacity: 1 });
      mk.bindPopup(() => popCard(c), { maxWidth: 280, className: 'lv-pop', offset: [0, -40] });
      mk.on('click', () => { mk.closeTooltip(); setSel({ kind: 'complaint', c: getState().complaints.find((x) => x.id === c.id) || c }); });
      g.addLayer(mk); pins.current.set(c.id, { mk, sig });
    });
    first.current = false;
    if (fresh) { const f: Complaint = fresh; setToast(f); map.current?.flyTo([f.lat, f.lng], 16, { duration: 1.2 }); const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t); }
  }, [items]);

  // Fly to selection + "you are looking here" marker.
  useEffect(() => {
    const m = map.current; if (!m) return; setLoading(true);
    here.current?.remove(); if (sel.kind === 'place' && sel.free) return;
    const p = sel.kind === 'place' ? sel : sel.c;
    m.flyTo([p.lat, p.lng], sel.kind === 'place' ? 15 : 17, { duration: 1.1 });
    if (sel.kind === 'place') here.current = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', iconSize: [22, 22], iconAnchor: [11, 11], html: '<div class="lv-here"></div>' }), interactive: false }).addTo(m);
  }, [sel]);

  const q = sel.kind === 'place' ? placeQuery(sel.name) : `${sel.c.lat.toFixed(6)},${sel.c.lng.toFixed(6)}`;
  const at = sel.kind === 'place' ? undefined : { lat: sel.c.lat, lng: sel.c.lng };
  const links = gLinks(q, at); const title = sel.kind === 'place' ? sel.name : sel.c.area;
  const canStreetInApp = !!GMAPS_KEY && !!at;
  const go = (e: React.FormEvent) => { e.preventDefault(); const s = search.trim(); if (!s) return; const a = AREAS.find((x) => x.name.toLowerCase() === s.toLowerCase()); setSel({ kind: 'place', name: a?.name || s, lat: a?.lat ?? 0, lng: a?.lng ?? 0, free: !a }); };
  const openCount = all.filter((c) => c.status !== 'resolved').length;

  return <Page><div className="container-wide section lv">
    <div className="page-head"><div><h1><span className="lv-live"><i />LIVE</span> Live city view <small className="muted">real map · Google Maps</small></h1>
      <p className="muted">See any Jabalpur spot from your phone: real streets, satellite imagery and Google Street View. <span className="badge demo-b">Pins are fictional demo complaints</span></p></div>
      <div className="lv-stats"><b>{openCount}</b><span>open issues</span><b>{AREAS.length}</b><span>localities</span></div></div>

    <div className="lv-bar">
      <form onSubmit={go} className="lv-search"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search any place in Jabalpur (e.g. Gol Bazar, Bhedaghat)" aria-label="Search a place" list="lv-areas" /><datalist id="lv-areas">{AREAS.map((a) => <option key={a.name} value={a.name} />)}</datalist><button className="btn sm">Look</button>
        <select value={cat} onChange={(e) => setCat(e.target.value as any)} aria-label="Filter by category"><option value="">All issues</option>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.en}</option>)}</select>
        <label className="check"><input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> Open only</label></form>
      <div className="lv-chips">{[gol, ...AREAS.filter((a) => a !== gol)].map((a) => <button key={a.name} className={`chip ${sel.kind === 'place' && sel.name === a.name ? 'on' : ''}`} onClick={() => setSel({ kind: 'place', name: a.name, lat: a.lat, lng: a.lng })}>📍 {a.name}</button>)}</div>
    </div>

    <div className="lv-grid">
      <div className="lv-mapwrap"><div ref={el} className="map lv-map" role="region" aria-label="Real map of Jabalpur with complaint pins" tabIndex={0} />
        <div className="lv-legend glass">{Object.entries(SEVERITY).map(([k, v]) => <span key={k}><i style={{ background: v.color }} />{v.en}</span>)}<span><i style={{ background: '#22C55E' }} />✓ Resolved</span></div>
        <p className="lv-tip">Hover a pin for a photo · tap it for details & Street View</p>
        {toast && <button className="lv-toast" key={toast.id} onClick={() => setSel({ kind: 'complaint', c: toast })}><i />New report just now: {CATEGORIES[toast.category].icon} {CATEGORIES[toast.category].en} in {toast.area}</button>}</div>

      <aside className="lv-side card">
        <div className="lv-side-head"><div><small className="muted">{sel.kind === 'place' ? 'Viewing place' : 'Viewing complaint location'}</small><h3>📍 {title}, Jabalpur</h3></div>
          <div className="seg sm">{(['satellite', 'map', 'street'] as GView[]).map((v) => <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{v === 'satellite' ? '🛰️ Satellite' : v === 'map' ? '🗺️ Map' : '🚶 Street'}</button>)}</div></div>
        <div className={`lv-frame ${loading ? 'loading' : ''}`}>
          {view === 'street' && !canStreetInApp
            ? <div className="lv-street"><span>🚶</span><h4>Walk the street on Google Street View</h4><p className="small muted">{at ? 'Opens Google Street View at this spot in a new tab (where Google has imagery).' : 'Pick a complaint pin, or open Google Maps and drag the yellow figure onto the street.'}</p><a className="btn" href={links.street} target="_blank" rel="noopener noreferrer">Open Street View ↗</a></div>
            : <iframe key={q + view} title={`Google Maps: ${title}`} src={embedUrl(q, view, sel.kind === 'place' ? 16 : 18, at)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen onLoad={() => setLoading(false)} />}
        </div>
        <div className="lv-links"><a className="btn sm" href={links.maps} target="_blank" rel="noopener noreferrer">View on Google Maps ↗</a><a className="btn sm ghost" href={links.street} target="_blank" rel="noopener noreferrer">Street View ↗</a><a className="btn sm ghost" href={links.directions} target="_blank" rel="noopener noreferrer">Directions ↗</a></div>
        {sel.kind === 'complaint' && <div className="lv-card pop" key={sel.c.id}>
          <Img src={sel.c.images[0]} alt={sel.c.title} example={sel.c.exampleImages} />
          <div><code>{sel.c.id}</code> <span className="badge demo-b">Demo</span><h4>{sel.c.title}</h4><div className="row gap wrap"><CatBadge c={sel.c.category} /><SevBadge s={sel.c.severity} /><StatusBadge s={sel.c.status} /></div>
            <p className="small muted">Approximate point in {sel.c.area} · reported {timeAgo(sel.c.createdAt)}</p><Link className="btn sm" to={`/track/${sel.c.id}`}>Open complaint →</Link></div></div>}
        <p className="tiny muted">Map data © OpenStreetMap contributors and © Google. {GMAPS_KEY ? 'Google Maps Embed API.' : 'Free Google Maps embed (no API key).'}</p>
      </aside>
    </div>

    <h3 className="lv-h">Issues on the map</h3>
    <div className="lv-feed">{items.map((c, i) => <button key={c.id} className={`lv-item ${sel.kind === 'complaint' && sel.c.id === c.id ? 'on' : ''}`} style={{ animationDelay: `${i * 50}ms` }} onClick={() => { setSel({ kind: 'complaint', c }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
      <i style={{ background: SEVERITY[c.severity].color }} /><span>{CATEGORIES[c.category].icon}</span><div><b>{c.title}</b><small>{c.area} · {timeAgo(c.createdAt)}</small></div></button>)}</div>
  </div></Page>;
}
