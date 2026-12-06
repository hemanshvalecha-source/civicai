import { FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AREAS, Lang, photo } from '../lib/data';
import { deleteDrafts, getState, login, loginAs, register, resetDemo, setRole, setSettings, updateProfile, useStore } from '../lib/store';
import { Img, Logo, timeAgo } from '../components/ui';
import { Page, useMe } from '../components/shell';

const home = (role: string) => (role === 'officer' || role === 'admin' ? '/officer' : role === 'worker' ? '/worker' : '/app');

function AuthShell({ children, title }: { children: React.ReactNode; title: string }) {
  return <Page className="auth"><div className="auth-grid">
    <div className="auth-art"><Img src={photo('city', 1200)} alt="Indian city street" /><div className="auth-quote"><Logo size={40} /><h2 className="serif">Your voice.<br />Your city.<br /><em>Your change.</em></h2><p>Report civic problems by photo or voice, in Hindi or English.</p></div></div>
    <div className="auth-form"><h1>{title}</h1>{children}</div></div></Page>;
}

export function DemoAccess() {
  const nav = useNavigate(); const [qs] = useSearchParams();
  const go = (id: string, role: string) => { loginAs(id); nav(qs.get('next') || home(role)); };
  return <div className="demo-access"><h4>⚡ One-click demo access <span className="badge demo-b">fictional accounts</span></h4>
    <div className="demo-roles">
      {[['u-cit', 'citizen', '👩', 'Citizen'], ['u-off', 'officer', '🧑‍💼', 'Municipal officer'], ['u-wrk', 'worker', '👷', 'Field worker'], ['u-adm', 'admin', '🛡️', 'Administrator']].map(([id, r, ic, l]) => (
        <button key={id} className="role-btn" onClick={() => go(id, r)}><span>{ic}</span>{l}</button>))}
    </div><p className="muted small">No personal information needed. Demo data stays on this device.</p></div>;
}

export function Login() { return <AuthShell title="Welcome back"><DemoAccess /><div className="or">or log in with an account created on this device</div><LoginForm /></AuthShell>; }
export function LoginForm() {
  const nav = useNavigate(); const [qs] = useSearchParams(); const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [show, setShow] = useState(false); const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => { e.preventDefault(); setErr(''); try { await login(email, pw); const u = getState().users.find((x) => x.id === getState().userId)!; nav(qs.get('next') || home(u.role)); } catch (x: any) { setErr(x.message); } };
  return <form onSubmit={submit} noValidate>
      <label>Email<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <label>Password<div className="pw"><input type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required /><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? '🙈' : '👁️'}</button></div></label>
      {err && <p className="warn">{err}</p>}
      <button className="btn full big">Log in</button>
      <div className="row between small"><Link to="/forgot">Forgot password?</Link><Link to="/signup">Create account</Link></div>
    </form>;
}

