import { useSyncExternalStore } from 'react';
import { Audit, Complaint, DEMO_USERS, DupLink, Lang, Notification, Role, Severity, STATUS, Status, User, seedComplaints } from './data';

export interface Settings { lang: Lang; theme: 'light' | 'dark'; contrast: boolean; largeText: boolean; simple: boolean; lowData: boolean; reducedMotion: boolean; seenGuide: boolean }
export interface Draft { id: string; savedAt: string; text: string; category?: string; area?: string }
export interface State {
  users: User[]; userId: string | null; complaints: Complaint[]; notifications: Notification[]; audit: Audit[]; dupLinks: DupLink[];
  settings: Settings; drafts: Draft[]; demo: { open: boolean; done: number[]; complaintId?: string }; seq: number;
}
const KEY = 'civicai-state-v1';
const defaults = (): State => ({
  users: [...DEMO_USERS], userId: null, complaints: seedComplaints(), notifications: [], audit: [], dupLinks: [],
  settings: { lang: 'en', theme: 'light', contrast: false, largeText: false, simple: false, lowData: false, reducedMotion: false, seenGuide: false },
  drafts: [], demo: { open: false, done: [] }, seq: 2000,
});
function load(): State {
  try { const s = JSON.parse(localStorage.getItem(KEY) || ''); if (s && s.complaints) return { ...defaults(), ...s, settings: { ...defaults().settings, ...s.settings } }; } catch { /* first visit */ }
  return defaults();
}
let state: State = load();
const subs = new Set<() => void>();
function commit(next: State) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full: images too large */ }
  subs.forEach((f) => f());
}
export const getState = () => state;
// Live sync between open tabs: a report filed in one tab appears on the map in another (this tab keeps its own login & settings).
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => {
  if (e.key !== KEY || !e.newValue) return;
  try { const s = JSON.parse(e.newValue) as State; state = { ...state, complaints: s.complaints, notifications: s.notifications, dupLinks: s.dupLinks, audit: s.audit, seq: s.seq }; subs.forEach((f) => f()); } catch { /* ignore */ }
});
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function useStore<T>(sel: (s: State) => T): T { const s = useSyncExternalStore(subscribe, () => state); return sel(s); }
export const set = (fn: (s: State) => Partial<State>) => commit({ ...state, ...fn(state) });

export const currentUser = () => state.users.find((u) => u.id === state.userId) || null;
export function can(role: Role | undefined, action: 'report' | 'officer' | 'worker' | 'admin') {
  if (!role) return false;
  if (action === 'report') return true;
  if (action === 'officer') return role === 'officer' || role === 'admin';
  if (action === 'worker') return role === 'worker' || role === 'admin';
  return role === 'admin';
}
function guard(action: 'officer' | 'worker' | 'report') {
  const u = currentUser(); if (!can(u?.role, action)) throw new Error('You are not authorised to perform this action.');
  return u!;
}
const now = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2, 10);
const audit = (actor: string, action: string, complaintId?: string): Audit => ({ at: now(), actor, action, complaintId });

function notifyAll(c: Complaint, status: Status, extra = ''): Notification[] {
  const who = Array.from(new Set([c.reporterId, ...c.followers]));
  return who.map((userId) => ({ id: uid(), userId, complaintId: c.id, at: now(), read: false,
    text: `${c.id}: ${STATUS[status].en}${extra ? ' · ' + extra : ''}`, textHi: `${c.id}: ${STATUS[status].hi}${extra ? ' · ' + extra : ''}` }));
}
function update(id: string, fn: (c: Complaint) => Complaint, status: Status | null, note: string, actorAction: string, simulated = false) {
  const u = currentUser();
  let changed: Complaint | null = null;
  const complaints = state.complaints.map((c) => {
    if (c.id !== id) return c;
    let n = fn(c);
    if (status) n = { ...n, status, history: [...n.history, { status, at: now(), note, by: simulated ? `${u?.name} · simulated municipal action (demo)` : u?.name || 'System', simulated }] };
    changed = n; return n;
  });
  if (!changed) return;
  commit({ ...state, complaints, notifications: status ? [...notifyAll(changed, status, note === STATUS[status].en ? '' : note), ...state.notifications] : state.notifications, audit: [audit(u?.name || 'System', actorAction, id), ...state.audit].slice(0, 300) });
}

