import { ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Logo, timeAgo } from './ui';
import { currentUser, getState, loginAs, logout, markRead, resetDemo, setDemoOpen, setSettings, useStore, demoDone } from '../lib/store';
import { useT } from '../lib/i18n';
import { createRecognizer, speak, speechSupported } from '../lib/media';
import { JMC } from '../lib/data';

export function useMe() { useStore((s) => String(s.userId) + s.users.length); return currentUser(); }

export function Nav() {
  // Public (logged-out) top navigation
  const t = useT(); const me = useMe(); const nav = useNavigate();
  const s = useStore((x) => x.settings);
  const notes = useStore((x) => x.notifications.filter((n) => n.userId === x.userId));
  const [open, setOpen] = useState(false); const [bell, setBell] = useState(false);
  const unread = notes.filter((n) => !n.read).length;
  const role = me?.role;
  const links: [string, string][] = !me ? [['/', t('login')], ['/about', t.lang === 'hi' ? 'CivicAI के बारे में' : 'About CivicAI'], ['/privacy', t.lang === 'hi' ? 'गोपनीयता' : 'Privacy']]
    : role === 'citizen' ? [['/app', t('dashboard')], ['/report', t('report')], ['/track', t('track')], ['/live', t('live')]]
    : role === 'officer' ? [['/officer', t('officer')], ['/map', t('map')], ['/analytics', t('analytics')], ['/live', t('live')]]
    : role === 'worker' ? [['/worker', t('worker')], ['/live', t('live')]]
    : [['/officer', t('officer')], ['/admin', 'Admin'], ['/analytics', t('analytics')], ['/live', t('live')]];
  if (!me) {
    // Logged-out header styled after the "Hales" template by Squarespace (style only, no Squarespace code):
    // cream bar, plain text links on the left, centred serif site title, Log in on the right.
    const hi = t.lang === 'hi';
    const left: [string, string][] = [['/about', hi ? 'हमारे बारे में' : 'Our Story'], ['/how', hi ? 'कैसे काम करता है' : 'How it Works'], ['/privacy', hi ? 'गोपनीयता' : 'Privacy']];
    return (
      <header className="sq-header">
        <nav className={`sq-left ${open ? 'open' : ''}`} aria-label="Main">
          {left.map(([to, l]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} end>{l}</NavLink>)}
          <a href={JMC.register} target="_blank" rel="noreferrer">{hi ? 'JMC पोर्टल ↗' : 'JMC Portal ↗'}</a>
        </nav>
        <Link to="/about" className="sq-title" onClick={() => setOpen(false)}><Logo size={30} text={false} /><span>CivicAI</span></Link>
        <div className="sq-right">
          <VoiceNav />
          <button className="sq-text" onClick={() => setSettings({ lang: s.lang === 'en' ? 'hi' : 'en' })} aria-label="Switch language">{s.lang === 'en' ? 'हिन्दी' : 'English'}</button>
          <button className="sq-text" aria-label="Toggle dark mode" onClick={() => setSettings({ theme: s.theme === 'dark' ? 'light' : 'dark' })}>{s.theme === 'dark' ? '☀️' : '🌙'}</button>
          <NavLink to="/" className="sq-text" end>{t('login')}</NavLink>
          <button className="sq-text sq-burger" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
        </div>
      </header>
    );
  }
  return (
    <header className="nav glass">
      <Link to={me ? '/app' : '/'} className="brand" onClick={() => setOpen(false)}><Logo /></Link>
      <nav className={`links ${open ? 'open' : ''}`} aria-label="Main">
        {links.map(([to, l]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} end>{l}</NavLink>)}
        {me && <NavLink to="/features" onClick={() => setOpen(false)}>{t.lang === 'hi' ? 'सभी फ़ीचर' : 'All features'}</NavLink>}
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
        ) : (<><Link to="/" className="btn sm">🔐 {t('login')} / Demo</Link></>)}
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
        [/report|complaint|शिकायत|रिपोर्ट/, '/report'], [/live|google|satellite|लाइव/, '/live'], [/map|नक्शा|मैप/, '/map'], [/track|status|ट्रैक|स्थिति/, '/track'],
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
  useEffect(() => {
    const d = getState().demo.done;
    if (userId === 'u-off' && d.includes(6)) demoDone(7);
    if (userId === 'u-wrk' && d.includes(8)) demoDone(9);
    if (userId === 'u-cit' && d.includes(10)) demoDone(11);
  }, [userId, demo.done.length]);
  const next = STEPS.findIndex((_, i) => !demo.done.includes(i + 1));
  const go = (i: number) => { const s = STEPS[i]; if (getState().userId !== s.role) loginAs(s.role); setDemoOpen(false); nav(i === 11 && demo.complaintId ? `/track/${demo.complaintId}` : s.to); };
  return (
    <div className="demo-pill-wrap">
      <div className="demo-pill">
        <button className="dp-main" onClick={() => setDemoOpen(!demo.open)} aria-expanded={demo.open} title="Guided judge demo">
          <span className="ring-prog" style={{ '--p': `${(demo.done.length / 13) * 360}deg` } as any}><b>{demo.done.length}</b></span>
          <span className="dp-txt"><small>Judge demo · {demo.done.length}/13</small><b>{next === -1 ? 'Complete 🎉' : STEPS[next].t}</b></span>
        </button>
        {next !== -1 && <button className="btn sm" onClick={() => go(next)}>Go →</button>}
      </div>
      {demo.open && (
        <div className="demo-pop" role="dialog" aria-label="Guided judge demo">
          <div className="row between"><b>🎬 Guided judge demo</b><button className="icon-btn" onClick={() => setDemoOpen(false)} aria-label="Close">✕</button></div>
          <p className="muted small">A simulation on fictional data. Nothing is sent to any government system.</p>
          <div className="bar"><i style={{ width: `${(demo.done.length / 13) * 100}%` }} /></div>
          <ol>{STEPS.map((s, i) => { const done = demo.done.includes(i + 1); const cur = i === next; return (
            <li key={i} className={`${done ? 'done' : ''} ${cur ? 'cur' : ''}`}><span className="n">{done ? '✓' : i + 1}</span><div><b>{s.t}</b>{cur && <p>{s.hint}</p>}</div>{cur && <button className="btn sm" onClick={() => go(i)}>Go</button>}</li>); })}</ol>
          {next === -1 && <p className="ok-msg">🎉 Demo complete: reported by photo + voice, routed, fixed, verified and measured.</p>}
          <button className="btn ghost sm full" onClick={() => { if (confirm('Reset all demo data on this device?')) { resetDemo(); setDemoOpen(false); nav('/'); } }}>↺ Reset demo</button>
        </div>
      )}
    </div>
  );
}

