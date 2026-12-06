import { gLinks } from '../lib/gmaps';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CATEGORIES, Complaint, JMC, STATUS, STATUS_ORDER, photo } from '../lib/data';
import { citizenReopen, citizenResolve, confirmStillExists, demoDone, getState, recordOfficialRef, toggleFollow, useStore } from '../lib/store';
import { distanceM } from '../lib/nlp';
import { useT } from '../lib/i18n';
import { BeforeAfter, CatBadge, Empty, Img, Reveal, SevBadge, StatusBadge, Timeline, timeAgo } from '../components/ui';
import { Page, useMe } from '../components/shell';

export function ComplaintCard({ c, to }: { c: Complaint; to?: string }) {
  const pct = c.status === 'reopened' ? 40 : Math.round((STATUS_ORDER.indexOf(c.status) / (STATUS_ORDER.length - 1)) * 100);
  return (
    <Link to={to || `/track/${c.id}`} className="c-card">
      <Img src={c.images[0] || photo(CATEGORIES[c.category].photo, 500)} alt={c.title} example={c.exampleImages || !c.images[0]} />
      <div className="c-body">
        <div className="row between"><code>{c.id}</code><SevBadge s={c.severity} /></div>
        <h4>{c.title}</h4>
        <div className="row gap wrap"><CatBadge c={c.category} /><StatusBadge s={c.status} /></div>
        <div className="prog"><i style={{ width: `${pct}%`, background: STATUS[c.status].color }} /></div>
        <small className="muted">📍 {c.area} · {timeAgo(c.createdAt)}</small>
      </div>
    </Link>
  );
}

