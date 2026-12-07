# CivicAI — AI-powered smart civic governance platform

**Your voice. Your city. Your change.**

CivicAI turns a citizen's photo, Hindi/English voice note or typed text into an organised, routed and trackable civic complaint: pothole, garbage dumping, broken streetlight, water leakage, blocked drainage, damaged road or illegal waste. Jabalpur Municipal Corporation (JMC) is used as the pilot example.

> Hackathon prototype. All demo complaints, accounts and statistics are **fictional and labelled**. CivicAI is not a government portal and not an emergency service (dial **112** in emergencies).

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
```

### Deploy on Vercel
1. Import this GitHub repository in Vercel (framework preset: **Vite**; build `npm run build`; output `dist`).
2. Optional: add `ANTHROPIC_API_KEY` under *Project → Settings → Environment Variables* to switch on real AI image + language analysis (see `.env.example`). Without it the app runs in clearly labelled demonstration mode.
3. Optional: add `VITE_GOOGLE_MAPS_API_KEY` (a Google Maps **Embed API** key, restricted to your Vercel domain) to show Street View inside the app. Without it, the free Google Maps embed is used and Street View opens in Google Maps.
4. `vercel.json` handles SPA routing and security headers; `api/analyze.ts` deploys automatically as a serverless function.

## Judge demo (13 steps, ~3 minutes, no sign-up)
On first visit, a short "How CivicAI works" guide opens → **Start the judge demo**. The guide panel tracks progress and has a **Go** button for each step:

1. Upload the sample *garbage dumping* photo (CivicVision).
2. See the analysis: **live AI** if a key is configured, otherwise **"Demonstration analysis"** (pre-labelled sample, no fake confidence score).
3. Add a Hindi voice report with JanVaani (mic, or "Use sample Hindi transcript" when no mic). Sample: *"हमारे मोहल्ले में तीन दिनों से बहुत सारा कचरा पड़ा है और सफाई नहीं हुई है।"* → Garbage · Sanitation · 3 days · location awaiting confirmation.
4. Answer the follow-up questions with one tap and confirm (read-back available).
5. Review SmartMerge's possible duplicate (category, distance, wording, time, image fingerprint).
6. Submit (gets a `DEMO-CIV-xxxx` id, kept separate from official numbers).
7. Switch to the municipal officer → 8. Assign department & field worker.
9. Switch to the field worker → 10. Start work and upload the resolution photo.
11. Back to the citizen (notification arrives) → 12. Compare before/after with FixProof and confirm.
13. Open analytics: every KPI recalculates from the records.

**Reset demo** is at the bottom of the guide (and in Settings).

## What is implemented

| Area | Implemented |
|---|---|
| Branding | Original SVG logo (skyline + pin + voice waveform), Midnight Navy / Electric Blue / Civic Teal palette, light/dark mode |
| Landing | Sticky nav, EN/हिन्दी switch, cinematic hero (photo + animated SVG smart-city with streetlights, vehicles, markers), live AI recognition demo card, How it works, category photo cards, features, municipal integration, demo-labelled impact stats, FAQ, contact, privacy |
| Auth | Login, sign-up (all fields, validation, show/hide, strength meter, consent), forgot password, profile, logout, one-click demo accounts for 4 roles; self-registration always creates a citizen, privileged roles only via Admin |
| CivicVision | Camera (getUserMedia) or upload, EXIF/GPS stripping + compression on canvas, rotate / crop / pixel-blur for faces and number plates, scanning animation, bounding boxes **only** when the AI returns regions, uncertainty → manual categorisation, safety guidance |
| JanVaani | Big animated mic, live waveform, timer (60 s cap), start/stop/cancel, live transcription (Web Speech API, hi-IN / en-IN / Hinglish), editable transcript, typed fallback, follow-up questions, spoken read-back, audio never stored |
| Multimodal engine | Photo + voice + text merged into one structured complaint; conflicts between photo and words trigger a clarification question; all fields editable before submit |
| Severity | Explainable points system (visible damage, hazard, obstruction, duration, nearby facilities, independent reports); emotional wording explicitly ignored; officer override with reason |
| SmartMerge | Weighted score from category, haversine distance, Jaccard text similarity, recency and 64-bit perceptual image hash; side-by-side comparison; follow + add evidence or submit as different; officer merge review; never auto-merges |
| CivicConnect | JMC portal handoff with copy-ready complaint + links, email draft (only to an address the citizen verifies), API adapter shown as disabled until authorised; explicit consent preview; official number recorded separately from demo IDs |
| Tracking | 10 statuses, animated timeline, search by ID / category / date / status, in-app notifications for each change |
| FixProof | Before/after slider, resolve / still exists / request inspection, reopen with reason |
| CityPulse | Leaflet + OpenStreetMap, clustered colour-coded markers, heatmap, category / severity / status / area filters, area statistics, map/list switch, privacy-safe popups |
| Officer | Queue (list / Kanban / map), AI suggestions with reasons, acknowledge, assign department + worker, schedule inspection, override priority, escalate, merge review, evidence review; actions labelled "simulated municipal action (demo)" |
| Field worker | Mobile-first big-button task list, notes, before/after photos, completion request |
| Analytics | Animated KPI counters, category donut, 14-day line, area and department bars, channel usage (voice/camera/text), SmartMerge and community stats, all computed from records |
| CivicBot | Floating bilingual assistant, voice input, spoken replies, suggestions, typing indicator, clear; answers "What is the status of my pothole complaint?" / "मेरी शिकायत कब दर्ज हुई थी?" from real records and never invents deadlines |
| Live city view (`/live`) | Real OpenStreetMap map of Jabalpur with animated drop-in pins and pulsing rings coloured by severity; tap a pin or a locality chip (Gol Bazar, Napier Town…) to see that spot in an embedded **Google Maps satellite / map view**, plus **View on Google Maps**, **Street View** and **Directions** links (official Google Maps URLs, no key). Every complaint page also links to Google Maps and Street View. Demo complaints are fictional and placed at approximate points in real localities |
| Accessibility | Hindi/English UI, large text, high contrast, simple-language mode, low-bandwidth mode, reduced motion (+ OS setting), read-aloud, voice navigation (say "report", "map"…), keyboard focus, skip link, ARIA labels, offline drafts with delete controls |

## Architecture

```
src/
  lib/data.ts      types, categories → departments, statuses, Jabalpur areas, fictional seed data, photo ids
  lib/nlp.ts       Hindi/English/Hinglish rules engine, explainable severity, SmartMerge duplicate scoring
  lib/ai.ts        client for /api/analyze with honest fallbacks (live / demo / unavailable)
  lib/store.ts     state, permission-checked actions (citizen / officer / worker / admin), notifications, audit log
  lib/media.ts     image privacy/compression, perceptual hash, speech recognition & synthesis
  pages/…          Landing, Report, Citizen (dashboard, tracking, CivicConnect, FixProof), Ops (map, officer, worker), Analytics, Twin, Auth/Settings/Admin, Info
