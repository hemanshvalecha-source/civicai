// CivicAI server-side AI endpoint (Vercel Serverless Function).
// The API key lives ONLY in server environment variables. Nothing secret reaches the browser.
// Returns { configured:false } when no key is set, so the client can switch to labelled demo mode.

const CATEGORIES = ['pothole', 'garbage', 'streetlight', 'water_leak', 'drainage', 'road_damage', 'illegal_waste', 'other', 'none'] as const;
const SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;
const hits = new Map<string, { n: number; t: number }>();

function rateLimited(ip: string) {
  const limit = Number(process.env.CIVICAI_RATE_LIMIT || 20);
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > 60_000) { hits.set(ip, { n: 1, t: now }); return false; }
  h.n++;
  return h.n > limit;
}

const PROMPT = `You are CivicVision, the analysis engine of a civic issue reporting app used in Indian cities.
Analyse the citizen's photo and/or text (Hindi, English or Hinglish). Respond with ONLY a JSON object:
{
 "category": one of ${CATEGORIES.join('|')} ("none" if no civic problem is visible/described),
 "title": short complaint title in English (max 70 chars),
 "evidence": one or two sentences describing ONLY what is actually visible or stated,
 "severity": one of ${SEVERITIES.join('|')},
 "severityReasons": array of short factual reasons (visible damage, safety risk, obstruction, duration). Never raise severity because of emotional wording alone,
 "durationDays": number or null (only if the citizen stated it),
 "blocksRoad": true|false|null,
 "locationText": place mentioned by the citizen or null,
 "confidence": "high"|"medium"|"low" (your honest qualitative certainty),
 "missing": array of follow-up questions for information that is missing,
 "conflict": null or a sentence if the photo and the text describe different problems,
 "regions": array of {"label":string,"x":0-1,"y":0-1,"w":0-1,"h":0-1} boxes around the problem ONLY if you can localise it; otherwise []
}`;

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') return res.status(200).json({ configured: Boolean(process.env.ANTHROPIC_API_KEY) });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(200).json({ configured: false });

  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0];
  if (rateLimited(ip)) return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });

  const { image, text } = (req.body || {}) as { image?: string; text?: string };
  if (!image && !text) return res.status(400).json({ error: 'Send an image or text.' });
  if (text && (typeof text !== 'string' || text.length > 2000)) return res.status(400).json({ error: 'Text too long.' });

  const content: any[] = [];
  if (image) {
    const m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(image);
    if (!m) return res.status(400).json({ error: 'Unsupported image format.' });
    if (m[3].length > 3_500_000) return res.status(413).json({ error: 'Image too large.' });
    content.push({ type: 'image', source: { type: 'base64', media_type: m[1], data: m[3] } });
  }
  content.push({ type: 'text', text: `${PROMPT}\n\nCitizen text: ${text ? JSON.stringify(text) : '(none)'}` });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.CIVICAI_MODEL || 'claude-sonnet-5-5', max_tokens: 900, messages: [{ role: 'user', content }] }),
    });
    if (!r.ok) return res.status(502).json({ error: `AI service error (${r.status}).` });
    const data: any = await r.json();
    const raw = (data.content || []).map((c: any) => c.text || '').join('');
    const json = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    // Validate & sanitise the model output before it reaches the client.
    const out = {
      configured: true,
      category: CATEGORIES.includes(json.category) ? json.category : 'other',
      title: String(json.title || '').slice(0, 90),
      evidence: String(json.evidence || '').slice(0, 400),
      severity: SEVERITIES.includes(json.severity) ? json.severity : 'medium',
      severityReasons: Array.isArray(json.severityReasons) ? json.severityReasons.slice(0, 5).map(String) : [],
      durationDays: typeof json.durationDays === 'number' ? json.durationDays : null,
      blocksRoad: typeof json.blocksRoad === 'boolean' ? json.blocksRoad : null,
      locationText: json.locationText ? String(json.locationText).slice(0, 120) : null,
      confidence: ['high', 'medium', 'low'].includes(json.confidence) ? json.confidence : 'low',
      missing: Array.isArray(json.missing) ? json.missing.slice(0, 4).map(String) : [],
      conflict: json.conflict ? String(json.conflict).slice(0, 200) : null,
      regions: Array.isArray(json.regions)
        ? json.regions.filter((b: any) => [b.x, b.y, b.w, b.h].every((v) => typeof v === 'number' && v >= 0 && v <= 1)).slice(0, 4)
        : [],
    };
    return res.status(200).json(out);
  } catch {
    return res.status(502).json({ error: 'AI analysis failed. Please categorise manually.' });
  }
}
