// Image privacy + compression, perceptual hashing and speech helpers.
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => rej(new Error('Image could not be loaded')); i.src = src; });
}
/** Re-encodes on a canvas: strips EXIF/GPS metadata, resizes and compresses. */
export async function processImage(src: string, maxSide = 1280, quality = 0.78): Promise<string> {
  const img = await loadImage(src);
  const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}
export function fileToDataUrl(f: File): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(f); });
}
export async function urlToDataUrl(url: string) { const b = await (await fetch(url)).blob(); return fileToDataUrl(new File([b], 'sample.jpg', { type: b.type })); }
/** 64-bit average hash: a genuine (simple) perceptual fingerprint for image similarity. */
const hashCache = new Map<string, string>();
export async function imageHash(src: string): Promise<string | undefined> {
  if (hashCache.has(src)) return hashCache.get(src);
  try {
    const img = await loadImage(src); const c = document.createElement('canvas'); c.width = 8; c.height = 8;
    const g = c.getContext('2d')!; g.drawImage(img, 0, 0, 8, 8);
    const d = g.getImageData(0, 0, 8, 8).data; const px: number[] = [];
    for (let i = 0; i < 64; i++) px.push(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
    const avg = px.reduce((a, b) => a + b, 0) / 64; const h = px.map((p) => (p > avg ? '1' : '0')).join('');
    hashCache.set(src, h); return h;
  } catch { return undefined; }
}
export async function editImage(src: string, op: { rotate?: boolean; crop?: Rect; blur?: Rect }): Promise<string> {
  const img = await loadImage(src); const c = document.createElement('canvas'); const g = c.getContext('2d')!;
  if (op.rotate) { c.width = img.naturalHeight; c.height = img.naturalWidth; g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(img, 0, 0); }
  else if (op.crop) {
    const r = op.crop; const W = img.naturalWidth, Hh = img.naturalHeight;
    c.width = Math.max(20, r.w * W); c.height = Math.max(20, r.h * Hh); g.drawImage(img, r.x * W, r.y * Hh, r.w * W, r.h * Hh, 0, 0, c.width, c.height);
  } else if (op.blur) {
    c.width = img.naturalWidth; c.height = img.naturalHeight; g.drawImage(img, 0, 0);
    const r = op.blur; const x = r.x * c.width, y = r.y * c.height, w = r.w * c.width, h = r.h * c.height;
    // pixelate (works in every browser, unlike ctx.filter)
    const s = document.createElement('canvas'); s.width = Math.max(1, w / 18); s.height = Math.max(1, h / 18);
    s.getContext('2d')!.drawImage(c, x, y, w, h, 0, 0, s.width, s.height);
    g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, s.width, s.height, x, y, w, h);
  }
  return c.toDataURL('image/jpeg', 0.85);
}
export interface Rect { x: number; y: number; w: number; h: number }

// ---------- Speech ----------
export function speak(text: string, lang: 'en' | 'hi') {
  if (!('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'; u.rate = 0.95;
  const v = window.speechSynthesis.getVoices().find((x) => x.lang.startsWith(lang === 'hi' ? 'hi' : 'en-IN')); if (v) u.voice = v;
  window.speechSynthesis.speak(u); return true;
}
export const speechSupported = () => Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
export function createRecognizer(lang: string, onText: (finalText: string, interim: string) => void, onEnd: () => void, onError: (e: string) => void) {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition; if (!SR) return null;
  const r = new SR(); r.lang = lang; r.interimResults = true; r.continuous = true; let finalText = '';
  r.maxAlternatives = 1;
  r.onresult = (e: any) => { let interim = ''; finalText = ''; for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) finalText += t + ' '; else interim += t; } onText(finalText.trim(), interim); };
  r.onend = onEnd; r.onerror = (e: any) => onError(e.error || 'speech-error');
  return r;
}
