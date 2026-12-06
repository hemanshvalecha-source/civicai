// ---------- Types ----------
export type Role = 'citizen' | 'officer' | 'worker' | 'admin';
export type Lang = 'en' | 'hi';
export type Category = 'pothole' | 'garbage' | 'streetlight' | 'water_leak' | 'drainage' | 'road_damage' | 'illegal_waste' | 'other';
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type Status = 'draft' | 'submitted' | 'awaiting_ack' | 'assigned' | 'inspection' | 'in_progress' | 'evidence' | 'citizen_review' | 'resolved' | 'reopened';
export type Channel = 'voice' | 'camera' | 'text';
export type AiMode = 'live' | 'device' | 'demo' | 'rules' | 'manual';

export interface User { id: string; name: string; email: string; role: Role; city: string; lang: Lang; phone?: string; demo: boolean; pwHash?: string; dept?: string }
export interface HistoryItem { status: Status; at: string; note: string; by: string; simulated?: boolean }
export interface Complaint {
  id: string; title: string; description: string; category: Category; severity: Severity; aiSeverity: Severity;
  severityReasons: string[]; overrideReason?: string; department: string; area: string; lat: number; lng: number;
  createdAt: string; images: string[]; exampleImages: boolean; language: 'en' | 'hi' | 'hinglish'; channel: Channel;
  aiMode: AiMode; status: Status; history: HistoryItem[]; reporterId: string; followers: string[]; confirmations: number;
  officerId?: string; workerId?: string; inspectionAt?: string; afterImage?: string; resolutionNote?: string;
  workerNotes?: string; escalated?: boolean; mergedInto?: string; officialRef?: { portal: string; ref: string; enteredAt: string };
  demoSeed?: boolean; imgHash?: string;
}
export interface Notification { id: string; userId: string; complaintId: string; text: string; textHi: string; at: string; read: boolean }
export interface Audit { at: string; actor: string; action: string; complaintId?: string }
export interface DupLink { a: string; b: string; score: number; status: 'suggested' | 'merged' | 'rejected' }

// ---------- Photos (Unsplash License, hot-linked & resized by Unsplash's CDN; see README credits) ----------
const U = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;
export const PHOTO = {
  hero: '1771429631978-674f8689aca6',
  city: '1765881018783-212fabd106a7',
  market: '1760782065835-a6a5e06509c3',
  aerial: '1706545604042-399792bd8a04',
  garbage: '1785702217197-2a05999a37f8',
  garbage2: '1648867390678-8b96b1e3f249',
  landfill: '1793129498148-e76be29ac10c',
  pothole: '1657811146442-0d66d65dbe92',
  roadwater: '1560782202-154b39d57ef2',
  streetlight: '1641927854144-3c2c11371272',
  nightroad: '1566276423184-a8c13d2a88a1',
  leak: '1727703435736-d3b5f2cc113c',
  pipe: '1526898943670-92bfa9f94c12',
  drain: '1784853646743-1a499cfbe93f',
  repair: '1558690194-5aaa922b59b6',
  sweeper: '1789330324657-49ce20b3b71d',
  sweeper2: '1648662594772-786f95b9e58b',
  clean: '1583438861468-3b7963d64749',
  cleanAlley: '1763060893376-c95428e0a569',
};
export const photo = (k: keyof typeof PHOTO, w = 1200) => U(PHOTO[k], w);