export function Dashboard() {
  const t = useT(); const me = useMe(); const nav = useNavigate();
  const all = useStore((s) => s.complaints); const notes = useStore((s) => s.notifications.filter((n) => n.userId === s.userId));
  if (!me) return null;
  const mine = all.filter((c) => c.reporterId === me.id || c.followers.includes(me.id));
  const active = mine.filter((c) => c.status !== 'resolved'); const done = mine.filter((c) => c.status === 'resolved');
  const center = { lat: 23.1689, lng: 79.9312 };
  const nearby = all.filter((c) => !mine.includes(c) && c.status !== 'resolved').sort((a, b) => distanceM(center, a) - distanceM(center, b)).slice(0, 4);
  const review = mine.filter((c) => c.status === 'citizen_review');
  return (
    <Page className="dash">
      <div className="container">
        <section className="welcome">
          <div className="welcome-bg"><Img src={photo('city', 1400)} alt="" /></div>
          <div className="welcome-in">
            <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <h1>{t('welcome')}, {me.name.split(' ')[0]} 👋</h1>
            <p>{t('tagline')}</p>
            <div className="quick">
              <button className="qa blue" onClick={() => nav('/report?mode=scan')}><span>📸</span><b>CivicVision AI</b><small>{t('scan')}</small></button>
              <button className="qa teal" onClick={() => nav('/report?mode=speak')}><span>🎙️</span><b>JanVaani AI</b><small>{t('speak')}</small></button>
              <button className="qa light" onClick={() => nav('/report?mode=text')}><span>✍️</span><b>{t('manual')}</b><small>{t('type')}</small></button>
            </div>
          </div>
        </section>

        {review.length > 0 && <div className="alert pop">🔔 {review.length} complaint(s) need your review: the field team uploaded resolution evidence. <Link to={`/track/${review[0].id}`} className="btn sm">Review now</Link></div>}

        <div className="dash-grid">
          <section>
            <h3>{t('myActive')} <span className="count">{active.length}</span></h3>
            {active.length === 0 ? <Empty icon="🌱" title="No active complaints"><p className="muted">Spotted a problem? Report it in under a minute.</p><Link className="btn sm" to="/report">Report a problem</Link></Empty>
              : <div className="cards">{active.map((c, i) => <Reveal key={c.id} delay={i * 60}><ComplaintCard c={c} /></Reveal>)}</div>}
            <h3>{t('resolved')} <span className="count">{done.length}</span></h3>
            {done.length === 0 ? <p className="muted">Resolved complaints you confirmed will appear here.</p> : <div className="cards">{done.map((c) => <ComplaintCard key={c.id} c={c} />)}</div>}
            <h3>{t('nearby')} <small className="muted">around Napier Town (demo home area)</small></h3>
            <div className="cards">{nearby.map((c) => <div key={c.id} className="nearby-wrap"><ComplaintCard c={c} /><div className="row gap"><button className="chip" onClick={() => toggleFollow(c.id)}>{c.followers.includes(me.id) ? '★ Following' : '☆ Follow'}</button><button className="chip" onClick={() => { confirmStillExists(c.id); alert('Thanks: your confirmation was added anonymously.'); }}>Still exists ({c.confirmations})</button></div></div>)}</div>
          </section>
          <aside>
            <div className="card"><h4>🔔 {t('notifications')}</h4>{notes.length === 0 ? <p className="muted small">You'll be notified at every status change.</p> : notes.slice(0, 6).map((n) => <Link key={n.id} to={`/track/${n.complaintId}`} className={`note ${n.read ? '' : 'unread'}`}>{t.lang === 'hi' ? n.textHi : n.text}<small>{timeAgo(n.at)}</small></Link>)}</div>
            <div className="card"><h4>🏛️ {t('contacts')}</h4><p className="small">{t.lang === 'hi' ? JMC.nameHi : JMC.name}</p><a className="btn ghost sm full" href={JMC.register} target="_blank" rel="noreferrer">Official complaint portal ↗</a><a className="btn ghost sm full" href={JMC.track} target="_blank" rel="noreferrer">Track official complaint ↗</a><p className="muted small">Emergency? Dial 112. CivicAI is not an emergency service.</p></div>
            <div className="card"><h4>♿ {t('accessibility')}</h4><Link to="/settings" className="btn ghost sm full">Open settings</Link></div>
          </aside>
        </div>
      </div>
    </Page>
  );
}

export function TrackList() {
  const t = useT(); const me = useMe(); const all = useStore((s) => s.complaints);
  const [q, setQ] = useState(''); const [st, setSt] = useState(''); const [cat, setCat] = useState(''); const [date, setDate] = useState('');
  const mine = all.filter((c) => me && (c.reporterId === me.id || c.followers.includes(me.id)));
  const res = mine.filter((c) => (!q || `${c.id} ${c.title} ${c.area} ${CATEGORIES[c.category].en} ${CATEGORIES[c.category].hi}`.toLowerCase().includes(q.toLowerCase())) && (!st || c.status === st) && (!cat || c.category === cat) && (!date || c.createdAt.slice(0, 10) === date));
  return <Page><div className="container section"><h1>{t('track')}</h1>
    <div className="filters"><input placeholder={t('searchPh')} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
      <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.en}</option>)}</select>
      <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status"><option value="">All statuses</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.en}</option>)}</select>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" /></div>
    {res.length === 0 ? <Empty icon="🔎" title="No complaints match"><Link className="btn sm" to="/report">Report a problem</Link></Empty> : <div className="cards">{res.map((c) => <ComplaintCard key={c.id} c={c} />)}</div>}
  </div></Page>;
}

function structured(c: Complaint) {
  return `Civic complaint (prepared with CivicAI)\nCategory: ${CATEGORIES[c.category].en}\nDepartment: ${c.department}\nTitle: ${c.title}\nDescription: ${c.description}\nLocation: ${c.area}, Jabalpur (approx. ${c.lat.toFixed(4)}, ${c.lng.toFixed(4)})\nReported on: ${new Date(c.createdAt).toLocaleString()}\nSuggested priority: ${c.severity}\nCivicAI reference (not an official number): ${c.id}`;
}