function strength(p: string) { let s = 0; if (p.length >= 8) s++; if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; if (p.length >= 12) s++; return Math.min(4, s); }
export function Signup() { return <AuthShell title="Create your citizen account"><SignupForm /></AuthShell>; }
export function SignupForm() {
  const nav = useNavigate(); const [qs] = useSearchParams();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '', city: 'Jabalpur', lang: 'en' as Lang, consent: false });
  const [show, setShow] = useState(false); const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  const up = (k: string, v: any) => setF({ ...f, [k]: v }); const st = strength(f.password);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) er.email = 'Enter a valid email address.';
    if (f.phone && !/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, '').slice(-10))) er.phone = 'Enter a valid 10-digit Indian mobile number or leave blank.';
    if (st < 3) er.password = 'Use at least 8 characters with upper & lower case, a number and a symbol.';
    if (f.password !== f.confirm) er.confirm = 'Passwords do not match.';
    if (!f.consent) er.consent = 'Please accept the privacy notice to continue.';
    setErrs(er); if (Object.keys(er).length) return;
    setBusy(true);
    try { await register({ name: f.name.trim(), email: f.email.trim(), phone: f.phone || undefined, password: f.password, city: f.city, lang: f.lang }); nav(qs.get('next') || '/app'); } catch (x: any) { setErrs({ email: x.message }); } finally { setBusy(false); }
  };
  return <>
    <p className="note-box demo">Prototype: accounts are stored only on this device with a hashed password. Production uses an established auth provider (see README). Officer/worker roles are assigned by an administrator, never self-registered.</p>
    <form onSubmit={submit} noValidate className="form2">
      <label>Full name<input value={f.name} onChange={(e) => up('name', e.target.value)} autoComplete="name" />{errs.name && <em>{errs.name}</em>}</label>
      <label>Email address<input type="email" value={f.email} onChange={(e) => up('email', e.target.value)} autoComplete="email" />{errs.email && <em>{errs.email}</em>}</label>
      <label>Contact number <small className="muted">(optional)</small><input type="tel" value={f.phone} onChange={(e) => up('phone', e.target.value)} autoComplete="tel" />{errs.phone && <em>{errs.phone}</em>}</label>
      <label>City / municipality<select value={f.city} onChange={(e) => up('city', e.target.value)}><option>Jabalpur</option><option>Other (pilot not yet available)</option></select></label>
      <label>Create password<div className="pw"><input type={show ? 'text' : 'password'} value={f.password} onChange={(e) => up('password', e.target.value)} autoComplete="new-password" /><button type="button" onClick={() => setShow(!show)} aria-label="Show or hide password">{show ? '🙈' : '👁️'}</button></div>
        <div className={`meter s${st}`} aria-label={`Password strength ${['very weak', 'weak', 'fair', 'good', 'strong'][st]}`}><i /><i /><i /><i /></div><small className="muted">{['Very weak', 'Weak', 'Fair', 'Good', 'Strong'][st]}</small>{errs.password && <em>{errs.password}</em>}</label>
      <label>Confirm password<input type={show ? 'text' : 'password'} value={f.confirm} onChange={(e) => up('confirm', e.target.value)} autoComplete="new-password" />{errs.confirm && <em>{errs.confirm}</em>}</label>
      <label>Preferred language<select value={f.lang} onChange={(e) => up('lang', e.target.value)}><option value="en">English</option><option value="hi">हिन्दी</option></select></label>
      <label className="check span2"><input type="checkbox" checked={f.consent} onChange={(e) => up('consent', e.target.checked)} /><span>I have read the <Link to="/privacy" target="_blank">privacy notice</Link> and agree that my complaint details are processed to route civic issues.{errs.consent && <em>{errs.consent}</em>}</span></label>
      <button className="btn full big span2" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
    </form></>;
}

export function Forgot() {
  const [sent, setSent] = useState(false); const [email, setEmail] = useState('');
  return <AuthShell title="Reset your password">
    {sent ? <p className="note-box demo">In production, the authentication provider emails a secure reset link to <b>{email}</b>. This prototype cannot send email, and demo accounts don't need passwords: use one-click demo access.</p>
      : <form onSubmit={(e) => { e.preventDefault(); if (/\S+@\S+\.\S+/.test(email)) setSent(true); }}><label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label><button className="btn full big">Send reset link</button></form>}
    <Link to="/login">← Back to log in</Link></AuthShell>;
}