// ---------- Domain constants ----------
export const CATEGORIES: Record<Category, { en: string; hi: string; dept: string; deptHi: string; color: string; photo: keyof typeof PHOTO; icon: string }> = {
  pothole: { en: 'Pothole', hi: 'गड्ढा', dept: 'Road Maintenance', deptHi: 'सड़क रखरखाव', color: '#F59E0B', photo: 'pothole', icon: '🕳️' },
  garbage: { en: 'Garbage dumping', hi: 'कचरा', dept: 'Sanitation', deptHi: 'स्वच्छता विभाग', color: '#0D9488', photo: 'garbage', icon: '🗑️' },
  streetlight: { en: 'Broken streetlight', hi: 'खराब स्ट्रीटलाइट', dept: 'Electrical Maintenance', deptHi: 'विद्युत रखरखाव', color: '#EAB308', photo: 'streetlight', icon: '💡' },
  water_leak: { en: 'Water leakage', hi: 'पानी का रिसाव', dept: 'Water Supply', deptHi: 'जल आपूर्ति', color: '#2563EB', photo: 'leak', icon: '💧' },
  drainage: { en: 'Blocked drainage', hi: 'नाली जाम', dept: 'Drainage & Sewerage', deptHi: 'जल निकासी व सीवरेज', color: '#7C3AED', photo: 'drain', icon: '🌊' },
  road_damage: { en: 'Damaged road', hi: 'टूटी सड़क', dept: 'Road Maintenance', deptHi: 'सड़क रखरखाव', color: '#EA580C', photo: 'roadwater', icon: '🛣️' },
  illegal_waste: { en: 'Illegal waste / debris', hi: 'अवैध मलबा', dept: 'Sanitation', deptHi: 'स्वच्छता विभाग', color: '#DC2626', photo: 'landfill', icon: '⚠️' },
  other: { en: 'Other civic issue', hi: 'अन्य समस्या', dept: 'General Grievance Cell', deptHi: 'सामान्य शिकायत प्रकोष्ठ', color: '#64748B', photo: 'city', icon: '📍' },
};
export const SEVERITY: Record<Severity, { en: string; hi: string; color: string; rank: number }> = {
  critical: { en: 'Critical', hi: 'अति गंभीर', color: '#DC2626', rank: 4 },
  high: { en: 'High', hi: 'उच्च', color: '#EA580C', rank: 3 },
  medium: { en: 'Medium', hi: 'मध्यम', color: '#2563EB', rank: 2 },
  low: { en: 'Low', hi: 'निम्न', color: '#22C55E', rank: 1 },
};
export const STATUS_ORDER: Status[] = ['draft', 'submitted', 'awaiting_ack', 'assigned', 'inspection', 'in_progress', 'evidence', 'citizen_review', 'resolved'];
export const STATUS: Record<Status, { en: string; hi: string; color: string }> = {
  draft: { en: 'Draft created', hi: 'ड्राफ्ट बना', color: '#94A3B8' },
  submitted: { en: 'Submitted to CivicAI', hi: 'CivicAI पर दर्ज', color: '#2563EB' },
  awaiting_ack: { en: 'Awaiting authority acknowledgement', hi: 'प्राधिकरण की पुष्टि का इंतज़ार', color: '#F59E0B' },
  assigned: { en: 'Department assigned', hi: 'विभाग सौंपा गया', color: '#0D9488' },
  inspection: { en: 'Inspection scheduled', hi: 'निरीक्षण तय', color: '#0EA5E9' },
  in_progress: { en: 'Work in progress', hi: 'काम जारी', color: '#7C3AED' },
  evidence: { en: 'Resolution evidence uploaded', hi: 'समाधान प्रमाण अपलोड', color: '#14B8A6' },
  citizen_review: { en: 'Citizen review', hi: 'नागरिक समीक्षा', color: '#F97316' },
  resolved: { en: 'Resolved', hi: 'समाधान हुआ', color: '#22C55E' },
  reopened: { en: 'Reopened', hi: 'फिर से खोली गई', color: '#DC2626' },
};
// Real Jabalpur localities used as general areas. All complaints in demo mode are fictional.
export const AREAS: { name: string; hi: string; lat: number; lng: number }[] = [
  { name: 'Napier Town', hi: 'नेपियर टाउन', lat: 23.1689, lng: 79.9312 },
  { name: 'Wright Town', hi: 'राइट टाउन', lat: 23.1656, lng: 79.9389 },
  { name: 'Civil Lines', hi: 'सिविल लाइंस', lat: 23.1606, lng: 79.9455 },
  { name: 'Gorakhpur', hi: 'गोरखपुर', lat: 23.1546, lng: 79.9147 },
  { name: 'Madan Mahal', hi: 'मदन महल', lat: 23.1567, lng: 79.9248 },
  { name: 'Vijay Nagar', hi: 'विजय नगर', lat: 23.1878, lng: 79.9003 },
  { name: 'Adhartal', hi: 'अधारताल', lat: 23.2007, lng: 79.9487 },
  { name: 'Ranjhi', hi: 'रांझी', lat: 23.2081, lng: 79.9875 },
  { name: 'Garha', hi: 'गढ़ा', lat: 23.1543, lng: 79.9023 },
  { name: 'Gwarighat', hi: 'ग्वारीघाट', lat: 23.1336, lng: 79.8835 },
  { name: 'Sadar', hi: 'सदर', lat: 23.1626, lng: 79.9571 },
  { name: 'Gol Bazar', hi: 'गोल बाज़ार', lat: 23.1693, lng: 79.9393 },
];
export const JMC = {
  name: 'Jabalpur Municipal Corporation (pilot example)',
  nameHi: 'नगर पालिक निगम जबलपुर (पायलट उदाहरण)',
  register: 'https://mayorhelplinejmc.com/Complaint/complaint',
  track: 'https://mayorhelplinejmc.com/Complaint/track-complaint',
};

