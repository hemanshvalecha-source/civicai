import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CATEGORIES, Category, JMC, STATUS, Status } from '../lib/data';
import { analyseText } from '../lib/nlp';
import { currentUser, getState, useStore } from '../lib/store';
import { createRecognizer, speak, speechSupported } from '../lib/media';

interface Msg { me: boolean; text: string; link?: [string, string] }
/** CivicBot: rule-based, bilingual assistant that answers only from real records in the app. It never invents deadlines or statuses. */
function reply(q: string, lang: 'en' | 'hi'): Msg {
  const t = q.toLowerCase(); const hi = lang === 'hi' || /[ऀ-ॿ]/.test(q); const me = currentUser();
  const mine = getState().complaints.filter((c) => me && (c.reporterId === me.id || c.followers.includes(me.id)));
  const cat = analyseText(q).category as Category | null;
  const idm = q.match(/DEMO-CIV-\d+/i);
  if (/status|स्थिति|kab|कब|दर्ज|track|ट्रैक|meri|मेरी|my complaint|शिकायत/.test(t) && (mine.length || idm)) {
    if (!me) return { me: false, text: hi ? 'अपनी शिकायतें देखने के लिए पहले लॉग इन करें।' : 'Please log in to see your complaints.', link: ['/login', 'Log in'] };
    const c = idm ? getState().complaints.find((x) => x.id.toLowerCase() === idm[0].toLowerCase()) : (cat ? mine.find((x) => x.category === cat) : mine[0]);
    if (!c) return { me: false, text: hi ? 'मुझे आपकी ऐसी कोई शिकायत नहीं मिली।' : "I couldn't find a matching complaint in your records." };
    const filed = new Date(c.history.find((h) => h.status === 'submitted')?.at || c.createdAt).toLocaleString(hi ? 'hi-IN' : 'en-IN');
    const s = STATUS[c.status as Status];
    return { me: false, text: hi ? `आपकी ${CATEGORIES[c.category].hi} शिकायत ${c.id} ${filed} को दर्ज हुई थी। वर्तमान स्थिति: ${s.hi}। मैं कोई समय-सीमा नहीं बता सकता, यह विभाग तय करता है।` : `Your ${CATEGORIES[c.category].en.toLowerCase()} complaint ${c.id} was filed on ${filed}. Current status: ${s.en}. I can't promise a deadline; that's set by the department.`, link: [`/track/${c.id}`, 'Open tracking'] };
  }
  if (/report|शिकायत करनी|दर्ज करनी|complain|bata|बताना/.test(t)) return { me: false, text: hi ? 'फोटो के लिए CivicVision या बोलकर शिकायत के लिए JanVaani खोलें। टाइप करने की ज़रूरत नहीं।' : 'Open CivicVision for a photo, or JanVaani to simply speak. No typing needed.', link: ['/report', 'Report now'] };
  if (cat && /department|विभाग|kaun|कौन|who|which/.test(t)) return { me: false, text: hi ? `${CATEGORIES[cat].hi} की शिकायत ${CATEGORIES[cat].deptHi} को जाती है।` : `${CATEGORIES[cat].en} complaints go to ${CATEGORIES[cat].dept}.` };
  if (/categor|श्रेणी|type|प्रकार/.test(t)) return { me: false, text: Object.values(CATEGORIES).map((c) => `${c.icon} ${hi ? c.hi : c.en} → ${hi ? c.deptHi : c.dept}`).join('\n') };
  if (/portal|official|jmc|nagar|नगर|पोर्टल|सरकारी/.test(t)) return { me: false, text: hi ? 'नगर निगम जबलपुर का आधिकारिक शिकायत पोर्टल यहाँ है। CivicAI आपकी शिकायत कॉपी करने लायक बना देता है।' : "Here is the official JMC grievance portal. CivicAI prepares your complaint so you can paste it there.", link: [JMC.register, 'Official portal ↗'] };
  if (/photo|evidence|फोटो|प्रमाण|attach/.test(t)) return { me: false, text: hi ? 'रिपोर्ट पेज पर कैमरा खोलें या फोटो अपलोड करें। चेहरे या नंबर प्लेट धुंधले कर सकते हैं। सुरक्षित जगह से फोटो लें।' : 'On Report, open the camera or upload a photo. You can crop and blur faces or number plates. Please photograph from a safe spot.', link: ['/report?mode=scan', 'Open camera'] };
  if (/map|नक्शा|nearby|आस-पास/.test(t)) return { me: false, text: hi ? 'सिटीपल्स नक्शे पर आस-पास की समस्याएं देखें।' : 'See nearby issues on the CityPulse map.', link: ['/map', 'Open map'] };
  if (/statuses|मतलब|mean|awaiting|acknowledg/.test(t)) return { me: false, text: (hi ? 'स्थितियाँ: ' : 'Statuses: ') + Object.values(STATUS).map((s) => hi ? s.hi : s.en).join(' → ') };
  if (/emergency|आपात|accident|fire|आग/.test(t)) return { me: false, text: hi ? 'CivicAI आपातकालीन सेवा नहीं है। आपात स्थिति में 112 पर कॉल करें।' : 'CivicAI is not an emergency service. In an emergency, call 112.' };
  if (/setting|language|भाषा|large|contrast|सेटिंग/.test(t)) return { me: false, text: hi ? 'सेटिंग्स में भाषा, बड़े अक्षर, हाई कॉन्ट्रास्ट और लो-डेटा मोड हैं।' : 'Settings has language, large text, high contrast and low-data modes.', link: ['/settings', 'Open settings'] };
  return { me: false, text: hi ? 'मैं शिकायत दर्ज करने, स्थिति जानने, विभाग बताने और आधिकारिक पोर्टल तक पहुँचने में मदद कर सकता हूँ। नीचे दिए सवाल आज़माएं।' : 'I can help you report a problem, check a status, find the right department or reach the official portal. Try a suggestion below.' };
}

