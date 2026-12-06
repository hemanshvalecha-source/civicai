// CivicAI on-device language engine: deterministic, explainable rules for Hindi, English and Hinglish.
// Used always for structuring text, and as the fallback when the server-side AI is not configured.
import { AREAS, CATEGORIES, Category, Complaint, Severity } from './data';

const KW: Record<Exclude<Category, 'other'>, string[]> = {
  garbage: ['garbage', 'trash', 'waste', 'rubbish', 'dustbin', 'dump', 'kachra', 'kachara', 'kooda', 'kuda', 'gandagi', 'safai', 'कचरा', 'कूड़ा', 'कूडा', 'गंदगी', 'सफाई', 'कचरे', 'डस्टबिन'],
  pothole: ['pothole', 'potholes', 'pit', 'gaddha', 'gadda', 'gadhe', 'khadda', 'गड्ढा', 'गड्ढे', 'गड्डा', 'खड्डा', 'गड्ढों'],
  streetlight: ['streetlight', 'street light', 'street lamp', 'lamp post', 'light pole', 'light nahi', 'batti', 'khamba', 'andhera', 'स्ट्रीटलाइट', 'स्ट्रीट लाइट', 'बत्ती', 'लाइट', 'खंभा', 'खंभे', 'अंधेरा', 'बल्ब'],
  water_leak: ['leak', 'leakage', 'leaking', 'pipeline', 'pipe burst', 'water wastage', 'paani beh', 'pani beh', 'nal', 'रिसाव', 'लीकेज', 'लीक', 'पाइप', 'पाइपलाइन', 'पानी बह', 'नल'],
  drainage: ['drain', 'drainage', 'sewer', 'sewage', 'gutter', 'manhole', 'nala', 'naali', 'nali', 'overflow', 'नाला', 'नाली', 'सीवर', 'गटर', 'मैनहोल', 'जलभराव'],
  road_damage: ['road broken', 'broken road', 'damaged road', 'road damage', 'crack', 'sadak tooti', 'sadak kharab', 'road kharab', 'टूटी सड़क', 'सड़क टूट', 'सड़क खराब', 'सड़क उखड़'],
  illegal_waste: ['debris', 'malba', 'construction waste', 'burning', 'medical waste', 'मलबा', 'मलबे', 'जलाया', 'जला रहे', 'जलाना'],
};
const NUM: Record<string, number> = { ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10,
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10, 'पंद्रह': 15, 'बीस': 20,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, a: 1 };
const HAZARD = ['wire', 'current', 'shock', 'electric', 'spark', 'open manhole', 'accident', 'fell', 'injured', 'करंट', 'तार', 'दुर्घटना', 'एक्सीडेंट', 'गिर गया', 'गिरे', 'घायल', 'खुला मैनहोल', 'chot', 'gir gaya'];
const BLOCK = ['block', 'blocked', 'blocking', 'traffic jam', 'cannot pass', "can't pass", 'rasta band', 'raasta band', 'रास्ता बंद', 'रास्ता रुक', 'सड़क बंद', 'आवाजाही', 'ट्रैफिक', 'जाम'];
const FACILITY = ['school', 'hospital', 'clinic', 'anganwadi', 'स्कूल', 'अस्पताल', 'विद्यालय', 'आंगनवाड़ी', 'दवाखाना'];
const EMOTION = ['very', 'worst', 'terrible', 'disgusting', 'urgent', 'immediately', 'please', 'bahut', 'बहुत', 'जल्दी', 'तुरंत', 'बेकार', 'परेशान', '!!!'];

