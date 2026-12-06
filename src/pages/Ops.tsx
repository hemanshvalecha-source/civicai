import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AREAS, CATEGORIES, Category, Complaint, SEVERITY, STATUS, Severity, Status, photo } from '../lib/data';
import { acknowledge, assign, demoDone, escalate, getState, officerSetStatus, overrideSeverity, reviewMerge, scheduleInspection, useStore, workerComplete, workerNotes, workerStart } from '../lib/store';
import { findDuplicates } from '../lib/nlp';
import { fileToDataUrl, processImage, urlToDataUrl } from '../lib/media';
import { CatBadge, Empty, Img, SevBadge, Skeleton, StatusBadge, Timeline, timeAgo } from '../components/ui';
import { Page, useMe } from '../components/shell';
const CityMap = lazy(() => import('../components/CityMap'));

const DEPTS = Array.from(new Set(Object.values(CATEGORIES).map((c) => c.dept)));
const MapFallback = () => <div className="map"><Skeleton h={520} /></div>;

export function MapPage() {
  const all = useStore((s) => s.complaints.filter((c) => !c.mergedInto));
  const [cat, setCat] = useState(''); const [sev, setSev] = useState(''); const [st, setSt] = useState(''); const [q, setQ] = useState(''); const [heat, setHeat] = useState(false); const [view, setView] = useState<'map' | 'list'>('map');
  const items = all.filter((c) => (!cat || c.category === cat) && (!sev || c.severity === sev) && (!st || (st === 'open' ? c.status !== 'resolved' : c.status === st)) && (!q || c.area.toLowerCase().includes(q.toLowerCase())));
  const wards = AREAS.map((a) => ({ a: a.name, n: all.filter((c) => c.area === a.name).length, open: all.filter((c) => c.area === a.name && c.status !== 'resolved').length })).filter((w) => w.n).sort((x, y) => y.open - x.open);
  return <Page><div className="container section">
    <div className="page-head"><div><h1>CityPulse <small className="muted">civic map</small></h1><p className="muted">General locations only. No names, phone numbers or home addresses. <span className="badge demo-b">Fictional demo complaints</span></p></div>
      <div className="seg"><button className={view === 'map' ? 'on' : ''} onClick={() => setView('map')}>🗺️ Map</button><button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>☰ List</button></div></div>
    <div className="filters">
      <input placeholder="Search area (e.g. Napier Town)" value={q} onChange={(e) => setQ(e.target.value)} list="areas" aria-label="Search by area" /><datalist id="areas">{AREAS.map((a) => <option key={a.name} value={a.name} />)}</datalist>
      <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.en}</option>)}</select>
      <select value={sev} onChange={(e) => setSev(e.target.value)} aria-label="Severity"><option value="">All priorities</option>{Object.entries(SEVERITY).map(([k, v]) => <option key={k} value={k}>{v.en}</option>)}</select>
      <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status"><option value="">All statuses</option><option value="open">Open (unresolved)</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.en}</option>)}</select>
      <label className="check"><input type="checkbox" checked={heat} onChange={(e) => setHeat(e.target.checked)} /> Heatmap</label>
    </div>
    <div className="map-grid">
      {view === 'map' ? <Suspense fallback={<MapFallback />}><CityMap items={items} heat={heat} /></Suspense>
        : <div className="list">{items.map((c) => <Link to={`/track/${c.id}`} key={c.id} className="row-item"><Img src={c.images[0]} alt="" example={c.exampleImages} /><div><b>{CATEGORIES[c.category].icon} {CATEGORIES[c.category].en}</b><small>{c.area} · {timeAgo(c.createdAt)}</small></div><SevBadge s={c.severity} /><StatusBadge s={c.status} /></Link>)}</div>}
      <aside className="card"><h4>Area-wise statistics</h4><p className="muted small">{items.length} shown · grouped by locality (demo wards)</p>
        {wards.map((w) => <div key={w.a} className="ward"><span>{w.a}</span><div className="bar"><i style={{ width: `${(w.n / Math.max(...wards.map((x) => x.n))) * 100}%` }} /></div><b>{w.open}/{w.n}</b></div>)}
        <div className="legend">{Object.entries(CATEGORIES).map(([k, v]) => <span key={k}><i style={{ background: v.color }} />{v.en}</span>)}</div></aside>
    </div>
  </div></Page>;
}