function CivicConnect({ c }: { c: Complaint }) {
  const [mode, setMode] = useState<'portal' | 'email' | 'api'>('portal'); const [ok, setOk] = useState(false); const [copied, setCopied] = useState(false);
  const [ref, setRef] = useState(''); const [to, setTo] = useState(''); const text = structured(c);
  return <div className="card connect"><h3>🏛️ CivicConnect: send to municipality</h3>
    <p className="small">Authority: <b>{JMC.name}</b> · Department: <b>{c.department}</b></p>
    <div className="tabs">{(['portal', 'email', 'api'] as const).map((m) => <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{m === 'portal' ? '1 · Official portal' : m === 'email' ? '2 · Email draft' : '3 · API'}</button>)}</div>
    {mode !== 'api' && <><p className="small"><b>Exactly this will be shared</b> (no name, phone or email unless you add them yourself):</p><pre className="share">{text}</pre>
      <label className="check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> I confirm I want to share this information.</label></>}
    {mode === 'portal' && <div className="row gap wrap"><button className="btn" disabled={!ok} onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); }}>{copied ? '✓ Copied' : '📋 Copy complaint'}</button><a className={`btn ghost ${ok ? '' : 'disabled'}`} href={ok ? JMC.register : undefined} target="_blank" rel="noreferrer" aria-disabled={!ok}>Open JMC complaint portal ↗</a>
      <p className="muted small">The official portal may require OTP/CAPTCHA: you complete those yourself. CivicAI never bypasses them.</p></div>}
    {mode === 'email' && <div><label>Recipient email <small className="muted">(enter an official address you have verified on the municipality's own website; CivicAI does not ship an unverified address)</small><input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="verified official address" /></label>
      <a className={`btn ${ok && /\S+@\S+\.\S+/.test(to) ? '' : 'disabled'}`} href={ok && /\S+@\S+\.\S+/.test(to) ? `mailto:${to}?subject=${encodeURIComponent(`Civic complaint: ${c.title}`)}&body=${encodeURIComponent(text)}` : undefined}>✉️ Open email draft</a>
      <p className="muted small">Opens your own email app. Nothing is sent automatically.</p></div>}
    {mode === 'api' && <div className="note-box unavailable"><b>Direct electronic submission: not enabled.</b><p className="small">CivicAI has an adapter interface ready for authorised municipal systems (see README → Integration layer). It stays disabled until a municipality grants authorised API access, so no complaint is ever claimed as officially delivered.</p></div>}
    <hr /><h4>Official acknowledgement</h4>
    {c.officialRef ? <p className="ok-msg">Official complaint number <b>{c.officialRef.ref}</b> ({c.officialRef.portal}), entered by you on {new Date(c.officialRef.enteredAt).toLocaleDateString()}. <a href={JMC.track} target="_blank" rel="noreferrer">Track on JMC ↗</a></p>
      : <div className="row gap"><input placeholder="Official complaint number from JMC" value={ref} onChange={(e) => setRef(e.target.value)} /><button className="btn ghost" disabled={ref.trim().length < 3} onClick={() => recordOfficialRef(c.id, 'JMC Mayor Helpline portal', ref.trim())}>Save</button></div>}
    <p className="muted small">Official numbers are kept separate from CivicAI demo IDs.</p>
  </div>;
}

