// Free, in-browser image classifier (no API key): OpenAI CLIP (ViT-B/32) via transformers.js, zero-shot.
// Lazy-loaded only when needed; the model (~90 MB, cached by the browser after first use) runs on the user's device.
import type { Category } from './data';

const PROMPTS: { label: string; cat: Category | null }[] = [
  { label: 'a pothole in a road', cat: 'pothole' },
  { label: 'a water-filled pothole on a damaged asphalt road', cat: 'pothole' },
  { label: 'a pile of garbage and trash dumped on a street', cat: 'garbage' },
  { label: 'an overflowing garbage bin', cat: 'garbage' },
  { label: 'a street light pole', cat: 'streetlight' },
  { label: 'a broken street lamp', cat: 'streetlight' },
  { label: 'water leaking from a burst pipe onto a road', cat: 'water_leak' },
  { label: 'a blocked drain with dirty water', cat: 'drainage' },
  { label: 'an open sewer drain', cat: 'drainage' },
  { label: 'a cracked and broken road surface', cat: 'road_damage' },
  { label: 'construction debris and rubble dumped on a footpath', cat: 'illegal_waste' },
  { label: 'a clean street with no problems', cat: null },
  { label: 'a selfie or portrait of a person', cat: null },
  { label: 'food on a plate', cat: null },
  { label: 'the inside of a room', cat: null },
  { label: 'a screenshot of text', cat: null },
];
let clf: any = null;
export interface ClipResult { category: Category | null; top: { cat: Category | null; label: string; score: number }[]; certainty: 'high' | 'medium' | 'low' }

export async function classifyImage(src: string, onProgress?: (pct: number) => void): Promise<ClipResult> {
  if (!clf) {
    const { pipeline } = await import('@huggingface/transformers');
    clf = await pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32', {
      dtype: 'q8',
      progress_callback: (p: any) => { if (p.status === 'progress' && typeof p.progress === 'number') onProgress?.(Math.round(p.progress)); },
    } as any);
  }
  const out: { label: string; score: number }[] = await clf(src, PROMPTS.map((p) => p.label));
  // Sum probabilities per category so several prompts for the same issue reinforce each other.
  const byCat = new Map<string, number>();
  out.forEach((o) => { const c = PROMPTS.find((p) => p.label === o.label)!.cat; const k = c || 'none'; byCat.set(k, (byCat.get(k) || 0) + o.score); });
  const ranked = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const top = ranked.slice(0, 3).map(([k, score]) => ({ cat: k === 'none' ? null : (k as Category), label: k, score }));
  const best = top[0];
  const certainty = best.score >= 0.6 ? 'high' : best.score >= 0.4 ? 'medium' : 'low';
  return { category: best.cat && certainty !== 'low' ? best.cat : null, top, certainty };
}
