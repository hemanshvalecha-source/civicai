import { ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Logo, timeAgo } from './ui';
import { currentUser, getState, loginAs, logout, markRead, resetDemo, setDemoOpen, setSettings, useStore, demoDone } from '../lib/store';
import { useT } from '../lib/i18n';
import { createRecognizer, speak, speechSupported } from '../lib/media';

export function useMe() { useStore((s) => String(s.userId) + s.users.length); return currentUser(); }

export function Nav() {
  const t = useT(); const me = useMe(); const nav = useNavigate();
  const s = useStore((x) => x.settings);
  const notes = useStore((x) => x.notifications.filter((n) => n.userId === x.userId));
  const [open, setOpen] = useState(false); const [bell, setBell] = useState(false);
  const unread = notes.filter((n) => !n.read).length;
  const role = me?.role;
  const links: [string, string][] = !me ? [['/', t('home')], ['/features', t.lang === 'hi' ? 'सभी फ़ीचर' : 'All features'], ['/report', t('report')], ['/map', t('map')], ['/analytics', t('analytics')], ['/twin', t('twin')]]
    : role === 'citizen' ? [['/app', t('dashboard')], ['/report', t('report')], ['/track', t('track')], ['/map', t('map')]]
    : role === 'officer' ? [['/officer', t('officer')], ['/map', t('map')], ['/analytics', t('analytics')], ['/twin', t('twin')]]
    : role === 'worker' ? [['/worker', t('worker')], ['/map', t('map')]]
    : [['/officer', t('officer')], ['/admin', 'Admin'], ['/analytics', t('analytics')], ['/twin', t('twin')]];
  return (
    <header className="nav glass">
      <Link to={me ? '/app' : '/'} className="brand" onClick={() => setOpen(false)}><Logo /></Link>
      <nav className={`links ${open ? 'open' : ''}`} aria-label="Main">
        {links.map(([to, l]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} end>{l}</NavLink>)}
        {me && <NavLink to="/features" onClick={() => setOpen(false)}>{t.lang === 'hi' ? 'सभी फ़ीचर' : 'All features'}</NavLink>}
        {!me && <NavLink to="/login" className="nav-login" onClick={() => setOpen(false)}>{t('login')}</NavLink>}
      </nav>
      <div className="nav-right">
        <VoiceNav />
        <button className="pill lang" onClick={() => setSettings({ lang: s.lang === 'en' ? 'hi' : 'en' })} aria-label="Switch language">{s.lang === 'en' ? 'हिन्दी' : 'English'}</button>
        <button className="icon-btn" aria-label="Toggle dark mode" onClick={() => setSettings({ theme: s.theme === 'dark' ? 'light' : 'dark' })}>{s.theme === 'dark' ? '☀️' : '🌙'}</button>
        {me && (
          <div className="bell-wrap">
            <button className="icon-btn" aria-label={`Notifications, ${unread} unread`} onClick={() => { setBell(!bell); if (!bell) setTimeout(() => markRead(me.id), 1500); }}>🔔{unread > 0 && <i className="dotc">{unread}</i>}</button>
            {bell && (
              <div className="bell glass" role="dialog" aria-label="Notifications">
                <h4>{t('notifications')}</h4>
                {notes.length === 0 && <p className="muted">No notifications yet. You'll be notified at each status change.</p>}
                {notes.slice(0, 12).map((n) => <button key={n.id} className={`note ${n.read ? '' : 'unread'}`} onClick={() => { setBell(false); nav(`/track/${n.complaintId}`); }}>{s.lang === 'hi' ? n.textHi : n.text}<small>{timeAgo(n.at)}</small></button>)}
              </div>
            )}
          </div>
        )}
        {me ? (
          <div className="me">
            <Link to="/settings" className="avatar" title="Profile & settings">{me.name[0]}</Link>
            <button className="btn ghost sm" onClick={() => { logout(); nav('/'); }}>{t('logout')}</button>
          </div>
        ) : (<><Link to="/login" className="btn sm">🔐 {t('login')} / Demo</Link><Link to="/signup" className="btn ghost sm hide-m">{t('signup')}</Link></>)}
        <button className="icon-btn burger" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
      </div>
    </header>
  );
}

/** Voice-first navigation: say "report", "map", "track", "dashboard"… in Hindi or English. */
function VoiceNav() {
  const nav = useNavigate(); const lang = useStore((s) => s.settings.lang); const [on, setOn] = useState(false);
  if (!speechSupported()) return null;
  const go = () => {
    const r = createRecognizer(lang === 'hi' ? 'hi-IN' : 'en-IN', (txt) => {
      const t = txt.toLowerCase(); const map: [RegExp, string][] = [
        [/report|complaint|शिकायत|रिपोर्ट/, '/report'], [/map|नक्शा|मैप/, '/map'], [/track|status|ट्रैक|स्थिति/, '/track'],
        [/dashboard|home|होम|डैशबोर्ड/, '/app'], [/setting|सेटिंग/, '/settings'], [/analytic|विश्लेषण/, '/analytics']];
      const hit = map.find(([re]) => re.test(t)); if (hit) { r.stop(); nav(hit[1]); speak(lang === 'hi' ? 'ठीक है' : 'Opening', lang); }
    }, () => setOn(false), () => setOn(false));
    if (r) { r.continuous = false; r.start(); setOn(true); }
  };
  return <button className={`icon-btn ${on ? 'live' : ''}`} onClick={go} title="Voice navigation: say Report, Map, Track…" aria-label="Voice navigation">🎙️</button>;
}

export function Footer() {
  return (
    <footer className="footer">
      <div><Logo size={30} /><p className="muted">Your voice. Your city. Your change.</p><p className="muted small">Hackathon prototype. Demo complaints, accounts and statistics are fictional. CivicAI is not an emergency service: for emergencies dial 112.</p></div>
      <div><h5>Product</h5><Link to="/report">Report a problem</Link><Link to="/map">CityPulse map</Link><Link to="/track">Track complaints</Link><Link to="/how">How it works</Link></div>
      <div><h5>Official portals (Jabalpur)</h5><a href="https://mayorhelplinejmc.com/Complaint/complaint" target="_blank" rel="noreferrer">Register a complaint ↗</a><a href="https://mayorhelplinejmc.com/Complaint/track-complaint" target="_blank" rel="noreferrer">Track a complaint ↗</a></div>
      <div><h5>Trust</h5><Link to="/privacy">Privacy policy</Link><Link to="/settings">Accessibility settings</Link><span className="muted small">Photos: Unsplash (Unsplash License)</span></div>
    </footer>
  );
}

// ---------- Guided judge demo ----------
const STEPS: { t: string; hint: string; role: string; to: string }[] = [
  { t: 'Upload a sample garbage photo', hint: 'On Report, choose "Garbage dumping (sample)".', role: 'u-cit', to: '/report?demo=1' },
  { t: 'View the AI analysis', hint: 'Live AI if a key is configured, otherwise labelled demo analysis.', role: 'u-cit', to: '/report?demo=1' },
  { t: 'Add a Hindi voice report', hint: 'Tap the mic and speak, or use the sample Hindi transcript.', role: 'u-cit', to: '/report?demo=1' },
  { t: 'Confirm the generated complaint', hint: 'Answer the follow-up questions, then press Confirm.', role: 'u-cit', to: '/report?demo=1' },
  { t: 'Review the possible duplicate', hint: 'SmartMerge compares category, distance, text and image.', role: 'u-cit', to: '/report?demo=1' },
  { t: 'Submit within the demo platform', hint: 'Gets a DEMO-CIV id, separate from official ids.', role: 'u-cit', to: '/report?demo=1' },
  { t: 'Switch to the municipal officer', hint: 'Command centre with list, Kanban and map views.', role: 'u-off', to: '/officer' },
  { t: 'Assign it to a department', hint: 'Open the complaint and press Assign.', role: 'u-off', to: '/officer' },
  { t: 'Switch to the field worker', hint: 'Big-button mobile portal.', role: 'u-wrk', to: '/worker' },
  { t: 'Update status + upload evidence', hint: 'Start work, then upload the sample resolution photo.', role: 'u-wrk', to: '/worker' },
  { t: 'Return to the citizen dashboard', hint: 'See the notification and FixProof slider.', role: 'u-cit', to: '/app' },
  { t: 'Confirm the resolution', hint: 'Compare before/after and press "Issue resolved".', role: 'u-cit', to: '/track' },
  { t: 'View the updated analytics', hint: 'All KPIs are computed from the records.', role: 'u-off', to: '/analytics' },
];
export function DemoGuide() {
  const demo = useStore((s) => s.demo); const userId = useStore((s) => s.userId); const nav = useNavigate();
  // role-switch steps complete automatically
  useEffect(() => {
    const d = getState().demo.done;
    if (userId === 'u-off' && d.includes(6)) demoDone(7);
    if (userId === 'u-wrk' && d.includes(8)) demoDone(9);
    if (userId === 'u-cit' && d.includes(10)) demoDone(11);
  }, [userId, demo.done.length]);
  if (!demo.open) return <button className="demo-fab" onClick={() => setDemoOpen(true)}>▶ Judge demo</button>;
  const next = STEPS.findIndex((_, i) => !demo.done.includes(i + 1));
  return (
    <aside className="demo glass" aria-label="Guided judge demo">
      <div className="demo-h"><b>🎬 Guided judge demo</b><button className="icon-btn" onClick={() => setDemoOpen(false)} aria-label="Minimise">—</button></div>
      <p className="muted small">Everything here is a simulation on fictional data. Nothing is sent to any government system.</p>
      <div className="bar"><i style={{ width: `${(demo.done.length / 13) * 100}%` }} /></div>
      <ol>
        {STEPS.map((s, i) => {
          const done = demo.done.includes(i + 1); const cur = i === next;
          return (
            <li key={i} className={`${done ? 'done' : ''} ${cur ? 'cur' : ''}`}>
              <span className="n">{done ? '✓' : i + 1}</span>
              <div><b>{s.t}</b>{cur && <p>{s.hint}</p>}</div>
              {cur && <button className="btn sm" onClick={() => { if (getState().userId !== s.role) loginAs(s.role); nav(i === 11 && demo.complaintId ? `/track/${demo.complaintId}` : s.to); }}>Go</button>}
            </li>
          );
        })}
      </ol>
      {next === -1 && <p className="ok-msg">🎉 Demo complete: reported by photo + voice, routed, fixed, verified and measured.</p>}
      <button className="btn ghost sm full" onClick={() => { if (confirm('Reset all demo data on this device?')) { resetDemo(); nav('/'); } }}>↺ Reset demo</button>
    </aside>
  );
}

export function FirstVisit() {
  const seen = useStore((s) => s.settings.seenGuide); const [i, setI] = useState(0); const nav = useNavigate();
  if (seen) return null;
  const slides = [
    { ic: '📸🎙️', h: 'Report without typing', p: 'Snap a photo with CivicVision or just speak in Hindi or English with JanVaani.' },
    { ic: '🧠', h: 'AI organises it', p: 'Category, priority (with reasons), department and possible duplicates are prepared for you to confirm.' },
    { ic: '🏛️', h: 'Routed & tracked', p: 'Hand it to the official Jabalpur portal, follow every status change and verify the fix with before/after photos.' },
  ];
  const sl = slides[i]; const close = () => setSettings({ seenGuide: true });
  return (
    <div className="modal-bg" role="dialog" aria-modal="true" aria-label="How CivicAI works">
      <div className="modal glass pop">
        <div className="steps-dots">{slides.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
        <div className="big-ic">{sl.ic}</div><h3>{sl.h}</h3><p>{sl.p}</p>
        <div className="row gap">
          <button className="btn ghost" onClick={close}>Skip</button>
          {i < 2 ? <button className="btn" onClick={() => setI(i + 1)}>Next →</button>
            : <button className="btn" onClick={() => { close(); loginAs('u-cit'); setDemoOpen(true); nav('/report?demo=1'); }}>▶ Start the judge demo</button>}
        </div>
      </div>
    </div>
  );
}

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  const loc = useLocation();
  useEffect(() => { window.scrollTo({ top: 0 }); }, [loc.pathname]);
  return <main id="main" className={`page ${className}`}>{children}</main>;
}