export function TrackDetail() {
  const { id } = useParams(); const me = useMe(); const c = useStore((s) => s.complaints.find((x) => x.id === id));
  const [reason, setReason] = useState(''); const [askReason, setAskReason] = useState<'' | 'still' | 'inspect'>('');
  const sim = useMemo(() => (c ? getState().complaints.filter((x) => x.mergedInto === c.id).length : 0), [c]);
  if (!c) return <Page><div className="container section"><Empty icon="❓" title="Complaint not found"><Link to="/track">Back</Link></Empty></div></Page>;
  const isOwner = me && (c.reporterId === me.id || c.followers.includes(me.id));
  return <Page><div className="container section">
    <Link to="/track" className="muted">← All complaints</Link>
    <div className="detail-head"><div><code className="big-id">{c.id}</code><span className="badge demo-b">CivicAI demo ID</span><h1>{c.title}</h1>
      <div className="row gap wrap"><CatBadge c={c.category} /><SevBadge s={c.severity} /><StatusBadge s={c.status} />{c.escalated && <span className="badge" style={{ '--c': '#DC2626' } as any}>Escalated</span>}</div></div>
      {me && <button className="btn ghost" onClick={() => toggleFollow(c.id)}>{c.followers.includes(me.id) ? '★ Following' : '☆ Follow'}</button>}</div>
    <div className="grid2 detail">
      <div>
        {c.afterImage && c.images[0] ? <div className="card fixproof"><h3>🔍 FixProof: before & after</h3><BeforeAfter before={c.images[0]} after={c.afterImage} />{c.resolutionNote && <p><b>Field team note:</b> {c.resolutionNote}</p>}<p className="muted small">Evidence shown without worker or citizen personal details. {c.exampleImages ? 'Demo images are example photos.' : ''}</p>
          {c.status === 'citizen_review' && isOwner && <div className="review-actions">
            <button className="btn big green" onClick={() => { citizenResolve(c.id); demoDone(12); }}>✓ Issue resolved</button>
            <button className="btn ghost" onClick={() => setAskReason('still')}>✗ Issue still exists</button>
            <button className="btn ghost" onClick={() => setAskReason('inspect')}>↻ Request another inspection</button>
            {askReason && <div className="row gap full"><input placeholder="Please explain briefly" value={reason} onChange={(e) => setReason(e.target.value)} /><button className="btn danger" disabled={reason.trim().length < 3} onClick={() => { citizenReopen(c.id, reason, askReason === 'inspect'); setAskReason(''); }}>Reopen</button></div>}
          </div>}
        </div> : <div className="card"><Img src={c.images[0] || photo(CATEGORIES[c.category].photo, 900)} alt={c.title} example={c.exampleImages || !c.images[0]} className="tall" /></div>}
        <div className="card"><h3>Details</h3><p style={{ whiteSpace: 'pre-wrap' }}>{c.description}</p>
          <div className="kv"><span>Department</span><b>{c.department}</b><span>Area</span><b>{c.area}, Jabalpur <span className="g-links"><a href={gLinks('', c).maps} target="_blank" rel="noopener noreferrer">Google Maps ↗</a> · <a href={gLinks('', c).street} target="_blank" rel="noopener noreferrer">Street View ↗</a> · <Link to="/live">Live view</Link></span></b><span>Reported</span><b>{new Date(c.createdAt).toLocaleString()}</b><span>Channel</span><b>{c.channel} · {c.language}</b><span>AI mode</span><b>{c.aiMode === 'live' ? 'Live AI' : c.aiMode === 'device' ? 'On-device AI (CLIP) + citizen confirmation' : c.aiMode === 'demo' ? 'Demonstration analysis' : c.aiMode === 'rules' ? 'On-device language rules' : 'Manual'}</b><span>Reports</span><b>{c.confirmations + 1 + sim} independent</b>{c.inspectionAt && <><span>Inspection</span><b>{new Date(c.inspectionAt).toLocaleString()}</b></>}</div>
          <details><summary>Why this priority?</summary><ul className="small">{c.severityReasons.map((r) => <li key={r}>{r}</li>)}</ul>{c.overrideReason && <p className="small"><b>Officer override:</b> {c.overrideReason}</p>}</details></div>
      </div>
      <div>
        <div className="card"><h3>Progress</h3><Timeline c={c} /></div>
        {isOwner && <CivicConnect c={c} />}
      </div>
    </div>
  </div></Page>;
}
