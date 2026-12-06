import { useStore } from './store';
const D = {
  home: ['Home', 'होम'], report: ['Report', 'शिकायत करें'], track: ['Track', 'ट्रैक करें'], map: ['CityPulse map', 'सिटीपल्स नक्शा'], dashboard: ['Dashboard', 'डैशबोर्ड'],
  officer: ['Officer', 'अधिकारी'], worker: ['Field worker', 'फील्ड कर्मी'], analytics: ['Analytics', 'विश्लेषण'], live: ['Live Map', 'लाइव मैप'], settings: ['Settings', 'सेटिंग्स'],
  login: ['Log in', 'लॉग इन'], signup: ['Sign up', 'साइन अप'], logout: ['Log out', 'लॉग आउट'], tagline: ['Your voice. Your city. Your change.', 'आपकी आवाज़। आपका शहर। आपका बदलाव।'],
  heroTitle: ['A Better City Begins With You.', 'बेहतर शहर की शुरुआत आपसे होती है।'],
  heroSub: ['Photograph or simply speak about a pothole, garbage pile, broken streetlight or leaking pipe. CivicAI turns it into an organised complaint, routes it to the right department and lets you track it to resolution.', 'गड्ढे, कचरे, खराब स्ट्रीटलाइट या लीक पाइप की फोटो लें या बस बोलें। CivicAI उसे व्यवस्थित शिकायत बनाता है, सही विभाग तक भेजता है और समाधान तक ट्रैक करने देता है।'],
  scan: ['Scan a Problem', 'समस्या स्कैन करें'], speak: ['Speak a Complaint', 'शिकायत बोलें'], type: ['Type it', 'लिखकर बताएं'],
  tryDemo: ['Try the judge demo', 'डेमो आज़माएं'], howItWorks: ['How it works', 'यह कैसे काम करता है'], features: ['Features', 'विशेषताएं'],
  welcome: ['Welcome back', 'फिर से स्वागत है'], myActive: ['My active complaints', 'मेरी सक्रिय शिकायतें'], resolved: ['Resolved', 'हल हुई'],
  notifications: ['Notifications', 'सूचनाएं'], nearby: ['Nearby civic issues', 'आस-पास की समस्याएं'], reportProblem: ['Report a problem', 'समस्या दर्ज करें'],
  manual: ['Manual complaint', 'मैनुअल शिकायत'], contacts: ['Municipal contacts', 'नगर निगम संपर्क'], accessibility: ['Language & accessibility', 'भाषा व सुलभता'],
  analyse: ['Analyse', 'विश्लेषण करें'], submit: ['Submit complaint', 'शिकायत दर्ज करें'], readBack: ['Read back', 'पढ़कर सुनाएं'],
  category: ['Category', 'श्रेणी'], severity: ['Priority', 'प्राथमिकता'], department: ['Department', 'विभाग'], location: ['Location', 'स्थान'], status: ['Status', 'स्थिति'],
  demoMode: ['Demo mode', 'डेमो मोड'], resetDemo: ['Reset demo', 'डेमो रीसेट'], close: ['Close', 'बंद करें'], next: ['Next', 'आगे'], back: ['Back', 'पीछे'],
  whereQ: ['Where is the problem located?', 'समस्या कहाँ है?'], howLongQ: ['How long has the problem existed?', 'समस्या कब से है?'], blockQ: ['Is it blocking a public road?', 'क्या इससे सड़क/रास्ता बंद है?'], photoQ: ['Would you like to attach a photograph?', 'क्या आप फोटो जोड़ना चाहेंगे?'],
  yes: ['Yes', 'हाँ'], no: ['No', 'नहीं'], useMyLocation: ['Use my location', 'मेरी लोकेशन लें'], searchPh: ['Search by ID, category, area or status', 'ID, श्रेणी, क्षेत्र या स्थिति से खोजें'],
};
export type Key = keyof typeof D;
export function useT() { const lang = useStore((s) => s.settings.lang); return Object.assign((k: Key) => D[k][lang === 'hi' ? 1 : 0], { lang }); }