export const DEMO_USERS: User[] = [
  { id: 'u-cit', name: 'Riya Sharma (demo)', email: 'citizen@demo.civicai', role: 'citizen', city: 'Jabalpur', lang: 'en', demo: true },
  { id: 'u-off', name: 'Officer A. Verma (demo)', email: 'officer@demo.civicai', role: 'officer', city: 'Jabalpur', lang: 'en', demo: true, dept: 'All departments' },
  { id: 'u-wrk', name: 'Field worker R. Yadav (demo)', email: 'worker@demo.civicai', role: 'worker', city: 'Jabalpur', lang: 'hi', demo: true, dept: 'Sanitation' },
  { id: 'u-wrk2', name: 'Field worker S. Patel (demo)', email: 'worker2@demo.civicai', role: 'worker', city: 'Jabalpur', lang: 'en', demo: true, dept: 'Road Maintenance' },
  { id: 'u-adm', name: 'Admin (demo)', email: 'admin@demo.civicai', role: 'admin', city: 'Jabalpur', lang: 'en', demo: true },
];

// ---------- Sample images used in the judge demo ----------
export const SAMPLES: { key: keyof typeof PHOTO; label: string; category: Category; evidence: string; severity: Severity }[] = [
  { key: 'garbage', label: 'Garbage dumping (sample)', category: 'garbage', evidence: 'A large pile of mixed waste spread across the street edge, next to passing vehicles.', severity: 'high' },
  { key: 'pothole', label: 'Pothole (sample)', category: 'pothole', evidence: 'A water-filled hole in an unpaved / damaged road surface.', severity: 'medium' },
  { key: 'leak', label: 'Water leakage (sample)', category: 'water_leak', evidence: 'Water is escaping from a hydrant onto the road surface.', severity: 'medium' },
  { key: 'streetlight', label: 'Streetlight (sample)', category: 'streetlight', evidence: 'A street lamp post; whether the lamp is faulty cannot be confirmed from a still photo.', severity: 'low' },
  { key: 'drain', label: 'Drain (sample)', category: 'drainage', evidence: 'A storm-water drain grate surrounded by stones and debris.', severity: 'medium' },
];