// ---------- Auth (demo) ----------
export async function sha256(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('civicai-demo-salt:' + s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
export function loginAs(id: string) { commit({ ...state, userId: id, audit: [audit(id, 'Signed in (demo)'), ...state.audit] }); }
export function logout() { commit({ ...state, userId: null }); }
export async function register(u: { name: string; email: string; phone?: string; password: string; city: string; lang: Lang }) {
  if (state.users.some((x) => x.email.toLowerCase() === u.email.toLowerCase())) throw new Error('An account with this email already exists on this device.');
  // Self-registration always creates a CITIZEN account. Privileged roles are assigned by an administrator.
  const user: User = { id: 'u-' + uid(), name: u.name, email: u.email, phone: u.phone, role: 'citizen', city: u.city, lang: u.lang, demo: false, pwHash: await sha256(u.password) };
  commit({ ...state, users: [...state.users, user], userId: user.id, settings: { ...state.settings, lang: u.lang } });
}
export async function login(email: string, password: string) {
  const u = state.users.find((x) => x.email.toLowerCase() === email.toLowerCase());
  if (!u || !u.pwHash || u.pwHash !== (await sha256(password))) throw new Error('Email or password is incorrect. Demo accounts use the one-click buttons.');
  loginAs(u.id);
}
export function updateProfile(p: Partial<User>) { set((s) => ({ users: s.users.map((u) => (u.id === s.userId ? { ...u, ...p, role: u.role } : u)) })); }
export function setRole(userId: string, role: Role) {
  const me = currentUser(); if (me?.role !== 'admin') throw new Error('Only administrators can assign roles.');
  set((s) => ({ users: s.users.map((u) => (u.id === userId ? { ...u, role } : u)), audit: [audit(me.name, `Assigned role ${role} to ${userId}`), ...s.audit] }));
}

// ---------- Complaints ----------
export function nextId() { const n = state.seq + 1; set(() => ({ seq: n })); return `DEMO-CIV-${n}`; }
export function submitComplaint(c: Complaint) {
  const u = guard('report');
  const sub: Complaint = { ...c, reporterId: u.id, status: 'awaiting_ack', history: [
    { status: 'draft', at: c.createdAt, note: 'Draft created', by: u.name },
    { status: 'submitted', at: now(), note: 'Submitted to CivicAI (demo platform)', by: u.name },
    { status: 'awaiting_ack', at: now(), note: 'Waiting for the municipal authority to acknowledge. Not yet sent to any government system.', by: 'CivicAI' },
  ] };
  commit({ ...state, complaints: [sub, ...state.complaints], notifications: [...notifyAll(sub, 'submitted'), ...state.notifications], audit: [audit(u.name, 'Submitted complaint', sub.id), ...state.audit], demo: { ...state.demo, complaintId: sub.id } });
  return sub.id;
}
export function followExisting(id: string, evidence?: string, note?: string) {
  const u = guard('report');
  update(id, (c) => ({ ...c, followers: Array.from(new Set([...c.followers, u.id])), confirmations: c.confirmations + 1, images: evidence ? [...c.images, evidence] : c.images,
    description: note ? `${c.description}\n\nAdditional report (${new Date().toLocaleDateString()}): ${note}` : c.description }), null, '', 'Followed existing complaint + added evidence');
  set((s) => ({ demo: { ...s.demo, complaintId: id }, notifications: [{ id: uid(), userId: u.id, complaintId: id, at: now(), read: false, text: `You are now following ${id}. Your evidence was added.`, textHi: `अब आप ${id} को फ़ॉलो कर रहे हैं। आपका प्रमाण जोड़ा गया।` }, ...s.notifications] }));
}
export function confirmStillExists(id: string) { guard('report'); update(id, (c) => ({ ...c, confirmations: c.confirmations + 1 }), null, '', 'Confirmed issue still exists'); }
export function toggleFollow(id: string) {
  const u = guard('report');
  update(id, (c) => ({ ...c, followers: c.followers.includes(u.id) ? c.followers.filter((x) => x !== u.id) : [...c.followers, u.id] }), null, '', 'Toggled follow');
}
// Officer actions: simulated authority in demo mode
export function acknowledge(id: string) { guard('officer'); update(id, (c) => c, 'assigned', 'Acknowledged & department assigned', 'Acknowledged', true); }
export function assign(id: string, department: string, workerId: string) {
  const u = guard('officer');
  update(id, (c) => ({ ...c, department, workerId, officerId: u.id }), 'assigned', `Assigned to ${department}`, `Assigned ${department} / ${workerId}`, true);
}
export function scheduleInspection(id: string, when: string) { guard('officer'); update(id, (c) => ({ ...c, inspectionAt: when }), 'inspection', `Inspection scheduled for ${new Date(when).toLocaleString()}`, 'Scheduled inspection', true); }
export function overrideSeverity(id: string, sev: Severity, reason: string) { guard('officer'); update(id, (c) => ({ ...c, severity: sev, overrideReason: reason }), null, '', `Priority override → ${sev}: ${reason}`); }
export function escalate(id: string) { guard('officer'); update(id, (c) => ({ ...c, escalated: !c.escalated }), null, '', 'Toggled escalation'); }
export function officerSetStatus(id: string, st: Status) { guard('officer'); update(id, (c) => c, st, STATUS[st].en, `Status → ${st}`, true); }
export function reviewMerge(a: string, b: string, accept: boolean) {
  const u = guard('officer');
  if (accept) update(a, (c) => ({ ...c, mergedInto: b }), null, '', `Merged into ${b}`);
  set((s) => ({ dupLinks: [...s.dupLinks.filter((d) => !(d.a === a && d.b === b)), { a, b, score: 0, status: accept ? 'merged' : 'rejected' }], audit: [audit(u.name, `${accept ? 'Approved' : 'Rejected'} merge ${a} → ${b}`), ...s.audit] }));
}
// Worker actions
export function workerStart(id: string) { guard('worker'); update(id, (c) => c, 'in_progress', 'Field team started work', 'Started work', true); }
export function workerNotes(id: string, notes: string) { guard('worker'); update(id, (c) => ({ ...c, workerNotes: notes }), null, '', 'Updated inspection notes'); }
export function workerComplete(id: string, afterImage: string, note: string) {
  guard('worker');
  update(id, (c) => ({ ...c, afterImage, resolutionNote: note }), 'evidence', 'Resolution photo and completion note uploaded', 'Uploaded resolution evidence', true);
  update(id, (c) => c, 'citizen_review', 'Please review the evidence and confirm', 'Requested citizen review', true);
}
// Citizen review
export function citizenResolve(id: string) { guard('report'); update(id, (c) => c, 'resolved', 'Citizen confirmed the issue is resolved', 'Citizen confirmed resolution'); }
export function citizenReopen(id: string, reason: string, inspection = false) {
  guard('report'); update(id, (c) => c, 'reopened', `${inspection ? 'Another inspection requested' : 'Issue still exists'}: ${reason}`, 'Reopened');
}
export function recordOfficialRef(id: string, portal: string, ref: string) { guard('report'); update(id, (c) => ({ ...c, officialRef: { portal, ref, enteredAt: now() } }), null, '', 'Citizen recorded official complaint number'); }

export function markRead(userId: string) { set((s) => ({ notifications: s.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) })); }
export function setSettings(p: Partial<Settings>) { set((s) => ({ settings: { ...s.settings, ...p } })); }
export function saveDraft(d: Omit<Draft, 'id' | 'savedAt'>) { set((s) => ({ drafts: [{ ...d, id: uid(), savedAt: now() }, ...s.drafts].slice(0, 10) })); }
export function deleteDrafts(id?: string) { set((s) => ({ drafts: id ? s.drafts.filter((d) => d.id !== id) : [] })); }
export function demoDone(step: number) { if (!state.demo.done.includes(step)) set((s) => ({ demo: { ...s.demo, done: [...s.demo.done, step] } })); }
export function setDemoOpen(open: boolean) { set((s) => ({ demo: { ...s.demo, open } })); }
export function resetDemo() {
  const keep = state.settings; localStorage.removeItem(KEY);
  state = { ...defaults(), settings: { ...keep, seenGuide: true }, demo: { open: true, done: [] } }; commit(state);
}
