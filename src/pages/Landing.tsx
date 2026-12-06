import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CATEGORIES, Category, JMC, SAMPLES, photo } from '../lib/data';
import { useT } from '../lib/i18n';
import { loginAs, setDemoOpen, useStore } from '../lib/store';
import { CatBadge, Counter, Img, Reveal, SevBadge } from '../components/ui';
import { Footer, Page } from '../components/shell';

function CitySvg() {
  // Animated smart-city illustration: skyline, road, streetlights, moving vehicles, civic markers.
  return (
    <svg className="city-svg" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="bg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#13284a" /><stop offset="1" stopColor="#0B1930" /></linearGradient></defs>
      <g fill="url(#bg)" opacity=".95">
        {[[0, 90, 70], [72, 60, 50], [125, 110, 60], [190, 40, 40], [235, 130, 80], [320, 80, 55], [380, 150, 70], [455, 70, 45], [505, 120, 90], [600, 95, 60], [665, 160, 70], [740, 75, 50], [795, 115, 85], [885, 60, 45], [935, 140, 70], [1010, 85, 60], [1075, 125, 75], [1155, 70, 45]].map(([x, h, w], i) => (
          <g key={i}><rect x={x} y={170 - h} width={w} height={h} rx="2" />{Array.from({ length: Math.floor(h / 18) }).map((_, r) => Array.from({ length: Math.floor(w / 16) }).map((__, c) => <rect key={r + '-' + c} className="win" style={{ animationDelay: `${(i * 7 + r * 3 + c) % 11 * 0.6}s` }} x={x + 6 + c * 16} y={176 - h + r * 18} width="6" height="8" fill="#F8FAFC" opacity=".15" />))}</g>
        ))}
      </g>
      <rect y="170" width="1200" height="50" fill="#0a1426" />
      <line x1="0" x2="1200" y1="195" y2="195" stroke="#F8FAFC" strokeWidth="2" strokeDasharray="22 18" opacity=".35" className="lane" />
      {[60, 260, 460, 660, 860, 1060].map((x, i) => (
        <g key={x}><line x1={x} x2={x} y1="170" y2="128" stroke="#334155" strokeWidth="3" /><path d={`M${x} 128 h14`} stroke="#334155" strokeWidth="3" /><circle cx={x + 14} cy="131" r="4" fill={i === 3 ? '#475569' : '#FDE68A'} className={i === 3 ? 'broken' : 'lamp'} /></g>
      ))}
      <g className="car c1"><rect width="46" height="14" rx="5" y="180" fill="#2563EB" /><rect x="8" y="173" width="26" height="10" rx="4" fill="#3b82f6" /><circle cx="10" cy="195" r="4" fill="#0f172a" /><circle cx="36" cy="195" r="4" fill="#0f172a" /></g>
      <g className="car c2"><rect width="36" height="12" rx="4" y="200" fill="#0D9488" /><circle cx="8" cy="212" r="3.5" fill="#0f172a" /><circle cx="28" cy="212" r="3.5" fill="#0f172a" /></g>
      <g className="car c3"><rect width="60" height="18" rx="4" y="176" fill="#F8FAFC" opacity=".9" /><rect x="4" y="180" width="40" height="6" fill="#0D9488" /><circle cx="12" cy="195" r="4" fill="#0f172a" /><circle cx="48" cy="195" r="4" fill="#0f172a" /></g>
      {[[690, 140, '#EAB308'], [330, 192, '#F59E0B'], [980, 168, '#0D9488']].map(([x, y, c], i) => (
        <g key={i} className="pin" style={{ animationDelay: `${i * 0.7}s` }}><circle cx={x as number} cy={y as number} r="14" fill={c as string} opacity=".25" className="ring" /><circle cx={x as number} cy={y as number} r="5" fill={c as string} /></g>
      ))}
    </svg>
  );
}

