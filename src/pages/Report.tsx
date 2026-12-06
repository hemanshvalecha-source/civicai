import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AREAS, CATEGORIES, Category, Complaint, SAMPLES, SEVERITY, Severity, photo } from '../lib/data';
import { analyseInputs, VisionResult } from '../lib/ai';
import { analyseText, assessSeverity, DupMatch, findDuplicates } from '../lib/nlp';
import { fileToDataUrl, imageHash, processImage, speak, urlToDataUrl } from '../lib/media';
import { demoDone, followExisting, getState, nextId, saveDraft, submitComplaint, useStore } from '../lib/store';
import { useT } from '../lib/i18n';
import { Camera, ImageEditor, JanVaani } from '../components/capture';
import { CatBadge, Img, SevBadge, Skeleton } from '../components/ui';
import { Page, useMe } from '../components/shell';

type Phase = 'input' | 'analysing' | 'review' | 'dups' | 'done';
const DUR = [[1, '1 day', '1 दिन'], [3, '2–3 days', '2–3 दिन'], [7, 'About a week', 'लगभग एक हफ्ता'], [30, 'More than a month', 'एक महीने से ज़्यादा']] as const;

export default function Report() {
  const t = useT(); const me = useMe(); const nav = useNavigate(); const [qs] = useSearchParams();
  const lowData = useStore((s) => s.settings.lowData);
  const [phase, setPhase] = useState<Phase>('input');
  const [image, setImage] = useState<string | null>(null); const [sampleKey, setSampleKey] = useState<string | null>(null);
  const [camera, setCamera] = useState(false); const [text, setText] = useState(qs.get('text') || ''); const [speechLang, setSpeechLang] = useState(t.lang === 'hi' ? 'hi-IN' : 'hi-IN');
  const [vision, setVision] = useState<VisionResult | null>(null);
  // structured complaint fields
  const [category, setCategory] = useState<Category | ''>(''); const [title, setTitle] = useState(''); const [desc, setDesc] = useState('');
  const [area, setArea] = useState(''); const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [duration, setDuration] = useState<number | null>(null); const [blocks, setBlocks] = useState<boolean | null>(null); const [skipPhoto, setSkipPhoto] = useState(false);
  const [conflictResolved, setConflictResolved] = useState(false); const [dups, setDups] = useState<DupMatch[]>([]); const [doneId, setDoneId] = useState('');
  const [modelPct, setModelPct] = useState<number | null>(null); const [catConfirmed, setCatConfirmed] = useState(false);
  const [voiceUsed, setVoiceUsed] = useState(false); const [geoMsg, setGeoMsg] = useState('');
  const mode = qs.get('mode'); const demo = qs.get('demo');

  const txt = useMemo(() => analyseText(text), [text]);
  const textCat = txt.category; const imgCat = vision?.category ?? null;
  const needsCatConfirm = Boolean(image) && !imgCat && !catConfirmed && phase === 'review';
  const conflict = !conflictResolved && imgCat && textCat && imgCat !== textCat && !(['garbage', 'illegal_waste'].includes(imgCat) && ['garbage', 'illegal_waste'].includes(textCat));
  const effectiveDuration = duration ?? txt.durationDays ?? vision?.durationDays ?? null;
  const effectiveBlocks = blocks ?? txt.blocksRoad ?? vision?.blocksRoad ?? null;
  const loc = coords || (area ? AREAS.find((a) => a.name === area)! : null);
  const nearby = useMemo(() => (category && loc ? findDuplicates({ category, lat: loc.lat, lng: loc.lng, description: text + ' ' + desc }, getState().complaints).length : 0), [category, loc, text, desc]);
  const sev = category ? assessSeverity({ category, durationDays: effectiveDuration, blocksRoad: effectiveBlocks, hazard: txt.hazard, facility: txt.facility, emotional: txt.emotional, nearbyReports: nearby, visualSeverity: vision?.severity }) : null;


  const pickSample = async (k: string) => {
    setSampleKey(k); setImage(photo(k as any, 1000)); setVision(null);
    try { setImage(await urlToDataUrl(photo(k as any, lowData ? 640 : 1000))); } catch { /* keep URL */ }
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(f.type)) return alert('Please choose a JPG, PNG or WEBP image.');
    if (f.size > 15 * 1024 * 1024) return alert('Image is larger than 15 MB.');
    const raw = await fileToDataUrl(f); setImage(await processImage(raw, lowData ? 800 : 1280, lowData ? 0.6 : 0.78)); setSampleKey(null); setVision(null);
  };

  const analyse = async () => {
    setPhase('analysing'); setConflictResolved(false); setCatConfirmed(false); setModelPct(null); const started = Date.now();
    const v = await analyseInputs(image, sampleKey, text, { lowData, onProgress: setModelPct });
    await new Promise((r) => setTimeout(r, Math.max(0, 1800 - (Date.now() - started))));
    setVision(v);
    const cat = (v?.category as Category) || (image ? '' : txt.category) || '';
    setCategory(cat);
    const a = txt.area || (v?.locationText && AREAS.find((x) => v.locationText!.toLowerCase().includes(x.name.toLowerCase()))?.name) || area;
    setArea(a || '');
    setTitle(v?.title || (cat ? `${CATEGORIES[cat].en}${a ? ' in ' + a : ''}` : ''));
    setDesc([text.trim() && `Citizen report (${txt.language === 'hi' ? 'Hindi' : txt.language === 'hinglish' ? 'Hinglish' : 'English'}): "${text.trim()}"`, v?.evidence && `Photo evidence: ${v.evidence}`].filter(Boolean).join('\n'));
    setPhase('review');
    if (sampleKey === 'garbage') { demoDone(1); demoDone(2); }
    if (text && txt.language === 'hi') demoDone(3);
    if (voiceUsed || mode === 'speak') speak(t.lang === 'hi' || txt.language === 'hi' ? `मैंने ${cat ? CATEGORIES[cat].hi : 'समस्या'} की शिकायत तैयार की है। कृपया कुछ सवालों के जवाब दें।` : `I've prepared a ${cat ? CATEGORIES[cat].en : 'civic'} complaint. Please answer a few questions.`, txt.language === 'hi' ? 'hi' : t.lang);
  };

  const questions: { k: string; q: string }[] = [];
  if (!area && !coords) questions.push({ k: 'where', q: t('whereQ') });
  if (effectiveDuration == null) questions.push({ k: 'dur', q: t('howLongQ') });
  if (effectiveBlocks == null) questions.push({ k: 'block', q: t('blockQ') });
  if (!image && !skipPhoto) questions.push({ k: 'photo', q: t('photoQ') });
  const firstQ = questions[0]?.k;
  useEffect(() => { if (phase === 'review' && questions[0] && (voiceUsed || mode === 'speak')) speak(questions[0].q, t.lang); }, [firstQ, phase]);

  const geo = () => {
    setGeoMsg('Requesting location…');
    navigator.geolocation?.getCurrentPosition((p) => {
      setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
      const near = AREAS.map((a) => ({ a, d: Math.hypot(a.lat - p.coords.latitude, a.lng - p.coords.longitude) })).sort((x, y) => x.d - y.d)[0];
      setArea(near.d < 0.1 ? near.a.name : 'Outside pilot area'); setGeoMsg(near.d < 0.1 ? `Nearest area: ${near.a.name}` : 'You appear to be outside the Jabalpur pilot area. Location kept as coordinates.');
    }, () => setGeoMsg('Location permission denied. Choose an area instead.'));
  };

  const readBack = () => {
    if (!category || !sev) return;
    const hi = t.lang === 'hi' || txt.language === 'hi';
    speak(hi ? `आपकी शिकायत: ${CATEGORIES[category].hi}। स्थान: ${AREAS.find((a) => a.name === area)?.hi || area || 'अभी तय नहीं'}। विभाग: ${CATEGORIES[category].deptHi}। प्राथमिकता: ${SEVERITY[sev.severity].hi}।${effectiveDuration ? ` समस्या ${effectiveDuration} दिनों से है।` : ''}`
      : `Your complaint: ${CATEGORIES[category].en}. Location: ${area || 'not set yet'}. Department: ${CATEGORIES[category].dept}. Suggested priority: ${SEVERITY[sev.severity].en}.${effectiveDuration ? ` Existing for ${effectiveDuration} days.` : ''}`, hi ? 'hi' : 'en');
  };

  const confirm = async () => {
    if (!category || !loc) return;
    demoDone(4);
    const h = image ? await imageHash(image) : undefined;
    const cands = getState().complaints;
    await Promise.all(cands.filter((c) => c.category === category && c.images[0] && !c.imgHash).slice(0, 8).map(async (c) => { c.imgHash = await imageHash(c.images[0]); }));
    const d = findDuplicates({ category, lat: loc.lat, lng: loc.lng, description: text + ' ' + desc + ' ' + title, imgHash: h }, cands);
    setDups(d); if (d.length) setPhase('dups'); else submit();
  };
  const build = async (): Promise<Complaint> => ({
    id: nextId(), title: title || CATEGORIES[category as Category].en, description: desc, category: category as Category, severity: sev!.severity, aiSeverity: sev!.severity,
    severityReasons: [...sev!.reasons, ...(vision?.mode === 'live' && vision.reasons ? vision.reasons.map((r) => 'AI: ' + r) : [])],
    department: CATEGORIES[category as Category].dept, area: area || 'Unspecified', lat: loc!.lat + (coords ? 0 : (Math.random() - 0.5) * 0.002), lng: loc!.lng + (coords ? 0 : (Math.random() - 0.5) * 0.002),
    createdAt: new Date().toISOString(), images: image ? [image] : [], exampleImages: Boolean(sampleKey), language: text ? txt.language : 'en',
    channel: text && voiceUsed ? 'voice' : image ? 'camera' : 'text', aiMode: vision?.mode === 'live' ? 'live' : vision?.mode === 'device' ? 'device' : vision?.mode === 'demo' ? 'demo' : text ? 'rules' : 'manual',
    status: 'draft', history: [], reporterId: me!.id, followers: [], confirmations: 0, imgHash: image ? await imageHash(image) : undefined,
  });
  const submit = async () => { const c = await build(); const id = submitComplaint(c); demoDone(5); demoDone(6); setDoneId(id); setPhase('done'); speak(t.lang === 'hi' ? `आपकी शिकायत ${id} दर्ज हो गई है।` : `Your complaint ${id} has been submitted.`, t.lang); };

  // ---------------- UI ----------------
  if (!me) return <Page><div className="container narrow center-col"><h2>Please log in to report</h2><p className="muted">Judges can use one-click demo access: no personal details needed.</p><Link className="btn" to="/login?next=/report">Log in / demo access</Link></div></Page>;
  if (phase === 'done') return (
    <Page><div className="container narrow"><div className="card success pop center-col">
      <div className="check-anim">✓</div><h2>Complaint submitted to CivicAI</h2>
      <p className="mono big-id">{doneId}</p>
      <p className="muted">This is a <b>CivicAI demo ID</b>, not an official government complaint number. Status: <b>Awaiting authority acknowledgement</b>.</p>
      <div className="row gap wrap center"><Link className="btn" to={`/track/${doneId}`}>Track & send to municipality →</Link><Link className="btn ghost" to="/app">Back to dashboard</Link></div>
    </div></div></Page>
  );

  return (
    <Page className="report">
      <div className="container">
        <div className="page-head"><div><h1>{t('reportProblem')}</h1><p className="muted">Photo, voice or text: or all three. CivicAI combines them into one structured complaint.</p></div>
          {demo && <span className="badge demo-b">Judge demo: follow the guide panel</span>}</div>

        {phase === 'input' || phase === 'analysing' ? (
          <div className="grid2">
            <section className={`card ${mode === 'scan' ? 'focus' : ''}`}>
              <h3>📸 CivicVision AI <small className="muted">photo</small></h3>
              {camera ? <Camera onCapture={async (d) => { setCamera(false); setImage(await processImage(d, lowData ? 800 : 1280)); setSampleKey(null); }} onClose={() => setCamera(false)} />
                : image ? (
                  <div className="scan-wrap">
                    {phase === 'analysing' ? <div className="scanning"><img src={image} alt="Analysing" /><div className="scanline" /><div className="grid-ov" /><span className="scan-tag">{modelPct != null && modelPct < 100 ? `Loading on-device AI model… ${modelPct}% (first time only)` : 'Analysing…'}</span></div>
                      : <ImageEditor src={image} onChange={setImage} />}
                    {sampleKey && <p className="muted small">Example photo (Unsplash), not citizen evidence.</p>}
                    <div className="row gap"><button className="chip" onClick={() => { setImage(null); setSampleKey(null); }}>Replace photo</button></div>
                  </div>
                ) : (
                  <div className="drop">
                    <div className="row gap wrap">
                      <button className="btn big" onClick={() => setCamera(true)}>📷 Open camera</button>
                      <label className="btn ghost big">⬆ Upload photo<input type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} /></label>
                    </div>
                    <p className="muted small">Location metadata (EXIF/GPS) is stripped and the image is compressed before upload.</p>
                    <h5>Or try a sample photo</h5>
                    <div className="samples">{SAMPLES.map((s) => (
                      <button key={s.key} className={`sample ${demo && s.key === 'garbage' ? 'pulse' : ''}`} onClick={() => pickSample(s.key)}><Img src={photo(s.key, 300)} alt={s.label} /><span>{s.label}</span></button>
                    ))}</div>
                  </div>
                )}
            </section>
            <section className={`card ${mode === 'speak' ? 'focus' : ''}`}>
              <h3>🎙️ JanVaani AI <small className="muted">voice / text, Hindi · English · Hinglish</small></h3>
              <JanVaani value={text} onChange={(v) => { setText(v); }} lang={speechLang} setLang={setSpeechLang} onDone={() => setVoiceUsed(true)} />
              {text && txt.category && <p className="live-hint">Detected so far: <CatBadge c={txt.category} />{txt.durationDays ? <span className="badge">⏱ {txt.durationDays} day(s)</span> : null}{txt.area ? <span className="badge">📍 {txt.area}</span> : null}</p>}
            </section>
            <div className="span2 row gap wrap analyse-bar">
              <button className="btn big glow" disabled={(!image && !text.trim()) || phase === 'analysing'} onClick={analyse}>{phase === 'analysing' ? 'Analysing…' : '✨ ' + t('analyse')}</button>
              <button className="btn ghost" disabled={!text.trim()} onClick={() => { saveDraft({ text }); alert('Draft saved on this device only. Manage drafts in Settings.'); }}>💾 Save offline draft</button>
              <span className="muted small">Not an emergency service. For emergencies dial 112.</span>
            </div>
          </div>
        ) : phase === 'review' ? (
          <div className="grid2 review">
            <section className="card">
              <div className="row between"><h3>🧠 AI analysis</h3>
                {vision?.mode === 'live' ? <span className="badge ok-b">Live AI</span> : vision?.mode === 'device' ? <span className="badge ok-b">On-device AI (CLIP)</span> : vision?.mode === 'demo' ? <span className="badge demo-b">Demonstration analysis</span> : null}</div>
              {image && <div className="analysed"><img src={image} alt="Submitted evidence" />{vision?.regions.map((r, i) => <div key={i} className="bbox" style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` }}><span>{r.label}</span></div>)}</div>}
              {vision && <p className={`note-box ${vision.mode}`}>{vision.note}</p>}
              {vision?.evidence && <p><b>Visible evidence:</b> {vision.evidence}</p>}
              {vision?.top ? <div className="small"><b>Model scores</b>{vision.top.map((t, i) => <div key={i} className="hb"><span>{t.cat ? CATEGORIES[t.cat].en : 'No civic issue'}</span><div className="track"><i style={{ width: `${Math.round(t.score * 100)}%` }} /></div><b>{Math.round(t.score * 100)}%</b></div>)}<p className="muted small">Zero-shot CLIP similarity scores, not a guarantee. Please confirm.</p></div> : vision?.confidence ? <p><b>AI certainty:</b> {vision.confidence} <span className="muted small">(model's own qualitative estimate)</span></p> : vision?.mode === 'demo' ? <p className="muted small">No confidence score shown: this is a pre-labelled demo, not a model prediction.</p> : null}
              {text && <div className="lang-res"><b>Language engine</b> <span className="badge">{txt.language === 'hi' ? 'Hindi' : txt.language === 'hinglish' ? 'Hinglish' : 'English'}</span>
                <ul className="small">
                  <li>Category: {txt.category ? CATEGORIES[txt.category].en : 'not detected'} {txt.matched.length > 0 && <span className="muted">(matched: {txt.matched.slice(0, 4).join(', ')})</span>}</li>
                  <li>Duration: {txt.durationDays != null ? `${txt.durationDays} day(s)` : 'not stated'}</li>
                  <li>Location: {txt.area || 'awaiting citizen confirmation'}</li>
                  {txt.emotional && <li>Emotional wording noted, does not raise priority.</li>}
                </ul></div>}
              {vision?.missing && vision.missing.length > 0 && <p className="small"><b>AI asks:</b> {vision.missing.join(' · ')}</p>}
            </section>

            <section className="card">
              {needsCatConfirm && (
                <div className="conflict pop"><b>🤔 What does the photo show?</b>
                  <p>{textCat ? <>The photo could not be confirmed automatically. Your words describe <b>{CATEGORIES[textCat].en}</b>. Please pick the category that matches the <b>photo</b>.</> : 'The photo could not be identified automatically. Please pick the category.'}</p>
                  <div className="chips">{(Object.keys(CATEGORIES) as Category[]).map((k) => <button key={k} className={`chip ${k === textCat ? 'solid' : ''}`} onClick={() => { setCategory(k); setCatConfirmed(true); setTitle(`${CATEGORIES[k].en}${area ? ' in ' + area : ''}`); }}>{CATEGORIES[k].icon} {CATEGORIES[k].en}</button>)}</div>
                  {textCat && <p className="small">If the photo and your words are about different problems, please report them separately.</p>}
                </div>
              )}
              {conflict && (
                <div className="conflict pop"><b>⚠️ Please clarify</b><p>The photo looks like <b>{CATEGORIES[imgCat!].en}</b> but you described <b>{CATEGORIES[textCat!].en}</b>. Which is right?</p>
                  <div className="row gap"><button className="chip" onClick={() => { setCategory(imgCat!); setConflictResolved(true); }}>{CATEGORIES[imgCat!].icon} {CATEGORIES[imgCat!].en}</button><button className="chip" onClick={() => { setCategory(textCat!); setConflictResolved(true); }}>{CATEGORIES[textCat!].icon} {CATEGORIES[textCat!].en}</button></div></div>
              )}
              {questions.length > 0 && (
                <div className="followup pop" key={questions[0].k}>
                  <div className="bot-q"><span className="bot-av">🤖</span><p>{questions[0].q}</p><button className="icon-btn" onClick={() => speak(questions[0].q, t.lang)} aria-label="Read question aloud">🔊</button></div>
                  {questions[0].k === 'where' && <><div className="chips">{AREAS.map((a) => <button key={a.name} className={`chip ${demo && a.name === 'Napier Town' ? 'pulse' : ''}`} onClick={() => setArea(a.name)}>{t.lang === 'hi' ? a.hi : a.name}</button>)}</div><button className="chip solid" onClick={geo}>📍 {t('useMyLocation')}</button>{geoMsg && <p className="muted small">{geoMsg}</p>}</>}
                  {questions[0].k === 'dur' && <div className="chips">{DUR.map(([d, en, hi]) => <button key={d} className="chip" onClick={() => setDuration(d)}>{t.lang === 'hi' ? hi : en}</button>)}</div>}
                  {questions[0].k === 'block' && <div className="chips"><button className="chip" onClick={() => setBlocks(true)}>{t('yes')}</button><button className="chip" onClick={() => setBlocks(false)}>{t('no')}</button></div>}
                  {questions[0].k === 'photo' && <div className="chips"><label className="chip">📷 Attach<input hidden type="file" accept="image/*" capture="environment" onChange={(e) => onFile(e.target.files?.[0])} /></label><button className="chip" onClick={() => setSkipPhoto(true)}>Skip</button></div>}
                  <p className="muted small">{questions.length} question(s) left</p>
                </div>
              )}
              <h3>📝 Structured complaint <small className="muted">editable</small></h3>
              <label>{t('category')}<select value={category} onChange={(e) => setCategory(e.target.value as Category)}><option value="">Choose…</option>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.en} / {v.hi}</option>)}</select></label>
              <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} /></label>
              <label>Description<textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
              <div className="kv">
                <span>{t('location')}</span><b>{area ? `${area}, Jabalpur` : 'Awaiting confirmation'}{area && <button className="link" onClick={() => { setArea(''); setCoords(null); }}>change</button>}</b>
                <span>{t('department')}</span><b>{category ? `${CATEGORIES[category].dept} · JMC (pilot)` : '—'}</b>
                <span>Duration</span><b>{effectiveDuration != null ? `${effectiveDuration} day(s)` : '—'}</b>
                <span>Blocks road</span><b>{effectiveBlocks == null ? '—' : effectiveBlocks ? 'Yes' : 'No'}</b>
                <span>Date & time</span><b>{new Date().toLocaleString()}</b>
              </div>
              {sev && <div className="sev-box"><div className="row between"><b>{t('severity')} (AI-assisted)</b><SevBadge s={sev.severity} /></div><ul className="small">{sev.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul><p className="muted small">Officers can review and override. Not an emergency service.</p></div>}
              <div className="row gap wrap">
                <button className="btn ghost" onClick={readBack} disabled={!category}>🔊 {t('readBack')}</button>
                <button className="btn big glow" disabled={!category || !loc || Boolean(conflict) || needsCatConfirm} onClick={confirm}>✓ Confirm complaint</button>
                <button className="btn ghost" onClick={() => setPhase('input')}>← Edit inputs</button>
              </div>
              {(!category || !loc) && <p className="muted small">Choose a category and location to continue.</p>}
            </section>
          </div>
        ) : (
          <div className="container narrow">
            <div className="card pop">
              <h3>🔁 SmartMerge found {dups.length} possible duplicate{dups.length > 1 ? 's' : ''}</h3>
              <p className="muted">Nothing is merged or deleted automatically. You decide; officers review any merge.</p>
              {dups.map((d) => (
                <div key={d.c.id} className="dup">
                  <div className="dup-imgs"><div><small>Your report</small>{image ? <img src={image} alt="Your photo" /> : <div className="img ph"><span>No photo</span></div>}</div><div><small>Existing {d.c.id}</small><Img src={d.c.images[0]} alt={d.c.title} example={d.c.exampleImages} /></div></div>
                  <div><div className="row between"><b>{d.c.title}</b><span className="badge">Match {Math.round(d.score * 100)}%</span></div>
                    <p className="small">{d.c.area} · <CatBadge c={d.c.category} /> · {d.c.confirmations + 1} report(s)</p>
                    <ul className="small reasons">{d.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                    <div className="row gap wrap">
                      <button className="btn" onClick={() => { followExisting(d.c.id, image || undefined, text || undefined); demoDone(5); demoDone(6); nav(`/track/${d.c.id}`); }}>✓ Same issue: follow it & add my evidence</button>
                      <Link className="btn ghost sm" to={`/track/${d.c.id}`} target="_blank">View existing</Link>
                    </div></div>
                </div>
              ))}
              <button className="btn ghost full" onClick={submit}>✗ This is a different problem: submit as new</button>
            </div>
          </div>
        )}
      </div>
    </Page>
  );
}
export const _sevList: Severity[] = ['critical', 'high', 'medium', 'low'];
