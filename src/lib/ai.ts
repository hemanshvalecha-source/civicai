import { Category, SAMPLES, Severity } from './data';

export interface VisionResult {
  mode: 'live' | 'demo' | 'unavailable'; category: Category | null; evidence: string; severity: Severity | null; confidence: 'high' | 'medium' | 'low' | null;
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
export async function analyseInputs(image: string | null, sampleKey: string | null, text: string): Promise<VisionResult | null> {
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
  return { mode: 'unavailable', category: null, evidence: '', severity: null, confidence: null, missing: [], regions: [],
    note: 'Image recognition is not configured on this deployment, so CivicAI will not guess. Please choose the category, or describe the problem by voice — the language engine will categorise it.' };
}
