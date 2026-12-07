// Public landing page.
// Layout adapted from "Landing Page" by Start Bootstrap (MIT licence):
// https://startbootstrap.com/theme/landing-page — navbar, masthead with inline form,
// icons grid, alternating image showcases, three-column people section, call to action, footer.
// Look and section order inspired by the "Hales" template by Squarespace (chosen by the team):
// cream header with centred serif title, full-bleed hero with one italic word, colour statement band,
// three-up grid, gallery. No Squarespace code or assets are used; this is a hand-built re-creation of the style.
import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CATEGORIES, JMC, photo } from '../lib/data';
import { getState, loginAs, setDemoOpen, useStore } from '../lib/store';
import { useT } from '../lib/i18n';
import { Img, Reveal } from '../components/ui';
import { Page } from '../components/shell';


export function SiteFooter() {
  return (
    <footer className="sb-footer">
      <div className="sb-container sb-footer-in">
        <div>
          <ul className="sb-inline">
            <li><Link to="/how">How it works</Link></li><li>⋅</li>
            <li><Link to="/privacy">Privacy policy</Link></li><li>⋅</li>
            <li><a href={JMC.register} target="_blank" rel="noreferrer">JMC complaint portal</a></li><li>⋅</li>
            <li><a href={JMC.track} target="_blank" rel="noreferrer">Track on JMC</a></li>
          </ul>
          <p className="sb-small">© 2026 CivicAI · a student project made in Jabalpur. Not an official government site, not an emergency service (dial 112).</p>
          <p className="sb-small">Layout: <a href="https://startbootstrap.com/theme/landing-page" target="_blank" rel="noreferrer">Landing Page by Start Bootstrap</a> (MIT) · Design inspired by <a href="https://www.squarespace.com/templates" target="_blank" rel="noreferrer">Hales by Squarespace</a> · Photos: <a href="https://unsplash.com/license" target="_blank" rel="noreferrer">Unsplash</a> · Map data © OpenStreetMap</p>
        </div>
        <p className="hand">made with chai &amp; care in Jabalpur ♥</p>
      </div>
    </footer>
  );
}