// ---------------- Officer command centre ----------------
function OfficerPanel({ c, onClose }: { c: Complaint; onClose: () => void }) {
  const users = useStore((s) => s.users.filter((u) => u.role === 'worker'));
  const [dept, setDept] = useState(c.department); const [worker, setWorker] = useState(c.workerId || users[0]?.id || '');
  const [when, setWhen] = useState(''); const [sev, setSev] = useState<Severity>(c.severity); const [why, setWhy] = useState('');
  const dups = useMemo(() => findDuplicates({ category: c.category, lat: c.lat, lng: c.lng, description: c.title + ' ' + c.description }, getState().complaints.filter((x) => x.id !== c.id)), [c.id]);
  const links = useStore((s) => s.dupLinks);
  const run = (f: () => void) => { try { f(); } catch (e: any) { alert(e.message); } };
  return <div className="panel glass slide-in" role="dialog" aria-label={`Complaint ${c.id}`}>
    <div className="row between"><code>{c.id}</code><button className="icon-btn" onClick={onClose} aria-label="Close">✕</button></div>
    <h3>{c.title}</h3><div className="row gap wrap"><CatBadge c={c.category} /><SevBadge s={c.severity} /><StatusBadge s={c.status} /></div>
    <Img src={c.images[0] || photo(CATEGORIES[c.category].photo, 600)} alt={c.title} example={c.exampleImages} />
    <p className="small">{c.description}</p>
    <details open><summary><b>AI suggestion</b>: {SEVERITY[c.aiSeverity].en} priority, {CATEGORIES[c.category].dept}</summary><ul className="small">{c.severityReasons.map((r) => <li key={r}>{r}</li>)}</ul></details>
    <p className="note-box demo small">Officer actions below are <b>simulated municipal actions</b> in demo mode. They update the citizen's dashboard but are not official government records.</p>
    {c.status === 'awaiting_ack' && <button className="btn full" onClick={() => run(() => acknowledge(c.id))}>✓ Acknowledge complaint</button>}
    <div className="op-block"><h5>Assign department & field worker</h5>
      <select value={dept} onChange={(e) => setDept(e.target.value)}>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select>
      <select value={worker} onChange={(e) => setWorker(e.target.value)}>{users.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.dept}</option>)}</select>
      <button className={`btn full ${getState().demo.done.includes(6) && !getState().demo.done.includes(8) && c.id === getState().demo.complaintId ? 'pulse' : ''}`} onClick={() => run(() => { assign(c.id, dept, worker); if (c.id === getState().demo.complaintId) demoDone(8); })}>Assign</button></div>
    <div className="op-block"><h5>Schedule inspection</h5><div className="row gap"><input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /><button className="btn ghost" disabled={!when} onClick={() => run(() => scheduleInspection(c.id, when))}>Schedule</button></div></div>
    <div className="op-block"><h5>Review / override priority</h5><div className="row gap"><select value={sev} onChange={(e) => setSev(e.target.value as Severity)}>{Object.entries(SEVERITY).map(([k, v]) => <option key={k} value={k}>{v.en}</option>)}</select><input placeholder="Reason (required)" value={why} onChange={(e) => setWhy(e.target.value)} /><button className="btn ghost" disabled={why.trim().length < 4 || sev === c.severity} onClick={() => run(() => overrideSeverity(c.id, sev, why))}>Save</button></div></div>
    <div className="op-block"><h5>Status</h5><div className="chips">{(['in_progress', 'evidence', 'resolved'] as Status[]).map((s) => <button key={s} className="chip" onClick={() => run(() => officerSetStatus(c.id, s))}>{STATUS[s].en}</button>)}<button className="chip" onClick={() => run(() => escalate(c.id))}>{c.escalated ? 'Remove escalation' : '⚑ Escalate'}</button></div></div>
    {c.afterImage && <div className="op-block"><h5>Evidence review</h5><Img src={c.afterImage} alt="Resolution evidence" /></div>}
    <div className="op-block"><h5>SmartMerge suggestions</h5>{dups.length === 0 ? <p className="muted small">No likely duplicates.</p> : dups.map((d) => {
      const l = links.find((x) => x.a === d.c.id && x.b === c.id);
      return <div key={d.c.id} className="merge"><span><code>{d.c.id}</code> {d.c.title} <small className="muted">({Math.round(d.score * 100)}% · {Math.round(d.distance)} m)</small></span>
        {l ? <span className="badge">{l.status}</span> : <span className="row gap"><button className="chip" onClick={() => run(() => reviewMerge(d.c.id, c.id, true))}>Merge into this</button><button className="chip" onClick={() => run(() => reviewMerge(d.c.id, c.id, false))}>Keep separate</button></span>}</div>;
    })}</div>
    <details><summary>History</summary><Timeline c={c} /></details>
  </div>;
}