api/analyze.ts     Vercel serverless function: validates input, rate-limits, calls Claude vision server-side, validates JSON output
```

Data models: users (citizens, officers, field workers, admins), departments, complaints, evidence (images / after photo / notes), duplicate links, status history, notifications and audit logs (see `src/lib/data.ts`).

## Implemented vs future integrations (honest status)

| Capability | Status in this build | Production path |
|---|---|---|
| Image recognition | Real only when `ANTHROPIC_API_KEY` is set; otherwise sample photos show labelled demo analysis and own photos ask for manual category | Keep server-side; add fine-tuned detector for bounding boxes |
| Hindi/English NLP | Working on-device rules engine (categories, duration, obstruction, hazard, area) + AI when configured | Add IndicTrans / Bhashini for more Indian languages |
| Speech-to-text | Browser Web Speech API (Chrome/Edge/Android best); typed fallback elsewhere | Server ASR for low-end devices |
| Accounts & database | Browser localStorage, SHA-256 hashed passwords, demo accounts | Supabase/Auth0/Clerk auth + Postgres with row-level security; keys only in Vercel env vars |
| Municipal submission | Portal handoff + email draft + disabled API adapter | Enable only after an authorised JMC integration; show official status only on genuine acknowledgement |
| External notifications | In-app only | SMS/WhatsApp/email via configured provider with opt-in |

## Security & privacy
- No secrets in the frontend; AI key only in server env vars; `.env` is git-ignored.
- `/api/analyze` validates image type/size and text length, rate-limits per IP and validates the model's JSON before returning it.
- Role checks on every privileged action; privileged roles cannot be self-assigned.
- Photos re-encoded to strip metadata; blur tool; maps show general areas only; no public profiles or leaderboards.

## Credits
- Photos: [Unsplash](https://unsplash.com) contributors, used under the [Unsplash License](https://unsplash.com/license) and served from Unsplash's CDN; shown with an "Example photo" tag.
- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Official portal links: [JMC complaint registration](https://mayorhelplinejmc.com/Complaint/complaint), [JMC complaint tracking](https://mayorhelplinejmc.com/Complaint/track-complaint).

## UI template / design system
The interface follows the **[shadcn/ui](https://ui.shadcn.com) design system (MIT licence)**: its neutral design tokens, card/button/input styles and its "sidebar + topbar" dashboard block layout, re-implemented in plain CSS with CivicAI's colours (Midnight Navy #0B1930, Electric Blue #2563EB, Civic Teal #0D9488). Typeface: **[Geist](https://vercel.com/font)** by Vercel (SIL Open Font License). Icons are drawn in the [Lucide](https://lucide.dev) style (ISC licence).

**Public website template:** the landing page (`/about`) and the public navbar/footer are built on **[Landing Page by Start Bootstrap](https://startbootstrap.com/theme/landing-page)** (v6.0.6, MIT licence, © Start Bootstrap LLC). Its layout and section styles (masthead with inline form, icons grid, alternating image showcases, three-column people section, call to action, footer) were ported from the template's SCSS into `src/styles.css` (search "Start Bootstrap") and `src/pages/Landing.tsx`. Fonts: Lato (template default) and Caveat for handwritten notes; icons: Bootstrap Icons (MIT).

**Design inspiration:** the logged-in app (cream paper, serif headings, square buttons, photo welcome block) and the public header, hero, colour statement band, three-up "Most reported" grid and photo gallery follow the look of the **Hales** template by Squarespace (cream header with centred serif title, full-bleed photo hero with one italic word, cream rectangular buttons). Squarespace templates can only be used on Squarespace, so no Squarespace code, images or text were copied: the style was re-created by hand in CSS (search "Squarespace-style" in `src/styles.css`). Serif font: Instrument Serif (SIL Open Font License, Google Fonts).