export function Settings() {
  const me = useMe(); const s = useStore((x) => x.settings); const drafts = useStore((x) => x.drafts); const nav = useNavigate();
  const [name, setName] = useState(me?.name || ''); const [area, setArea] = useState('');
  const toggle = (k: keyof typeof s, label: string, desc: string) => <label className="toggle"><input type="checkbox" checked={Boolean(s[k])} onChange={(e) => setSettings({ [k]: e.target.checked } as any)} /><span className="sw" /><span><b>{label}</b><small>{desc}</small></span></label>;
  return <Page><div className="container narrow section">
    <h1>Profile & settings</h1>
    {me && <div className="card"><h3>Profile</h3><div className="kv"><span>Role</span><b>{me.role}{me.demo && ' (demo account)'}</b><span>Email</span><b>{me.email}</b><span>City</span><b>{me.city}</b></div>
      <label>Display name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label>Home area (private, used to show nearby issues)<select value={area} onChange={(e) => setArea(e.target.value)}><option value="">Not set</option>{AREAS.map((a) => <option key={a.name}>{a.name}</option>)}</select></label>
      <button className="btn" onClick={() => { updateProfile({ name }); alert('Profile saved.'); }}>Save profile</button></div>}
    <div className="card"><h3>Language & accessibility</h3>
      <div className="row gap"><button className={`chip ${s.lang === 'en' ? 'on' : ''}`} onClick={() => setSettings({ lang: 'en' })}>English</button><button className={`chip ${s.lang === 'hi' ? 'on' : ''}`} onClick={() => setSettings({ lang: 'hi' })}>हिन्दी</button></div>
      <label className="toggle"><input type="checkbox" checked={s.theme === 'dark'} onChange={(e) => setSettings({ theme: e.target.checked ? 'dark' : 'light' })} /><span className="sw" /><span><b>Dark mode</b><small>Easier on the eyes at night</small></span></label>
      {toggle('contrast', 'High contrast', 'Maximum contrast colours and outlines')}
      {toggle('largeText', 'Large text', 'Bigger text and buttons everywhere')}
      {toggle('simple', 'Simple-language mode', 'Hides extra details; shows only the essentials')}
      {toggle('lowData', 'Low-bandwidth mode', 'Hides example photos, compresses uploads more, no 3D')}
      {toggle('reducedMotion', 'Reduce motion', 'Turns off animations')}
    </div>
    <div className="card"><h3>Offline drafts <small className="muted">stored only on this device</small></h3>
      {drafts.length === 0 ? <p className="muted">No drafts.</p> : drafts.map((d) => <div key={d.id} className="row between draft"><span>“{d.text.slice(0, 80)}”<small className="muted"> · {timeAgo(d.savedAt)}</small></span><span className="row gap"><button className="chip" onClick={() => { navigator.clipboard?.writeText(d.text); nav('/report?mode=speak'); }}>Copy & report</button><button className="chip" onClick={() => deleteDrafts(d.id)}>Delete</button></span></div>)}
      {drafts.length > 0 && <button className="btn ghost sm" onClick={() => deleteDrafts()}>Delete all drafts</button>}
    </div>
    <div className="card"><h3>Your data</h3><p className="muted">Everything in this prototype lives in your browser storage.</p><button className="btn danger" onClick={() => { if (confirm('Delete all CivicAI data on this device?')) { resetDemo(); nav('/'); } }}>Delete my data & reset</button></div>
  </div></Page>;
}

export function Admin() {
  const users = useStore((s) => s.users); const auditLog = useStore((s) => s.audit); const me = useMe();
  if (me?.role !== 'admin') return <Page><div className="container section"><h2>Administrators only</h2></div></Page>;
  return <Page><div className="container section"><h1>Administration</h1>
    <div className="card"><h3>Role assignment</h3><p className="muted small">Privileged roles are assigned here only, never through self-registration.</p>
      <table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>{users.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td><select value={u.role} disabled={u.id === me.id} onChange={(e) => setRole(u.id, e.target.value as any)}><option value="citizen">Citizen</option><option value="officer">Officer</option><option value="worker">Field worker</option><option value="admin">Admin</option></select></td></tr>)}</tbody></table></div>
    <div className="card"><h3>Audit log</h3>{auditLog.length === 0 ? <p className="muted">No actions yet.</p> : <ul className="audit">{auditLog.slice(0, 60).map((a, i) => <li key={i}><small>{new Date(a.at).toLocaleString()}</small> <b>{a.actor}</b> {a.action} {a.complaintId && <code>{a.complaintId}</code>}</li>)}</ul>}</div>
  </div></Page>;
}

/** First screen: log in / sign up, with one-click demo accounts for judges. */
export function Welcome() {
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  return <AuthShell title="Welcome to CivicAI">
    <p className="muted">Log in to report civic problems by photo or voice and track them to resolution.</p>
    <DemoAccess />
    <div className="tabs auth-tabs"><button className={tab === 'login' ? 'on' : ''} onClick={() => setTab('login')}>🔐 Log in</button><button className={tab === 'signup' ? 'on' : ''} onClick={() => setTab('signup')}>✨ Sign up</button></div>
    <div key={tab} className="fade-in">{tab === 'login' ? <LoginForm /> : <SignupForm />}</div>
    <p className="small center-txt"><Link to="/about">Explore CivicAI before logging in →</Link></p>
  </AuthShell>;
}