// ---------- Seed data (fictional) ----------
const H = 3600_000, D = 24 * H;
function seedOne(i: number, cat: Category, area: string, title: string, desc: string, sev: Severity, status: Status, daysAgo: number, img: keyof typeof PHOTO, dlat = 0, dlng = 0, channel: Channel = 'camera', lang: 'en' | 'hi' | 'hinglish' = 'en'): Complaint {
  const a = AREAS.find((x) => x.name === area)!;
  const created = Date.now() - daysAgo * D;
  const path = STATUS_ORDER.slice(1, STATUS_ORDER.indexOf(status === 'reopened' ? 'citizen_review' : status) + 1);
  const history: HistoryItem[] = path.map((s, k) => ({ status: s, at: new Date(created + k * 7 * H).toISOString(), note: STATUS[s].en, by: k < 1 ? 'Citizen' : 'Simulated municipal action (demo)', simulated: k >= 1 }));
  if (status === 'reopened') history.push({ status: 'reopened', at: new Date(created + 3 * D).toISOString(), note: 'Citizen reported the issue still exists.', by: 'Citizen' });
  return {
    id: `DEMO-CIV-${String(1000 + i)}`, title, description: desc, category: cat, severity: sev, aiSeverity: sev,
    severityReasons: ['Demo record: priority set from seed data'], department: CATEGORIES[cat].dept, area,
    lat: a.lat + dlat, lng: a.lng + dlng, createdAt: new Date(created).toISOString(), images: [photo(img, 900)], exampleImages: true,
    language: lang, channel, aiMode: 'demo', status, history, reporterId: i % 3 === 0 ? 'u-cit' : `u-anon-${i}`, followers: [], confirmations: (i * 7) % 5,
    workerId: ['in_progress', 'evidence', 'citizen_review', 'resolved'].includes(status) ? (cat === 'garbage' || cat === 'illegal_waste' ? 'u-wrk' : 'u-wrk2') : undefined,
    officerId: STATUS_ORDER.indexOf(status) >= 3 ? 'u-off' : undefined,
    afterImage: ['evidence', 'citizen_review', 'resolved'].includes(status) ? photo(cat === 'garbage' ? 'clean' : 'repair', 900) : undefined,
    demoSeed: true,
  };
}
export function seedComplaints(): Complaint[] {
  return [
    seedOne(1, 'garbage', 'Napier Town', 'Garbage piled near market lane', 'Mixed household waste dumped near the lane entrance for several days.', 'high', 'awaiting_ack', 2, 'garbage2', 0.0007, 0.0006),
    seedOne(2, 'pothole', 'Wright Town', 'Deep pothole on main road', 'Large pothole near the crossing; two-wheelers swerve to avoid it.', 'high', 'assigned', 4, 'pothole', 0.001, -0.0008),
    seedOne(3, 'streetlight', 'Civil Lines', 'Streetlight not working for a week', 'Three consecutive poles are dark at night.', 'medium', 'in_progress', 6, 'nightroad', -0.001, 0.001, 'voice', 'hi'),
    seedOne(4, 'water_leak', 'Gorakhpur', 'Pipeline leakage on service road', 'Clean water continuously flowing onto the road.', 'high', 'inspection', 3, 'leak', 0.0012, 0.0004),
    seedOne(5, 'drainage', 'Madan Mahal', 'Blocked drain overflowing', 'Drain blocked with plastic; water overflowing after rain.', 'medium', 'resolved', 12, 'drain', -0.0005, 0.0012, 'voice', 'hinglish'),
    seedOne(6, 'garbage', 'Adhartal', 'Overflowing community bin', 'Community bin overflowing; waste spreading to the road.', 'medium', 'resolved', 15, 'garbage', 0.0005, -0.001),
    seedOne(7, 'road_damage', 'Vijay Nagar', 'Broken road surface after digging', 'Road dug for cable work not restored.', 'medium', 'submitted', 1, 'roadwater', -0.0008, 0.0009, 'text'),
    seedOne(8, 'illegal_waste', 'Ranjhi', 'Construction debris dumped on footpath', 'Debris blocking the footpath; pedestrians walk on the road.', 'high', 'citizen_review', 8, 'landfill', 0.0006, 0.0011),
    seedOne(9, 'pothole', 'Garha', 'Potholes near bus stop', 'Several small potholes collecting water.', 'low', 'resolved', 20, 'pothole', 0.0009, 0.0003, 'voice', 'hi'),
    seedOne(10, 'streetlight', 'Gwarighat', 'Dark stretch near ghat road', 'Lights off along a 200 m stretch.', 'medium', 'reopened', 10, 'streetlight', -0.0007, -0.0004),
    seedOne(11, 'water_leak', 'Sadar', 'Leaking valve near school road', 'Valve chamber leaking; road slippery.', 'medium', 'evidence', 5, 'pipe', 0.0004, 0.0007),
    seedOne(12, 'garbage', 'Gol Bazar', 'Waste burning behind shops', 'Waste dumped and burnt behind the shop row.', 'high', 'assigned', 2, 'landfill', -0.0006, 0.0005, 'voice', 'hi'),
    seedOne(13, 'drainage', 'Napier Town', 'Nala choked with plastic', 'Open drain choked; bad smell in the street.', 'medium', 'in_progress', 4, 'drain', -0.0012, -0.0009, 'voice', 'hinglish'),
    seedOne(14, 'pothole', 'Civil Lines', 'Pothole near hospital gate', 'Pothole at the gate causes vehicles to brake suddenly.', 'high', 'resolved', 18, 'roadwater', 0.0011, -0.0007),
    seedOne(15, 'other', 'Wright Town', 'Fallen signboard on footpath', 'A metal signboard lying across the footpath.', 'low', 'submitted', 1, 'city', -0.0004, 0.0012, 'text'),
  ];
}