// ---------- Logged-in app shell: sidebar + topbar (shadcn/ui "sidebar dashboard" layout pattern) ----------
const P: Record<string, string> = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', camera: 'M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14', radio: 'M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z', chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', tool: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
};
export const Icon = ({ n, size = 18 }: { n: keyof typeof P; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;

type Item = [string, string, keyof typeof P];
function navFor(role: string, t: ReturnType<typeof useT>): [string, Item[]][] {
  const hi = t.lang === 'hi';
  const city: Item[] = [['/map', t('map'), 'map'], ['/live', t('live'), 'radio']];
  const more: Item[] = [['/features', hi ? 'सभी फ़ीचर' : 'All features', 'grid'], ['/settings', t('settings'), 'cog'], ['/about', hi ? 'CivicAI के बारे में' : 'About CivicAI', 'info']];
  if (role === 'citizen') return [[hi ? 'नागरिक' : 'Citizen', [['/app', t('dashboard'), 'home'], ['/report', t('report'), 'camera'], ['/track', hi ? 'मेरी शिकायतें' : 'My complaints', 'list']]], [hi ? 'शहर' : 'City', city], [hi ? 'अन्य' : 'More', more]];
  if (role === 'worker') return [[hi ? 'फील्ड' : 'Field', [['/worker', hi ? 'मेरे काम' : 'My tasks', 'tool']]], [hi ? 'शहर' : 'City', city], [hi ? 'अन्य' : 'More', more]];
  const ops: Item[] = [['/officer', hi ? 'कमांड सेंटर' : 'Command centre', 'shield'], ['/analytics', t('analytics'), 'chart']];
  if (role === 'admin') ops.push(['/admin', 'Admin', 'users']);
  return [[hi ? 'नगर निगम' : 'Municipal', ops], [hi ? 'शहर' : 'City', city], [hi ? 'अन्य' : 'More', more]];
}
const ROLE_LABEL: Record<string, string> = { citizen: 'Citizen', officer: 'Municipal officer', worker: 'Field worker', admin: 'Administrator' };

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT(); const me = useMe()!; const nav = useNavigate();
  return (<>
    <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Sidebar">
      <Link to="/" className="sb-brand" onClick={onClose}><Logo size={32} /></Link>
      <nav className="sb-nav">
        {navFor(me.role, t).map(([g, items]) => <div key={g} className="sb-group"><span className="sb-label">{g}</span>
          {items.map(([to, l, ic]) => <NavLink key={to} to={to} onClick={onClose} end={to !== '/track'}><Icon n={ic} /><span>{l}</span></NavLink>)}</div>)}
      </nav>
      {me.demo && <div className="sb-switch"><span className="sb-label">Switch demo role</span>
        <select value={me.id} onChange={(e) => { loginAs(e.target.value); onClose(); nav('/'); }} aria-label="Switch demo role">
          <option value="u-cit">👩 Citizen</option><option value="u-off">🧑‍💼 Municipal officer</option><option value="u-wrk">👷 Field worker</option><option value="u-adm">🛡️ Administrator</option></select></div>}
      <div className="sb-user">
        <Link to="/settings" className="avatar" onClick={onClose}>{me.name[0]}</Link>
        <div className="sb-who"><b>{me.name}</b><small>{ROLE_LABEL[me.role]}{me.demo ? ' · demo' : ''}</small></div>
        <button className="icon-btn" title={t('logout')} aria-label={t('logout')} onClick={() => { logout(); nav('/'); }}><Icon n="logout" /></button>
      </div>
    </aside>
    {open && <div className="sb-scrim" onClick={onClose} />}
  </>);
}

const TITLES: [RegExp, string, string][] = [[/^\/app/, 'Dashboard', 'डैशबोर्ड'], [/^\/report/, 'Report a problem', 'समस्या दर्ज करें'], [/^\/track\/./, 'Complaint details', 'शिकायत विवरण'], [/^\/track/, 'My complaints', 'मेरी शिकायतें'],
  [/^\/map/, 'CityPulse map', 'सिटीपल्स नक्शा'], [/^\/live/, 'Live city', 'लाइव शहर'], [/^\/officer/, 'Command centre', 'कमांड सेंटर'], [/^\/worker/, 'My tasks', 'मेरे काम'], [/^\/analytics/, 'Analytics', 'विश्लेषण'],
  [/^\/admin/, 'Administration', 'प्रशासन'], [/^\/settings/, 'Settings', 'सेटिंग्स'], [/^\/features/, 'All features', 'सभी फ़ीचर'], [/^\/about/, 'About CivicAI', 'CivicAI के बारे में']];
export function Topbar({ onMenu }: { onMenu: () => void }) {
  const t = useT(); const me = useMe()!; const nav = useNavigate(); const loc = useLocation(); const s = useStore((x) => x.settings);
  const notes = useStore((x) => x.notifications.filter((n) => n.userId === x.userId)); const [bell, setBell] = useState(false);
  const unread = notes.filter((n) => !n.read).length; const title = TITLES.find(([re]) => re.test(loc.pathname));
  return (
    <header className="topbar">
      <button className="icon-btn burger-sb" aria-label="Open menu" onClick={onMenu}>☰</button>
      <div className="tb-title"><small>CivicAI · Jabalpur (pilot)</small><b>{title ? (t.lang === 'hi' ? title[2] : title[1]) : 'CivicAI'}</b></div>
      <DemoGuide />
      <div className="tb-right">
        <VoiceNav />
        <button className="pill lang" onClick={() => setSettings({ lang: s.lang === 'en' ? 'hi' : 'en' })} aria-label="Switch language">{s.lang === 'en' ? 'हिन्दी' : 'EN'}</button>
        <button className="icon-btn" aria-label="Toggle dark mode" onClick={() => setSettings({ theme: s.theme === 'dark' ? 'light' : 'dark' })}>{s.theme === 'dark' ? '☀️' : '🌙'}</button>
        <div className="bell-wrap">
          <button className="icon-btn" aria-label={`Notifications, ${unread} unread`} onClick={() => { setBell(!bell); if (!bell) setTimeout(() => markRead(me.id), 1500); }}>🔔{unread > 0 && <i className="dotc">{unread}</i>}</button>
          {bell && <div className="bell" role="dialog" aria-label="Notifications"><h4>{t('notifications')}</h4>
            {notes.length === 0 && <p className="muted small">No notifications yet. You'll be notified at each status change.</p>}
            {notes.slice(0, 12).map((n) => <button key={n.id} className={`note ${n.read ? '' : 'unread'}`} onClick={() => { setBell(false); nav(`/track/${n.complaintId}`); }}>{s.lang === 'hi' ? n.textHi : n.text}<small>{timeAgo(n.at)}</small></button>)}</div>}
        </div>
      </div>
    </header>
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
            : <button className="btn" onClick={() => { close(); loginAs('u-cit'); setDemoOpen(false); nav('/report?demo=1'); }}>▶ Start the judge demo</button>}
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
