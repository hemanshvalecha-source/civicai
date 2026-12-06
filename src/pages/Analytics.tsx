import { useEffect } from 'react';
import { AREAS, CATEGORIES, Category, Complaint } from '../lib/data';
import { demoDone, getState, useStore } from '../lib/store';
import { Counter, Reveal } from '../components/ui';
import { Page } from '../components/shell';

const hoursToResolve = (c: Complaint) => {
  const s = c.history.find((h) => h.status === 'submitted'); const r = [...c.history].reverse().find((h) => h.status === 'resolved');
  return s && r ? (+new Date(r.at) - +new Date(s.at)) / 36e5 : null;
};

function Donut({ data }: { data: { label: string; v: number; color: string }[] }) {
  const tot = data.reduce((a, b) => a + b.v, 0) || 1; let acc = 0; const R = 70, C = 2 * Math.PI * R;
  return <div className="donut"><svg viewBox="0 0 200 200" role="img" aria-label="Category distribution">
    {data.map((d) => { const len = (d.v / tot) * C; const el = <circle key={d.label} r={R} cx="100" cy="100" fill="none" stroke={d.color} strokeWidth="26" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} className="arc"><title>{d.label}: {d.v}</title></circle>; acc += len; return el; })}
    <text x="100" y="98" textAnchor="middle" className="d-num">{tot}</text><text x="100" y="118" textAnchor="middle" className="d-lbl">complaints</text></svg>
    <ul className="legend v">{data.filter((d) => d.v).map((d) => <li key={d.label}><i style={{ background: d.color }} />{d.label}<b>{d.v}</b></li>)}</ul></div>;
}
function Bars({ data, max }: { data: { label: string; v: number; v2?: number }[]; max?: number }) {
  const m = max || Math.max(1, ...data.map((d) => d.v));
  return <div className="hbars">{data.map((d, i) => <div key={d.label} className="hb"><span>{d.label}</span><div className="track"><i style={{ width: `${(d.v / m) * 100}%`, animationDelay: `${i * 60}ms` }} />{d.v2 != null && <i className="b2" style={{ width: `${(d.v2 / m) * 100}%`, animationDelay: `${i * 60}ms` }} />}</div><b>{d.v2 != null ? `${d.v2}/${d.v}` : d.v}</b></div>)}</div>;
}
function Line({ pts }: { pts: { label: string; v: number }[] }) {
  const W = 520, H = 160, m = Math.max(1, ...pts.map((p) => p.v)); const x = (i: number) => 20 + (i * (W - 40)) / (pts.length - 1); const y = (v: number) => H - 24 - (v / m) * (H - 48);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.v)}`).join(' ');
  return <svg viewBox={`0 0 ${W} ${H}`} className="line-chart" role="img" aria-label="Complaints per day, last 14 days">
    {[0, 0.5, 1].map((k) => <line key={k} x1="20" x2={W - 20} y1={y(m * k)} y2={y(m * k)} className="grid" />)}
    <path d={`${d} L${x(pts.length - 1)},${H - 24} L20,${H - 24} Z`} className="area" /><path d={d} className="stroke" />
    {pts.map((p, i) => <g key={i}><circle cx={x(i)} cy={y(p.v)} r="3.5" className="pt"><title>{p.label}: {p.v}</title></circle>{i % 2 === 0 && <text x={x(i)} y={H - 6} textAnchor="middle" className="ax">{p.label}</text>}</g>)}</svg>;
}

export default function Analytics() {
  const all = useStore((s) => s.complaints); const links = useStore((s) => s.dupLinks);
  useEffect(() => { if (getState().demo.done.includes(12)) demoDone(13); }, []);
  const live = all.filter((c) => !c.mergedInto);
  const resolved = live.filter((c) => c.status === 'resolved'); const active = live.filter((c) => c.status !== 'resolved');
  const times = resolved.map(hoursToResolve).filter((x): x is number => x != null); const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
  const citizenConfirmed = resolved.filter((c) => c.history.some((h) => h.note.startsWith('Citizen confirmed'))).length;
  const byCat = (Object.keys(CATEGORIES) as Category[]).map((k) => ({ label: CATEGORIES[k].en, v: live.filter((c) => c.category === k).length, color: CATEGORIES[k].color }));
  const byArea = AREAS.map((a) => ({ label: a.name, v: live.filter((c) => c.area === a.name).length, v2: live.filter((c) => c.area === a.name && c.status === 'resolved').length })).filter((x) => x.v).sort((a, b) => b.v - a.v);
  const depts = Array.from(new Set(live.map((c) => c.department))).map((d) => ({ label: d, v: live.filter((c) => c.department === d).length, v2: live.filter((c) => c.department === d && c.status === 'resolved').length }));
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5); const key = d.toISOString().slice(0, 10); return { label: `${d.getDate()}/${d.getMonth() + 1}`, v: all.filter((c) => c.createdAt.slice(0, 10) === key).length }; });
  const ch = (k: string) => live.filter((c) => c.channel === k).length;
  const followed = all.reduce((a, c) => a + c.followers.length, 0);
  return <Page><div className="container section">
    <div className="page-head"><div><h1>City analytics & social impact</h1><p className="muted"><span className="badge demo-b">Synthetic demonstration data</span> Every number is calculated live from the complaint records on this device. No real-world statistics are claimed.</p></div></div>
    <div className="kpis">
      <Reveal><div className="kpi"><b><Counter value={live.length} /></b><span>Total complaints</span></div></Reveal>
      <Reveal delay={80}><div className="kpi"><b><Counter value={active.length} /></b><span>Active</span></div></Reveal>
      <Reveal delay={160}><div className="kpi"><b><Counter value={resolved.length} /></b><span>Resolved</span></div></Reveal>
      <Reveal delay={240}><div className="kpi"><b>{times.length ? <Counter value={Math.round(avg * 10) / 10} suffix=" h" /> : '—'}</b><span>Avg. resolution time</span></div></Reveal>
    </div>
    <div className="charts">
      <div className="card"><h4>Category distribution</h4><Donut data={byCat} /></div>
      <div className="card"><h4>Complaints per day (last 14 days)</h4><Line pts={days} /></div>
      <div className="card"><h4>Area-wise complaints <small className="muted">resolved / total</small></h4><Bars data={byArea} /></div>
      <div className="card"><h4>Department performance <small className="muted">resolved / assigned</small></h4><Bars data={depts} /></div>
      <div className="card"><h4>Reporting channel</h4><Bars data={[{ label: '🎙️ Voice (JanVaani)', v: ch('voice') }, { label: '📸 Camera (CivicVision)', v: ch('camera') }, { label: '✍️ Typed', v: ch('text') }]} /></div>
      <div className="card"><h4>SmartMerge & community</h4><div className="mini-k">
        <div><b>{links.filter((l) => l.status === 'merged').length}</b><span>merges approved by officers</span></div>
        <div><b>{links.filter((l) => l.status === 'rejected').length}</b><span>kept separate</span></div>
        <div><b>{followed}</b><span>citizens following existing issues instead of duplicating</span></div>
        <div><b>{citizenConfirmed}</b><span>citizen-confirmed resolutions (this session)</span></div>
        <div><b>{live.filter((c) => c.status === 'reopened').length}</b><span>reopened</span></div></div></div>
    </div>
  </div></Page>;
}