export function Officer() {
  const me = useMe(); const all = useStore((s) => s.complaints.filter((c) => !c.mergedInto));
  const [view, setView] = useState<'list' | 'kanban' | 'map'>('list'); const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [sev, setSev] = useState(''); const [area, setArea] = useState(''); const [esc, setEsc] = useState(false);
  const demoId = useStore((s) => s.demo.complaintId);
  if (!me || (me.role !== 'officer' && me.role !== 'admin')) return <Page><div className="container section"><Empty icon="🔒" title="Authorised municipal officers only"><Link to="/login" className="btn sm">Switch account</Link></Empty></div></Page>;
  const items = all.filter((c) => (!q || `${c.id} ${c.title} ${c.description}`.toLowerCase().includes(q.toLowerCase())) && (!cat || c.category === cat) && (!sev || c.severity === sev) && (!area || c.area === area) && (!esc || c.escalated))
    .sort((a, b) => (b.id === demoId ? 1 : 0) - (a.id === demoId ? 1 : 0) || SEVERITY[b.severity].rank - SEVERITY[a.severity].rank || +new Date(b.createdAt) - +new Date(a.createdAt));
  const selected = all.find((c) => c.id === sel);
  const open = all.filter((c) => c.status !== 'resolved');
  const cols: [string, Status[]][] = [['New', ['submitted', 'awaiting_ack', 'reopened']], ['Assigned', ['assigned', 'inspection']], ['In progress', ['in_progress']], ['Review', ['evidence', 'citizen_review']], ['Resolved', ['resolved']]];
  return <Page className="ops"><div className="container-wide section">
    <div className="page-head"><div><h1>Municipal command centre</h1><p className="muted">{me.name} · Jabalpur (pilot) <span className="badge demo-b">Demo: simulated authority</span></p></div>
      <div className="seg">{(['list', 'kanban', 'map'] as const).map((v) => <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{v === 'list' ? '☰ List' : v === 'kanban' ? '▦ Kanban' : '🗺️ Map'}</button>)}</div></div>
    <div className="kpis small-k">
      <div className="kpi"><b>{open.filter((c) => c.status === 'awaiting_ack' || c.status === 'submitted').length}</b><span>awaiting acknowledgement</span></div>
      <div className="kpi"><b>{open.filter((c) => c.severity === 'critical' || c.severity === 'high').length}</b><span>high / critical open</span></div>
      <div className="kpi"><b>{open.filter((c) => c.status === 'citizen_review').length}</b><span>in citizen review</span></div>
      <div className="kpi"><b>{all.filter((c) => c.escalated).length}</b><span>escalated</span></div>
    </div>
    <div className="filters"><input placeholder="Search ID or text" value={q} onChange={(e) => setQ(e.target.value)} />
      <select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.en}</option>)}</select>
      <select value={sev} onChange={(e) => setSev(e.target.value)}><option value="">All priorities</option>{Object.entries(SEVERITY).map(([k, v]) => <option key={k} value={k}>{v.en}</option>)}</select>
      <select value={area} onChange={(e) => setArea(e.target.value)}><option value="">All areas</option>{AREAS.map((a) => <option key={a.name}>{a.name}</option>)}</select>
      <label className="check"><input type="checkbox" checked={esc} onChange={(e) => setEsc(e.target.checked)} /> Escalated only</label></div>
    {view === 'list' && <table className="tbl queue"><thead><tr><th>ID</th><th>Issue</th><th>Area</th><th>AI priority</th><th>Status</th><th>Age</th></tr></thead><tbody>
      {items.map((c) => <tr key={c.id} onClick={() => setSel(c.id)} className={`${sel === c.id ? 'sel' : ''} ${c.id === demoId ? 'demo-row' : ''}`} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSel(c.id)}>
        <td><code>{c.id}</code>{c.escalated && ' ⚑'}</td><td><CatBadge c={c.category} /> {c.title}</td><td>{c.area}</td><td><SevBadge s={c.severity} />{c.severity !== c.aiSeverity && <small className="muted"> (overridden)</small>}</td><td><StatusBadge s={c.status} /></td><td>{timeAgo(c.createdAt)}</td></tr>)}</tbody></table>}
    {view === 'kanban' && <div className="kanban">{cols.map(([name, sts]) => <div key={name} className="col"><h5>{name} <span className="count">{items.filter((c) => sts.includes(c.status)).length}</span></h5>
      {items.filter((c) => sts.includes(c.status)).map((c) => <button key={c.id} className={`k-card ${c.id === demoId ? 'demo-row' : ''}`} onClick={() => setSel(c.id)}><code>{c.id}</code><b>{c.title}</b><div className="row gap wrap"><CatBadge c={c.category} /><SevBadge s={c.severity} /></div><small>{c.area}</small></button>)}</div>)}</div>}
    {view === 'map' && <Suspense fallback={<MapFallback />}><CityMap items={items} heat onSelect={(c) => setSel(c.id)} /></Suspense>}
    {selected && <OfficerPanel key={selected.id} c={selected} onClose={() => setSel(null)} />}
  </div></Page>;
}