function AiDemoCard() {
  const [i, setI] = useState(0); const [phase, setPhase] = useState<'scan' | 'done'>('scan');
  const s = SAMPLES[i % 3];
  useEffect(() => { setPhase('scan'); const a = setTimeout(() => setPhase('done'), 1700); const b = setTimeout(() => setI((x) => x + 1), 5200); return () => { clearTimeout(a); clearTimeout(b); }; }, [i]);
  return (
    <div className="ai-card glass">
      <div className="ai-img"><Img src={photo(s.key, 700)} alt={s.label} example />{phase === 'scan' && <><div className="scanline" /><div className="grid-ov" /></>}</div>
      <div className="ai-out">
        <div className="row between"><b>CivicVision AI</b><span className="badge demo-b">Demo labels</span></div>
        {phase === 'scan' ? <div className="typing"><i /><i /><i /> <span className="muted small">Analysing photo…</span></div> : (
          <div className="fade-in">
            <div className="row gap wrap"><CatBadge c={s.category as Category} /><SevBadge s={s.severity} /></div>
            <p className="small">{s.evidence}</p>
            <p className="small muted">→ {CATEGORIES[s.category as Category].dept} · Jabalpur (pilot)</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Landing() {
  const t = useT(); const nav = useNavigate(); const count = useStore((s) => s.complaints.length); const resolvedN = useStore((s) => s.complaints.filter((c) => c.status === 'resolved').length);
  const voiceN = useStore((s) => s.complaints.filter((c) => c.channel === 'voice').length);
  const startDemo = (to: string) => { loginAs('u-cit'); setDemoOpen(true); nav(to); };
  const faqs = [
    ['Is CivicAI an official government portal?', 'No. CivicAI is an independent prototype. It prepares your complaint and hands it to the official Jabalpur Municipal Corporation portal; it never claims a complaint reached the government unless you enter the official acknowledgement number.'],
    ['Can I report without typing?', 'Yes. Take a photo, then speak in Hindi, English or Hinglish. Follow-up questions are answered with big buttons and the complaint is read back to you.'],
    ['How is priority decided?', 'By explainable rules: visible damage, safety risk, road obstruction, how long it has existed and independent nearby reports. Emotional wording never makes a complaint critical. Officers can override.'],
    ['Is my voice recorded?', 'No. Speech is transcribed live by your browser and the audio is not stored. Photos have location metadata removed and you can blur faces or number plates.'],
    ['Is the data real?', 'Complaints, accounts and statistics in demo mode are fictional and labelled. Example photos come from Unsplash.'],
    ['Is this an emergency service?', 'No. For emergencies call 112.'],
  ];
  return (
    <Page className="landing">
      <section className="hero editorial-hero">
        <div className="hero-bg"><Img src={photo('hero', 1800)} alt="A busy street in an Indian city" /><div className="hero-shade" /></div>
        <div className="container hero-in">
          <div className="hero-copy">
            <span className="eyebrow fade-up">🏙️ AI-powered civic reporting · Jabalpur pilot</span>
            <h1 className="fade-up d1">{t('heroTitle')}</h1>
            <p className="lead fade-up d2">{t('heroSub')}</p>
            <div className="cta fade-up d3">
              <button className="btn xl blue" onClick={() => startDemo('/report?mode=scan')}><span className="ic">⌗</span><span><b>{t('scan')}</b><small>CivicVision AI</small></span></button>
              <button className="btn xl teal" onClick={() => startDemo('/report?mode=speak')}><span className="ic">🎙️</span><span><b>{t('speak')}</b><small>JanVaani AI · हिन्दी / English</small></span></button>
            </div>
            <button className="link-btn fade-up d4" onClick={() => startDemo('/report?demo=1')}>▶ {t('tryDemo')}: 13 guided steps, no sign-up</button>
            <div className="fade-up d4"><Link className="btn ghost light sm" to="/">🔐 Log in / demo accounts</Link> <Link className="btn ghost light sm" to="/features">✨ See all features</Link></div>
          </div>
        </div>
        <CitySvg />
      </section>

      <section className="mission">
        <div className="container narrow">
          <Reveal><span className="kicker">Our mission</span></Reveal>
          <Reveal delay={100}><p className="mission-txt">Every pothole, overflowing bin and dark street already has a citizen who noticed it. <em>CivicAI gives that citizen a voice</em> in their own language, and gives the city an organised, verifiable way to act on it.</p></Reveal>
        </div>
      </section>

      <section className="ed-row">
        <div className="ed-img"><Img src={photo('garbage', 1600)} alt="Garbage dumped on a city street" example /></div>
        <div className="ed-copy"><Reveal><span className="kicker">01 · CivicVision AI</span><h2 className="serif">Point. Shoot. Reported.</h2><p>Photograph the problem from a safe spot. CivicAI recognises the issue, removes hidden location data, lets you blur faces and number plates, and drafts the complaint for you to confirm.</p><button className="link-arrow" onClick={() => startDemo('/report?mode=scan')}>Scan a problem →</button></Reveal></div>
      </section>
      <section className="ed-row rev dark">
        <div className="ed-img"><Img src={photo('market', 1600)} alt="A busy Indian market street" example /></div>
        <div className="ed-copy"><Reveal><span className="kicker">02 · JanVaani AI</span><h2 className="serif">No typing. Just speak.</h2><p>“हमारे मोहल्ले में तीन दिनों से कचरा पड़ा है।” Speak in Hindi, English or Hinglish. JanVaani asks where and since when, then reads the complaint back to you.</p><button className="link-arrow" onClick={() => startDemo('/report?mode=speak')}>Speak a complaint →</button></Reveal></div>
      </section>
      <section className="ed-row">
        <div className="ed-img"><Img src={photo('sweeper', 1600)} alt="A sanitation worker sweeping a street" example /></div>
        <div className="ed-copy"><Reveal><span className="kicker">03 · Routed & verified</span><h2 className="serif">From complaint to proof of repair.</h2><p>The right department is suggested automatically, the official Jabalpur portal is one tap away, and the citizen confirms the fix with a before-and-after photo.</p><button className="link-arrow" onClick={() => startDemo('/report?demo=1')}>Watch the 13-step demo →</button></Reveal></div>
      </section>

      <section className="container section see-it">
        <div className="grid2 center-v">
          <Reveal><div><span className="kicker">See it work</span><h2 className="serif">AI that shows its working.</h2><p className="muted">Every suggestion comes with its evidence and reasons. If the AI isn't sure, it says so and asks you. It never invents a confidence score.</p></div></Reveal>
          <Reveal delay={120}><AiDemoCard /></Reveal>
        </div>
      </section>

      <section className="container section" id="how">
        <Reveal><h2 className="sec-t">{t('howItWorks')}</h2><p className="sec-s">One simple loop: report → organise → route → fix → verify.</p></Reveal>
        <div className="steps4">
          {[['📸🎙️', 'Snap or speak', 'Photo, Hindi/English voice or text. No forms.'], ['🧠', 'AI organises', 'Category, evidence, priority with reasons, department, duplicates.'], ['🏛️', 'Routed', 'Copy-ready handoff to the official JMC portal, or email draft.'], ['✅', 'Fixed & verified', 'Track every step and confirm with before/after photos.']].map(([i, h, p], k) => (
            <Reveal key={h} delay={k * 120}><div className="step-card"><span className="step-n">{k + 1}</span><div className="big-ic">{i}</div><h4>{h}</h4><p>{p}</p></div></Reveal>
          ))}
        </div>
      </section>

      <section className="section alt">
        <div className="container">
          <Reveal><h2 className="sec-t">Built for every civic problem</h2><p className="sec-s">Each category is routed to the right department automatically.</p></Reveal>
          <div className="cat-grid">
            {(Object.keys(CATEGORIES) as Category[]).filter((c) => c !== 'other').map((c, k) => (
              <Reveal key={c} delay={k * 70}><button className="cat-card" onClick={() => startDemo('/report')}><Img src={photo(CATEGORIES[c].photo, 600)} alt={CATEGORIES[c].en} /><div className="cat-ov"><b>{CATEGORIES[c].icon} {t.lang === 'hi' ? CATEGORIES[c].hi : CATEGORIES[c].en}</b><small>→ {CATEGORIES[c].dept}</small></div></button></Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container section">
        <Reveal><h2 className="sec-t">{t('features')}</h2></Reveal>
        <div className="features">
          {[['CivicVision AI', 'Camera-first reporting with crop, rotate and privacy blur. Real AI vision when configured; never fabricated confidence.', 'garbage'], ['JanVaani AI', 'Voice-first reporting in Hindi, English and Hinglish with follow-up questions and spoken read-back.', 'city'], ['SmartMerge', 'Finds duplicates by category, distance, wording, time and image fingerprint. You decide.', 'market'], ['FixProof', 'Before-and-after slider. Citizens confirm the fix or reopen it.', 'sweeper'], ['CityPulse', 'Live map with clusters, heatmap, severity and status filters.', 'aerial'], ['CivicBot', 'Bilingual assistant that answers from your real complaint records.', 'repair']].map(([h, p, img], k) => (
            <Reveal key={h} delay={(k % 3) * 100}><article className="feat"><Img src={photo(img as any, 700)} alt={h} /><div><h4>{h}</h4><p>{p}</p></div></article></Reveal>
          ))}
        </div>
      </section>

      <section className="section dark-band">
        <div className="container grid2 center-v">
          <Reveal><div><span className="eyebrow">CivicConnect</span><h2>Direct municipal routing</h2><p>Starts with {JMC.name}. Three integration modes, always with your explicit confirmation:</p>
            <ol className="modes"><li><b>Official portal handoff</b>: a copy-ready structured complaint plus links to the official portal.</li><li><b>Email draft</b>: pre-filled, sent only from your own email app to a recipient you verify.</li><li><b>API layer</b>: ready for authorised municipal systems; disabled until an authorised integration exists.</li></ol>
            <p className="muted small">CivicAI never bypasses OTP, CAPTCHA or login, and never shows "submitted to government" without a genuine acknowledgement number.</p>
            <div className="row gap wrap"><a className="btn" href={JMC.register} target="_blank" rel="noreferrer">JMC complaint portal ↗</a><a className="btn ghost light" href={JMC.track} target="_blank" rel="noreferrer">Track on JMC ↗</a></div></div></Reveal>
          <Reveal delay={150}><div className="route-viz">{(['pothole', 'garbage', 'streetlight', 'water_leak', 'drainage'] as Category[]).map((c, k) => <div key={c} className="route" style={{ animationDelay: `${k * 0.4}s` }}><CatBadge c={c} /><span className="arrow" /><b>{CATEGORIES[c].dept}</b></div>)}</div></Reveal>
        </div>
      </section>

      <section className="container section">
        <Reveal><h2 className="sec-t">Community impact</h2><p className="sec-s"><span className="badge demo-b">Demonstration statistics</span> computed live from the fictional demo records on this device.</p></Reveal>
        <div className="kpis">
          <div className="kpi"><b><Counter value={count} /></b><span>complaints in demo</span></div>
          <div className="kpi"><b><Counter value={resolvedN} /></b><span>resolved & citizen-verified</span></div>
          <div className="kpi"><b><Counter value={voiceN} /></b><span>reported by voice</span></div>
          <div className="kpi"><b><Counter value={12} /></b><span>Jabalpur areas covered</span></div>
        </div>
        <div className="impact-photos"><Img src={photo('sweeper', 900)} alt="Sanitation worker sweeping a street" example /><Img src={photo('clean', 900)} alt="A clean street" example /><Img src={photo('repair', 900)} alt="Road repair work" example /></div>
      </section>

      <section className="section alt"><div className="container narrow">
        <Reveal><h2 className="sec-t">FAQ</h2></Reveal>
        {faqs.map(([q, a]) => <details key={q} className="faq"><summary>{q}</summary><p>{a}</p></details>)}
      </div></section>

      <section className="container section grid2" id="contact">
        <Reveal><div className="card"><h3>Contact & support</h3><p>Questions about using CivicAI? Ask <b>CivicBot</b> (bottom-right) in Hindi or English. For official municipal grievances use the JMC portal directly.</p>
          <div className="row gap wrap"><a className="btn ghost" href={JMC.register} target="_blank" rel="noreferrer">JMC complaint portal ↗</a><Link className="btn ghost" to="/how">Full guide</Link></div></div></Reveal>
        <Reveal delay={120}><div className="card"><h3>Privacy first</h3><p>No public profiles or leaderboards. Maps show only general locations. Photo metadata is removed. Voice is never recorded. Demo data stays on your device.</p><Link className="btn ghost" to="/privacy">Read privacy policy</Link></div></Reveal>
      </section>
      <Footer />
    </Page>
  );
}