export default function CivicBot() {
  const lang = useStore((s) => s.settings.lang); const nav = useNavigate();
  const [open, setOpen] = useState(false); const [msgs, setMsgs] = useState<Msg[]>([]); const [q, setQ] = useState(''); const [typing, setTyping] = useState(false); const [voice, setVoice] = useState(true); const [listening, setListening] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, typing]);
  const sugg = lang === 'hi' ? ['मेरी शिकायत कब दर्ज हुई थी?', 'कचरे की शिकायत किस विभाग को जाती है?', 'आधिकारिक पोर्टल', 'शिकायत कैसे करूँ?'] : ['What is the status of my pothole complaint?', 'Which department handles garbage?', 'Official grievance portal', 'How do I attach evidence?'];
  const send = (text: string) => {
    if (!text.trim()) return; setMsgs((m) => [...m, { me: true, text }]); setQ(''); setTyping(true);
    setTimeout(() => { const r = reply(text, lang); setMsgs((m) => [...m, r]); setTyping(false); if (voice) speak(r.text, /[ऀ-ॿ]/.test(r.text) ? 'hi' : 'en'); }, 650);
  };
  const listen = () => {
    const r = createRecognizer(lang === 'hi' ? 'hi-IN' : 'en-IN', (fin) => setQ(fin), () => setListening(false), () => setListening(false));
    if (r) { r.continuous = false; r.onresult = (e: any) => { const t = e.results[0][0].transcript; setListening(false); send(t); }; r.start(); setListening(true); }
  };
  return <>
    <button className={`bot-fab ${open ? 'hide' : ''}`} onClick={() => setOpen(true)} aria-label="Open CivicBot assistant"><span>🤖</span><b>CivicBot</b></button>
    {open && <div className="bot glass pop" role="dialog" aria-label="CivicBot assistant">
      <div className="bot-h"><div><b>CivicBot</b><small>Hindi · English · answers from your records</small></div>
        <div className="row"><button className="icon-btn" onClick={() => setVoice(!voice)} aria-label="Toggle spoken replies" title="Spoken replies">{voice ? '🔊' : '🔈'}</button><button className="icon-btn" onClick={() => setMsgs([])} aria-label="Clear conversation" title="Clear">🗑️</button><button className="icon-btn" onClick={() => { setOpen(false); window.speechSynthesis?.cancel(); }} aria-label="Close">✕</button></div></div>
      <div className="bot-body" aria-live="polite">
        {msgs.length === 0 && <p className="bot-msg">{lang === 'hi' ? 'नमस्ते! मैं CivicBot हूँ। मैं आपकी शिकायत दर्ज करने और उसकी स्थिति बताने में मदद करता हूँ।' : "Hi! I'm CivicBot. I can help you report issues and check your complaints."}</p>}
        {msgs.map((m, i) => <div key={i} className={`bot-msg ${m.me ? 'me' : ''}`}><span style={{ whiteSpace: 'pre-line' }}>{m.text}</span>{m.link && (m.link[0].startsWith('http') ? <a href={m.link[0]} target="_blank" rel="noreferrer">{m.link[1]}</a> : <button className="link" onClick={() => { nav(m.link![0]); setOpen(false); }}>{m.link[1]} →</button>)}</div>)}
        {typing && <div className="bot-msg typing"><i /><i /><i /></div>}<div ref={end} />
      </div>
      <div className="sugg">{sugg.map((s) => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}</div>
      <form className="bot-in" onSubmit={(e) => { e.preventDefault(); send(q); }}>
        {speechSupported() && <button type="button" className={`icon-btn ${listening ? 'live' : ''}`} onClick={listen} aria-label="Speak your question">🎙️</button>}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={lang === 'hi' ? 'अपना सवाल लिखें…' : 'Ask anything…'} aria-label="Message" /><button className="btn sm">Send</button></form>
      <p className="muted tiny">Knowledge-based assistant. It never invents deadlines or official responses.</p>
    </div>}
  </>;
}
