import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { FirstVisit, Nav, Sidebar, Topbar, useMe } from './components/shell';
import CivicBot from './components/CivicBot';
import Landing from './pages/Landing';
import Report from './pages/Report';
import { Admin, Forgot, Login, Settings, Signup, Welcome } from './pages/Auth';
import { Dashboard, TrackDetail, TrackList } from './pages/Citizen';
import { MapPage, Officer, Worker } from './pages/Ops';
import { AllFeatures, How, Privacy } from './pages/Info';
import { Skeleton } from './components/ui';
import { useStore } from './lib/store';
const Analytics = lazy(() => import('./pages/Analytics'));
const LiveView = lazy(() => import('./pages/LiveView'));

function Need({ children }: { children: JSX.Element }) { const me = useMe(); const loc = useLocation(); return me ? children : <Navigate to={`/?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />; }
const homeOf = (r: string) => (r === 'officer' || r === 'admin' ? '/officer' : r === 'worker' ? '/worker' : '/app');
function Start() { const me = useMe(); const loc = useLocation(); const next = new URLSearchParams(loc.search).get('next'); return me ? <Navigate to={next || homeOf(me.role)} replace /> : <Welcome />; }

export default function App() {
  const me = useMe(); const s = useStore((x) => x.settings); const loc = useLocation(); const [sb, setSb] = useState(false);
  useEffect(() => {
    const b = document.documentElement;
    b.dataset.theme = s.theme; b.lang = s.lang;
    b.classList.toggle('hc', s.contrast); b.classList.toggle('large', s.largeText); b.classList.toggle('simple', s.simple); b.classList.toggle('lowdata', s.lowData); b.classList.toggle('rm', s.reducedMotion);
  }, [s]);
  const routes = (
    <div key={loc.pathname} className="route-anim">
      <Suspense fallback={<div className="container section"><Skeleton h={40} w="40%" /><br /><Skeleton h={300} /></div>}>
        <Routes>
          <Route path="/" element={<Start />} /><Route path="/about" element={<Landing />} />
          <Route path="/login" element={<Login />} /><Route path="/signup" element={<Signup />} /><Route path="/forgot" element={<Forgot />} />
          <Route path="/features" element={<Need><AllFeatures /></Need>} /><Route path="/how" element={<How />} /><Route path="/privacy" element={<Privacy />} /><Route path="/map" element={<Need><MapPage /></Need>} />
          <Route path="/app" element={<Need><Dashboard /></Need>} />
          <Route path="/report" element={<Need><Report /></Need>} />
          <Route path="/track" element={<Need><TrackList /></Need>} /><Route path="/track/:id" element={<Need><TrackDetail /></Need>} />
          <Route path="/officer" element={<Need><Officer /></Need>} /><Route path="/worker" element={<Need><Worker /></Need>} />
          <Route path="/analytics" element={<Need><Analytics /></Need>} /><Route path="/live" element={<Need><LiveView /></Need>} /><Route path="/twin" element={<Navigate to="/live" replace />} />
          <Route path="/settings" element={<Need><Settings /></Need>} /><Route path="/admin" element={<Need><Admin /></Need>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Suspense>
    </div>
  );
  return <>
    <a href="#main" className="skip">Skip to content</a>
    {me ? <div className="app-shell"><Sidebar open={sb} onClose={() => setSb(false)} /><div className="app-main"><Topbar onMenu={() => setSb(true)} />{routes}</div></div> : <><Nav />{routes}</>}
    <CivicBot />{me && <FirstVisit />}
  </>;
}