export default function Landing() {
  const t = useT(); const nav = useNavigate(); const hi = t.lang === 'hi';
  const [q, setQ] = useState('');
  const total = useStore((s) => s.complaints.length); const fixed = useStore((s) => s.complaints.filter((c) => c.status === 'resolved').length);
  const go = (to: string) => { if (!getState().userId) { nav(`/?next=${encodeURIComponent(to)}`); return; } nav(to); };
  const demo = () => { loginAs('u-cit'); setDemoOpen(true); nav('/report?demo=1'); };
  const submit = (e: FormEvent) => { e.preventDefault(); go(`/report?mode=speak${q.trim() ? `&text=${encodeURIComponent(q.trim())}` : ''}`); };
  return (
    <Page className="sb-landing">
      {/* Hero: full-bleed photo, big serif headline with one italic word, cream button (Squarespace style) */}
      <header className="sq-hero" style={{ backgroundImage: `url(${photo('hero', 2000)})` }}>
        <div className="sq-hero-in">
          <h1>{hi ? <>हर गली के लिए <em>बेहतर</em> जबलपुर।</> : <>A better Jabalpur for <em>every</em> lane.</>}</h1>
          <p>{hi ? 'गड्ढा, कचरा, बंद स्ट्रीटलाइट या लीक? फोटो लें या बोलकर बताएं, हिंदी या अंग्रेज़ी में।' : 'Pothole, garbage, a dead streetlight or a leak? Take a photo or just say it, in Hindi or English.'}</p>
          <div className="sq-hero-cta">
            <button className="sq-btn" onClick={() => go('/report')}>{hi ? 'शिकायत करें' : 'Report a Problem'}</button>
            <button className="sq-btn sq-btn-ghost" onClick={demo}>{hi ? 'जज डेमो' : 'Judge Demo'}</button>
          </div>
          <form className="sq-quick" onSubmit={submit}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={hi ? 'या यहाँ लिखें: "गोरखपुर में नाली जाम है"' : 'or type it: "Wright Town ke main road pe gaddha hai"'} aria-label="Describe the problem" />
            <button aria-label="Continue">→</button>
          </form>
        </div>
      </header>

      {/* Brand statement band (Hales: coloured statement under the hero) */}
      <section className="sq-statement">
        <Reveal><p>{hi ? 'हम जबलपुर के लोगों के लिए बने हैं। आप देखें, बोलें, और हम आपकी शिकायत को साफ़ लिखकर सही विभाग तक पहुँचाने में मदद करें, जब तक वह ठीक न हो जाए।' : 'Made for the people of Jabalpur. You notice it and say it, and we help write it up clearly and get it to the right department, then stay with it until it’s fixed.'}</p></Reveal>
      </section>

      {/* Most reported (Hales: three-up product grid) */}
      <section className="sq-grid-sec">
        <div className="sb-container">
          <div className="sq-sec-head"><h2>{hi ? 'सबसे आम समस्याएँ' : 'Most reported'}</h2><button className="sq-link" onClick={() => go('/report')}>{hi ? 'कुछ भी बताएं' : 'Report anything'} →</button></div>
          <div className="sq-cards">
            {(['pothole', 'garbage', 'streetlight'] as const).map((k) => (
              <button key={k} className="sq-card" onClick={() => go('/report?mode=scan')}>
                <Img src={photo(CATEGORIES[k].photo, 900)} alt="" example />
                <span className="sq-card-t">{hi ? CATEGORIES[k].hi : CATEGORIES[k].en}</span>
                <span className="sq-card-s">{hi ? CATEGORIES[k].deptHi : CATEGORIES[k].dept}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Image showcases */}
      <section className="sb-showcase">
        {[
          { img: 'garbage', h: hi ? 'तीन दिन से पड़ा कचरा भी एक शिकायत है' : 'Three days of garbage is worth one complaint', p: hi ? 'फोटो से CivicAI समस्या पहचानने की कोशिश करता है, और जब पक्का न हो तो आपसे पूछता है। अंदाज़ा नहीं लगाता।' : 'From the photo, CivicAI tries to work out what the problem is: garbage, a pothole, a dead streetlight, a leak. When it isn’t sure, it asks you instead of guessing.', to: '/report?mode=scan', cta: hi ? 'फोटो से शिकायत' : 'Report with a photo' },
          { img: 'market', h: hi ? 'जैसे पड़ोसी से बात करते हैं, वैसे ही' : 'Talk to it like you’d tell a neighbour', p: hi ? '"हमारे मोहल्ले में तीन दिनों से कचरा पड़ा है" — JanVaani पूछेगा कहाँ, और फिर पूरी शिकायत पढ़कर सुनाएगा।' : '“Hamare mohalle mein teen din se kachra pada hai.” JanVaani asks where exactly, checks if the road is blocked, then reads the whole complaint back to you before anything is sent.', to: '/report?mode=speak', cta: hi ? 'बोलकर शिकायत' : 'Speak a complaint' },
          { img: 'sweeper', h: hi ? 'काम हुआ या नहीं, आप तय करें' : 'You decide when it’s really fixed', p: hi ? 'फील्ड टीम पहले-बाद की फोटो डालती है। आप देखकर "हल हुआ" या "अभी भी है" चुनते हैं।' : 'The field team uploads an after-photo. You slide between before and after, and either mark it resolved or reopen it with a reason. The fix counts only when you agree.', to: '/track', cta: hi ? 'मेरी शिकायतें' : 'Track my complaints' },
        ].map((r, i) => (
          <div key={r.img} className={`sb-row ${i % 2 === 0 ? 'img-right' : ''}`}>
            <div className="sb-show-img"><Img src={photo(r.img as any, 1400)} alt="" example /></div>
            <div className="sb-show-text"><Reveal><h2>{r.h}</h2><p className="sb-lead-sm">{r.p}</p><button className="sb-btn sb-btn-outline" onClick={() => go(r.to)}>{r.cta} →</button></Reveal></div>
          </div>
        ))}
      </section>

      {/* People (the template's testimonials slot, used for roles: no invented quotes) */}
      <section className="sb-people">
        <div className="sb-container">
          <h2 className="sb-center">{hi ? 'तीन लोग, एक ही शिकायत' : 'Three people, one complaint'}</h2>
          <p className="sb-center sb-sub">{hi ? 'हर भूमिका का अपना सरल पेज है।' : 'Each of them gets their own simple screen.'}</p>
          <div className="sb-grid3">
            {[['city', hi ? 'नागरिक' : 'The citizen', hi ? 'समस्या देखी, फोटो ली या बोला, और ट्रैक किया।' : 'Spots the problem, reports it in a minute, follows it and confirms the fix.'],
              ['repair', hi ? 'नगर निगम अधिकारी' : 'The ward officer', hi ? 'सभी शिकायतें एक जगह, सही विभाग और कर्मचारी को सौंपना।' : 'Sees every complaint in one queue, with duplicates grouped, and assigns the right team.'],
              ['sweeper2', hi ? 'फील्ड कर्मचारी' : 'The field worker', hi ? 'बड़े बटन, आज के काम, और काम के बाद की फोटो।' : 'Big buttons, today’s tasks, and one tap to upload the after-photo from the site.']].map(([img, h, p]) => (
              <div key={img} className="sb-person"><Img src={photo(img as any, 400)} alt="" /><h5>{h}</h5><p>{p}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* Municipal + honest numbers */}
      <section className="sb-plain">
        <div className="sb-container sb-two">
          <div><h2>{hi ? 'नगर निगम जबलपुर से जुड़ाव' : 'Works with Jabalpur’s own helpline'}</h2>
            <p>{hi ? 'CivicAI सरकारी पोर्टल नहीं है। हम आपकी शिकायत को साफ-सुथरा बनाकर मेयर हेल्पलाइन पोर्टल पर डालने में मदद करते हैं। जब तक आप वहाँ का शिकायत नंबर न डालें, हम "सरकार तक पहुँची" नहीं लिखते।' : 'CivicAI is not a government portal. We prepare a clean, copy-ready complaint and open the Jabalpur Municipal Corporation’s Mayor Helpline for you. We never say a complaint “reached the government” until you enter the number they give you.'}</p>
            <p><a className="sb-btn" href={JMC.register} target="_blank" rel="noreferrer">{hi ? 'JMC पोर्टल खोलें' : 'Open the JMC portal'} ↗</a> <a className="sb-btn sb-btn-outline" href={JMC.track} target="_blank" rel="noreferrer">{hi ? 'JMC पर ट्रैक करें' : 'Track on JMC'} ↗</a></p></div>
          <div className="sb-note"><p className="hand">{hi ? 'इस डेमो में अभी:' : 'in this demo right now:'}</p>
            <p className="sb-num"><b>{total}</b> {hi ? 'शिकायतें' : 'complaints'} · <b>{fixed}</b> {hi ? 'ठीक हुईं' : 'fixed & confirmed'}</p>
            <p className="sb-small">{hi ? 'ये काल्पनिक डेमो रिकॉर्ड हैं, असली आँकड़े नहीं।' : 'These are made-up demo records on your device, not real city statistics.'}</p></div>
        </div>
      </section>

      {/* Gallery (Hales: image gallery near the end) */}
      <section className="sq-gallery" aria-label="Example photos">
        {(['cleanAlley', 'repair', 'nightroad', 'sweeper2', 'clean'] as const).map((k) => <Img key={k} src={photo(k, 700)} alt="" example />)}
      </section>

      {/* FAQ */}
      <section className="sb-plain sb-light">
        <div className="sb-container sb-narrow">
          <h2>{hi ? 'अक्सर पूछे जाने वाले सवाल' : 'Questions people ask'}</h2>
          {[['Is my voice recorded?', 'No. Your browser turns speech into text and CivicAI never stores audio. Photos have their hidden location data removed.'],
            ['How is “priority” decided?', 'By plain rules you can read: is it a safety risk, is it blocking the road, how long has it been there, have neighbours reported it too. Shouting in capitals doesn’t make it urgent. An officer can change it.'],
            ['What if someone already reported it?', 'We show you the nearby report. You can follow it and add your photo, so the city sees one strong complaint instead of ten scattered ones.'],
            ['Is this an emergency service?', 'No. For fires, accidents or live wires, call 112 first.']].map(([qq, a]) => <details key={qq} className="sb-faq"><summary>{qq}</summary><p>{a}</p></details>)}
        </div>
      </section>

      {/* Call to action */}
      <section className="sb-cta" style={{ backgroundImage: `url(${photo('clean', 1800)})` }}>
        <div className="sb-container sb-center">
          <h2>{hi ? 'अपने वार्ड से शुरुआत करें।' : 'Start with your own ward.'}</h2>
          <p>{hi ? 'एक शिकायत। एक फोटो। एक बदलाव।' : 'One report. One photo. One fixed street.'}</p>
          <button className="sb-btn sb-btn-lg" onClick={() => go('/report')}>{hi ? 'समस्या बताएं' : 'Report a problem'}</button>
        </div>
      </section>
      <SiteFooter />
    </Page>
  );
}
