import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { DemoGuide, FirstVisit, Nav, useMe } from './components/shell';
import CivicBot from './components/CivicBot';
import Landing from './pages/Landing';
import Report from './pages/Report';
import { Admin, Forgot, Login, Settings, Signup } from './pages/Auth';
import { Dashboard, TrackDetail, TrackList } from './pages/Citizen';
import { MapPage, Officer, Worker } from './pages/Ops';
import { AllFeatures, How, Privacy } from './pages/Info';
import { Skeleton } from './components/ui';
import { useStore } from './lib/store';
const Analytics = lazy(() => import('./pages/Analytics'));
const Twin = lazy(() => import('./pages/Twin'));

function Need({ children }: { children: JSX.Element }) { const me = useMe(); const loc = useLocation(); return me ? children : <Navigate to={`/login?next=${loc.pathname}`} replace />; }

export default function App() {
  const s = useStore((x) => x.settings); const demoOpen = useStore((x) => x.demo.open); const loc = useLocation();
  useEffect(() => { document.documentElement.classList.toggle('demo-open', demoOpen); }, [demoOpen]);
  useEffect(() => {
    const b = document.documentElement;
    b.dataset.theme = s.theme; b.lang = s.lang;
    b.classList.toggle('hc', s.contrast); b.classList.toggle('large', s.largeText); b.classList.toggle('simple', s.simple); b.classList.toggle('lowdata', s.lowData); b.classList.toggle('rm', s.reducedMotion);
  }, [s]);
  return <>
    <a href="#main" className="skip">Skip to content</a>
    <Nav />
    <div key={loc.pathname} className="route-anim">
      <Suspense fallback={<div className="container section"><Skeleton h={40} w="40%" /><br /><Skeleton h={300} /></div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} /><Route path="/signup" element={<Signup />} /><Route path="/forgot" element={<Forgot />} />
          <Route path="/features" element={<AllFeatures />} /><Route path="/how" element={<How />} /><Route path="/privacy" element={<Privacy />} /><Route path="/map" element={<MapPage />} />
          <Route path="/app" element={<Need><Dashboard /></Need>} />
          <Route path="/report" element={<Report />} />
          <Route path="/track" element={<Need><TrackList /></Need>} /><Route path="/track/:id" element={<TrackDetail />} />
          <Route path="/officer" element={<Need><Officer /></Need>} /><Route path="/worker" element={<Need><Worker /></Need>} />
          <Route path="/analytics" element={<Analytics />} /><Route path="/twin" element={<Twin />} />
          <Route path="/settings" element={<Settings />} /><Route path="/admin" element={<Need><Admin /></Need>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Suspense>
    </div>
    <CivicBot /><DemoGuide /><FirstVisit />
  </>;
}
