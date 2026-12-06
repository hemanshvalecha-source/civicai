import { Category, SAMPLES, Severity } from './data';

export interface VisionResult {
  mode: 'live' | 'demo' | 'device' | 'unavailable'; top?: { cat: Category | null; score: number }[]; category: Category | null; evidence: string; severity: Severity | null; confidence: 'high' | 'medium' | 'low' | null;
  missing: string[]; regions: { label: string; x: number; y: number; w: number; h: number }[]; conflict?: string | null; title?: string;
  durationDays?: number | null; blocksRoad?: boolean | null; locationText?: string | null; reasons?: string[]; note: string; error?: string;
}
let configured: boolean | null = null;
export async function aiConfigured() {
  if (configured != null) return configured;
  try { const r = await fetch('/api/analyze'); const j = await r.json(); configured = Boolean(j.configured); } catch { configured = false; }
  return configured;
}
/** Real server-side AI when configured; otherwise explicitly labelled demonstration output. Never fabricates confidence. */
export async function analyseInputs(image: string | null, sampleKey: string | null, text: string, opts: { lowData?: boolean; onProgress?: (p: number) => void } = {}): Promise<VisionResult | null> {
  if (await aiConfigured()) {
    try {
      const r = await fetch('/api/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ image: image || undefined, text: text || undefined }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'AI error');
      return { mode: 'live', category: j.category === 'none' ? null : j.category, evidence: j.evidence, severity: j.severity, confidence: j.confidence, missing: j.missing,
        regions: j.regions || [], conflict: j.conflict, title: j.title, durationDays: j.durationDays, blocksRoad: j.blocksRoad, locationText: j.locationText, reasons: j.severityReasons,
        note: j.category === 'none' ? 'The AI could not recognise a civic issue in this photo. Please choose the category yourself.' : 'Live AI analysis (Claude vision). Please confirm or correct.' };
    } catch (e: any) {
      return { mode: 'unavailable', category: null, evidence: '', severity: null, confidence: null, missing: [], regions: [], note: 'The AI service failed. No result was generated — please categorise manually.', error: e.message };
    }
  }
  if (!image) return null;
  const s = SAMPLES.find((x) => x.key === sampleKey);
  if (s) return { mode: 'demo', category: s.category, evidence: s.evidence, severity: s.severity, confidence: null, missing: [], regions: [],
    note: 'Demonstration analysis: this sample photo carries a pre-written label. Configure ANTHROPIC_API_KEY for genuine image recognition.' };
  if (!opts.lowData) {
    try {
      const { classifyImage } = await import('./clip');
      const r = await classifyImage(image, opts.onProgress);
      const pct = (x: number) => `${Math.round(x * 100)}%`;
      const names = r.top.map((t) => `${t.cat ? t.cat.replace('_', ' ') : 'no civic issue'} ${pct(t.score)}`).join(', ');
      return { mode: 'device', category: r.category, evidence: r.category ? `On-device model sees a scene most similar to: ${r.category.replace('_', ' ')}.` : '', severity: null,
        confidence: r.certainty, missing: [], regions: [], top: r.top.map((t) => ({ cat: t.cat, score: t.score })),
        note: r.category ? `On-device AI (CLIP, runs in your browser, no API key). Model scores: ${names}. Please confirm.`
          : r.top[0].cat === null ? `On-device AI (CLIP) does not see a civic problem in this photo (scores: ${names}). Please choose the category yourself.`
          : `On-device AI (CLIP) is unsure (scores: ${names}). Please choose the category yourself.` };
    } catch {
      return { mode: 'unavailable', category: null, evidence: '', severity: null, confidence: null, missing: [], regions: [],
        note: 'The on-device image model could not load (offline or unsupported browser), so CivicAI will not guess. Please choose the category.' };
    }
  }
  return { mode: 'unavailable', category: null, evidence: '', severity: null, confidence: null, missing: [], regions: [],
    note: 'Low-data mode is on, so the on-device image model was not downloaded. Please choose the category.' };
}