export const norm = (s: string) => s.toLowerCase().replace(/[।,.!?;:"'()]/g, ' ').replace(/\s+/g, ' ').trim();

export function detectLanguage(s: string): 'en' | 'hi' | 'hinglish' {
  if (/[ऀ-ॿ]/.test(s)) return 'hi';
  const t = norm(s);
  return /\b(hai|nahi|mein|ka|ki|ke|se|hua|raha|bahut|kachra|sadak|paani|pani|gaddha|din|mohalla)\b/.test(t) ? 'hinglish' : 'en';
}

export interface TextAnalysis {
  category: Category | null; scores: Partial<Record<Category, number>>; matched: string[]; durationDays: number | null;
  blocksRoad: boolean | null; hazard: boolean; facility: boolean; emotional: boolean; area: string | null; language: 'en' | 'hi' | 'hinglish';
}

export function analyseText(text: string): TextAnalysis {
  const t = ' ' + norm(text) + ' ';
  const scores: Partial<Record<Category, number>> = {}; const matched: string[] = [];
  (Object.keys(KW) as (keyof typeof KW)[]).forEach((c) => {
    KW[c].forEach((k) => { if (t.includes(/^[a-z ]+$/.test(k) ? ` ${k}` : k)) { scores[c] = (scores[c] || 0) + (k.includes(' ') ? 2 : 1); matched.push(k); } });
  });
  // "road broken" phrases should beat plain pothole words; garbage + burning → illegal waste
  if (scores.illegal_waste && scores.garbage) scores.illegal_waste += 1;
  let category: Category | null = null; let best = 0;
  (Object.keys(scores) as Category[]).forEach((c) => { if ((scores[c] || 0) > best) { best = scores[c]!; category = c; } });

  let durationDays: number | null = null;
  const m = t.match(/(\d+|[a-zऀ-ॿ]+)\s*(din|dino|dinon|days?|दिन|दिनों|हफ्ते|हफ़्ते|हफ्तों|weeks?|hafte|hafta|mahine|महीने|months?)/);
  if (m) {
    const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUM[m[1]] ?? 1;
    const unit = m[2];
    durationDays = /हफ्ते|हफ़्ते|हफ्तों|week|hafte|hafta/.test(unit) ? n * 7 : /mahine|महीने|month/.test(unit) ? n * 30 : n;
  } else if (/\b(kal se|since yesterday)\b|कल से/.test(t)) durationDays = 1;

  const has = (arr: string[]) => arr.some((k) => t.includes(k));
  const blocksRoad = has(BLOCK) ? true : null;
  let area: string | null = null;
  for (const a of AREAS) if (t.includes(a.name.toLowerCase()) || t.includes(a.hi)) { area = a.name; break; }
  return { category, scores, matched, durationDays, blocksRoad, hazard: has(HAZARD), facility: has(FACILITY), emotional: has(EMOTION), area, language: detectLanguage(text) };
}

// ---------- Explainable severity ----------
const BASE: Record<Category, number> = { pothole: 2, garbage: 1, streetlight: 1, water_leak: 2, drainage: 2, road_damage: 2, illegal_waste: 2, other: 1 };
export function assessSeverity(input: { category: Category; durationDays: number | null; blocksRoad: boolean | null; hazard: boolean; facility: boolean; emotional: boolean; nearbyReports: number; visualSeverity?: Severity | null }): { severity: Severity; reasons: string[]; score: number } {
  const reasons: string[] = []; let s = BASE[input.category];
  reasons.push(`Base level for ${CATEGORIES[input.category].en.toLowerCase()}: ${s}`);
  if (input.visualSeverity === 'critical' || input.visualSeverity === 'high') { s += 1; reasons.push('+1 visible damage judged significant in the photo analysis'); }
  if (input.hazard) { s += 2; reasons.push('+2 possible public-safety hazard mentioned (e.g. live wire, open manhole, accident)'); }
  if (input.blocksRoad) { s += 1; reasons.push('+1 obstructs public road / access'); }
  if (input.durationDays != null && input.durationDays >= 3) { s += 1; reasons.push(`+1 reported to exist for ${input.durationDays} days`); }
  if (input.durationDays != null && input.durationDays >= 7) { s += 1; reasons.push('+1 persisted for a week or more'); }
  if (input.facility) { s += 1; reasons.push('+1 near a school/hospital as stated by citizen (to be verified by officer)'); }
  if (input.nearbyReports >= 1) { s += 1; reasons.push(`+1 ${input.nearbyReports} independent nearby report(s) of the same issue`); }
  if (input.emotional) reasons.push('0 emotional wording detected: does not change priority');
  const severity: Severity = s >= 6 ? 'critical' : s >= 4 ? 'high' : s >= 2 ? 'medium' : 'low';
  return { severity, reasons, score: s };
}

// ---------- SmartMerge duplicate detection ----------
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371e3, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const STOP = new Set(['the', 'a', 'is', 'of', 'and', 'in', 'on', 'for', 'to', 'near', 'है', 'में', 'और', 'का', 'की', 'के', 'से', 'हमारे', 'नहीं', 'हुई', 'पड़ा', 'बहुत', 'hai', 'mein', 'ka', 'ki', 'ke']);
const tokens = (s: string) => new Set(norm(s).split(' ').filter((w) => w.length > 2 && !STOP.has(w)));
export function textSimilarity(a: string, b: string) {
  const A = tokens(a), B = tokens(b); if (!A.size || !B.size) return 0;
  let inter = 0; A.forEach((x) => B.has(x) && inter++);
  return inter / (A.size + B.size - inter);
}
export function hashSimilarity(a?: string, b?: string) {
  if (!a || !b || a.length !== b.length) return null;
  let same = 0; for (let i = 0; i < a.length; i++) if (a[i] === b[i]) same++;
  return same / a.length;
}
export interface DupMatch { c: Complaint; score: number; distance: number; reasons: string[]; imageSim: number | null }
export function findDuplicates(draft: { category: Category; lat: number; lng: number; description: string; imgHash?: string }, all: Complaint[]): DupMatch[] {
  const now = Date.now();
  return all
    .filter((c) => !c.mergedInto && c.status !== 'resolved')
    .map((c) => {
      const distance = distanceM(draft, c); const reasons: string[] = [];
      const catScore = c.category === draft.category ? 1 : (['pothole', 'road_damage'].includes(c.category) && ['pothole', 'road_damage'].includes(draft.category)) || (['garbage', 'illegal_waste'].includes(c.category) && ['garbage', 'illegal_waste'].includes(draft.category)) ? 0.6 : 0;
      const geo = Math.max(0, 1 - distance / 400);
      const days = (now - +new Date(c.createdAt)) / 864e5; const time = Math.max(0, 1 - days / 30);
      const txt = textSimilarity(draft.description, c.title + ' ' + c.description);
      const imageSim = hashSimilarity(draft.imgHash, c.imgHash);
      let score = 0.4 * catScore + 0.35 * geo + 0.1 * time + 0.15 * txt;
      if (imageSim != null) score = score * 0.85 + 0.15 * imageSim;
      if (catScore) reasons.push(catScore === 1 ? 'Same category' : 'Related category');
      reasons.push(`${Math.round(distance)} m away`); reasons.push(`Reported ${days < 1 ? 'today' : Math.round(days) + ' day(s) ago'}`);
      if (txt > 0) reasons.push(`Description overlap ${Math.round(txt * 100)}%`);
      if (imageSim != null) reasons.push(`Image fingerprint similarity ${Math.round(imageSim * 100)}%`);
      return { c, score, distance, reasons, imageSim };
    })
    .filter((m) => m.score >= 0.6 && m.distance < 400 && m.c.category !== 'other')
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