// ---------------- Field worker portal ----------------
export function Worker() {
  const me = useMe(); const all = useStore((s) => s.complaints); const demoId = useStore((s) => s.demo.complaintId);
  const [open, setOpen] = useState<string | null>(null); const [note, setNote] = useState(''); const [after, setAfter] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  if (!me || (me.role !== 'worker' && me.role !== 'admin')) return <Page><div className="container section"><Empty icon="🔒" title="Field workers only"><Link to="/login" className="btn sm">Switch account</Link></Empty></div></Page>;
  const mine = all.filter((c) => (c.workerId === me.id || me.role === 'admin') && !['resolved'].includes(c.status)).sort((a, b) => (b.id === demoId ? 1 : 0) - (a.id === demoId ? 1 : 0) || SEVERITY[b.severity].rank - SEVERITY[a.severity].rank);
  const c = all.find((x) => x.id === open);
  const run = (f: () => void) => { try { f(); } catch (e: any) { alert(e.message); } };
  return <Page className="worker"><div className="container narrow section">
    <h1>👷 My tasks</h1><p className="muted">{me.name} · {me.dept} <span className="badge demo-b">Demo</span></p>
    {!c ? (mine.length === 0 ? <Empty icon="✅" title="No assigned tasks" /> : mine.map((x) => (
      <button key={x.id} className={`task ${x.id === demoId ? 'demo-row' : ''}`} onClick={() => { setOpen(x.id); setNote(x.workerNotes || ''); setAfter(null); }}>
        <Img src={x.images[0]} alt="" example={x.exampleImages} /><div><b>{x.title}</b><small>📍 {x.area} · {CATEGORIES[x.category].en}</small><div className="row gap"><SevBadge s={x.severity} /><StatusBadge s={x.status} /></div></div><span className="go">›</span></button>)))
      : <div className="card">
        <button className="link" onClick={() => setOpen(null)}>← All tasks</button>
        <h2>{c.title}</h2><div className="row gap wrap"><SevBadge s={c.severity} /><StatusBadge s={c.status} /></div>
        <p>{c.description}</p><p>📍 <b>{c.area}, Jabalpur</b> <a href={`https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lng}#map=18/${c.lat}/${c.lng}`} target="_blank" rel="noreferrer">Open in map ↗</a></p>
        <h4>Before</h4><Img src={c.images[0]} alt="Before" example={c.exampleImages} />
        {['assigned', 'inspection', 'reopened', 'awaiting_ack', 'submitted'].includes(c.status) && <button className="btn huge" onClick={() => run(() => workerStart(c.id))}>▶ Start work</button>}
        <label>Inspection notes<textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></label><button className="btn ghost" onClick={() => run(() => workerNotes(c.id, note))}>Save notes</button>
        {c.status === 'in_progress' && <><h4>After photo</h4>
          {after ? <img src={after} alt="After" className="after-prev" /> : <div className="row gap wrap">
            <label className="btn huge ghost">📷 Take / upload after photo<input hidden type="file" accept="image/*" capture="environment" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setAfter(await processImage(await fileToDataUrl(f), 1280)); }} /></label>
            <button className="btn ghost" onClick={async () => { setBusy(true); try { setAfter(await urlToDataUrl(photo(c.category === 'garbage' || c.category === 'illegal_waste' ? 'clean' : 'repair', 1000))); } catch { setAfter(photo('clean', 1000)); } setBusy(false); }}>{busy ? '…' : 'Use sample resolution photo (demo)'}</button></div>}
          <button className="btn huge green" disabled={!after} onClick={() => run(() => { workerComplete(c.id, after!, note || 'Work completed.'); if (c.id === demoId) demoDone(10); setOpen(null); })}>✓ Request completion</button></>}
        {c.status === 'citizen_review' && <p className="ok-msg">Waiting for the citizen to verify.</p>}
      </div>}
  </div></Page>;
}
