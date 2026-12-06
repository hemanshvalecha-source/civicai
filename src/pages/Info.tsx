import { Link, useNavigate } from 'react-router-dom';
import { loginAs } from '../lib/store';
import { Footer, Page } from '../components/shell';
import { ReadAloud } from '../components/ui';

export function How() {
  const steps = [
    ['1. Report', 'Tap “Scan a Problem” to take or upload a photo, or “Speak a Complaint” and talk in Hindi or English. You can do both.', '1. रिपोर्ट: फोटो लें या हिंदी/अंग्रेज़ी में बोलें।'],
    ['2. Check', 'CivicAI suggests the category, department and priority with reasons. Answer the follow-up questions with one tap and listen to the read-back.', '2. जाँचें: श्रेणी, विभाग और प्राथमिकता देखें, सवालों के जवाब दें।'],
    ['3. Duplicates', 'If the same problem is already reported nearby, you can follow it and add your evidence instead of creating a new one.', '3. डुप्लिकेट: पहले से दर्ज हो तो उसे फ़ॉलो करें।'],
    ['4. Send to the municipality', 'On the tracking page, copy the structured complaint into the official JMC portal (or an email draft). Enter the official number you receive.', '4. नगर निगम को भेजें: आधिकारिक पोर्टल पर कॉपी करें।'],
    ['5. Track & verify', 'Each status change notifies you. When the field team uploads an after-photo, compare and confirm or reopen.', '5. ट्रैक व पुष्टि करें: पहले/बाद की फोटो देखें।'],
  ];
  return <Page><div className="container narrow section"><h1>How CivicAI works</h1>
    {steps.map(([h, p, hi]) => <div className="card row gap" key={h}><div style={{ flex: 1 }}><h3>{h}</h3><p>{p}</p><p className="muted">{hi}</p></div><ReadAloud text={`${h}. ${p}`} textHi={hi} /></div>)}
    <div className="card"><h3>Roles</h3><ul><li><b>Citizen</b>: report, follow, confirm or reopen.</li><li><b>Municipal officer</b>: review queue, assign departments & workers, schedule inspections, override priority, review merges.</li><li><b>Field worker</b>: assigned tasks, notes, before/after photos.</li><li><b>Administrator</b>: assigns privileged roles (never self-registered).</li></ul></div>
    <Link className="btn" to="/report">Start reporting</Link></div><Footer /></Page>;
}

export function Privacy() {
  return <Page><div className="container narrow section prose"><h1>Privacy policy (prototype)</h1>
    <p className="muted">Last updated: 6 December 2026. CivicAI is a hackathon prototype, not a government service.</p>
    <h3>What we collect</h3><ul><li>Complaint details you confirm: category, description, general location, photos and preferred language.</li><li>Account details you choose to provide (name, email, optional phone, city).</li></ul>
    <h3>What we do not do</h3><ul><li>We never record or store microphone audio. Speech is transcribed live by your browser's speech service (which may use your browser vendor's servers).</li><li>We strip EXIF/GPS metadata from photos and let you blur faces and vehicle number plates before submitting.</li><li>Public maps show only category, general area and status, never names, phone numbers or home addresses.</li><li>No public profiles, citizen leaderboards or citizen-to-citizen messaging.</li><li>Nothing is sent to a municipal authority without your explicit confirmation of exactly what will be shared.</li></ul>
    <h3>Demo mode</h3><p>In demo mode all data, including accounts and drafts, stays in your browser's local storage. Use <b>Settings → Delete my data</b> or <b>Reset demo</b> to remove it.</p>
    <h3>AI processing</h3><p>When the deployment has an AI key configured, photos and text you submit for analysis are sent from CivicAI's server to the AI provider solely to produce the analysis. API keys are kept on the server only.</p>
    <h3>Emergencies</h3><p>CivicAI is not an emergency service. In an emergency dial 112.</p></div><Footer /></Page>;
}

const FEATURES: [string, string, string, string, string][] = [
  ['🔐', 'Log in / Sign up', 'One-click demo accounts for citizen, officer, field worker and admin, or create your own account.', '', '/login'],
  ['🎬', 'Guided judge demo', 'All 13 steps from photo to verified fix, with a Go button for each.', 'u-cit', '/report?demo=1'],
  ['📸', 'CivicVision AI', 'Camera or upload, crop, rotate, blur faces/plates, AI analysis.', 'u-cit', '/report?mode=scan'],
  ['🎙️', 'JanVaani AI', 'Report by voice in Hindi, English or Hinglish, with follow-up questions and read-back.', 'u-cit', '/report?mode=speak'],
  ['🏠', 'Citizen dashboard', 'Active and resolved complaints, notifications, nearby issues, municipal contacts.', 'u-cit', '/app'],
  ['📍', 'Track complaints', 'Search by ID, category, date or status; animated timeline; CivicConnect portal handoff; FixProof slider.', 'u-cit', '/track'],
  ['🗺️', 'CityPulse map', 'Clustered markers, heatmap, filters, area statistics, map/list view.', '', '/map'],
  ['🏛️', 'Municipal officer dashboard', 'Queue in list, Kanban and map views; assign, schedule, override priority, merge review.', 'u-off', '/officer'],
  ['👷', 'Field worker portal', 'Big-button task list, notes, before/after photos, completion request.', 'u-wrk', '/worker'],
  ['📊', 'Analytics', 'Animated KPIs and charts computed from the records.', 'u-off', '/analytics'],
  ['🛰️', 'Live city view', 'Real map with animated complaint pins, Google satellite view and Street View links.', '', '/live'],
  ['🛡️', 'Admin', 'Assign privileged roles and view the audit log.', 'u-adm', '/admin'],
  ['🤖', 'CivicBot', 'Floating assistant at the bottom-right of every page (Hindi/English, voice).', '', ''],
  ['♿', 'Accessibility & settings', 'Hindi/English, dark mode, high contrast, large text, simple language, low-data, reduced motion, offline drafts.', '', '/settings'],
];
export function AllFeatures() {
  const nav = useNavigate();
  return <Page><div className="container section"><h1>All features</h1><p className="muted">Click any card. The right demo account is signed in for you automatically.</p>
    <div className="cards">{FEATURES.map(([ic, h, p, role, to]) => (
      <button key={h} className="card feat-link" onClick={() => { if (role) loginAs(role); if (to) nav(to); else document.querySelector<HTMLButtonElement>('.bot-fab')?.click(); }}>
        <span className="big-ic">{ic}</span><h3>{h}</h3><p className="muted small">{p}</p><b className="link">Open →</b></button>))}</div></div><Footer /></Page>;
}
