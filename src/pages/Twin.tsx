import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CATEGORIES, Category, Complaint } from '../lib/data';
import { getState, useStore } from '../lib/store';
import { CatBadge, SevBadge, StatusBadge } from '../components/ui';
import { Page } from '../components/shell';

/** Illustrative 3D digital twin. NOT real geography: complaint positions are mapped from lat/lng onto a stylised grid. */
function windowTexture(seed: number) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#cbd5e1'; g.fillRect(0, 0, 64, 128);
  for (let y = 6; y < 128; y += 12) for (let x = 5; x < 64; x += 12) { const lit = ((x * 7 + y * 13 + seed) % 11) > 6; g.fillStyle = lit ? '#fde68a' : '#334155'; g.fillRect(x, y, 7, 7); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export default function Twin() {
  const host = useRef<HTMLDivElement>(null); const [sel, setSel] = useState<Complaint | null>(null); const [filter, setFilter] = useState<Category | ''>('');
  const api = useRef<{ bird: () => void; street: () => void; filter: (c: string) => void } | null>(null);
  const lowData = useStore((s) => s.settings.lowData);
  useEffect(() => {
    if (lowData) return;
    const el = host.current!; const W = el.clientWidth, H = el.clientHeight;
    const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(W, H); renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#0B1930'); scene.fog = new THREE.Fog('#0B1930', 140, 320);
    const cam = new THREE.PerspectiveCamera(50, W / H, 0.5, 800); cam.position.set(110, 95, 120);
    const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI / 2.05; ctl.minDistance = 15; ctl.maxDistance = 260;
    scene.add(new THREE.HemisphereLight('#bfdbfe', '#0f172a', 0.9));
    const sun = new THREE.DirectionalLight('#fff7ed', 1.6); sun.position.set(80, 140, 60); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150 }); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const N = 6, B = 30, road = 10; const span = N * B + (N - 1) * road; const o = -span / 2;
    const roadMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9 }); const lineMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
    for (let i = 0; i < N - 1; i++) {
      const p = o + (i + 1) * B + i * road + road / 2;
      [true, false].forEach((h) => {
        const r = new THREE.Mesh(new THREE.PlaneGeometry(h ? span : road, h ? road : span), roadMat); r.rotation.x = -Math.PI / 2; r.position.set(h ? 0 : p, 0.02, h ? p : 0); r.receiveShadow = true; scene.add(r);
        for (let k = o; k < -o; k += 8) { const d = new THREE.Mesh(new THREE.PlaneGeometry(h ? 4 : 0.4, h ? 0.4 : 4), lineMat); d.rotation.x = -Math.PI / 2; d.position.set(h ? k : p, 0.04, h ? p : k); scene.add(d); }
      });
    }
    const texs = [0, 3, 5, 8].map(windowTexture); const box = new THREE.BoxGeometry(1, 1, 1);
    const park = new THREE.MeshStandardMaterial({ color: '#166534' }); const trunk = new THREE.MeshStandardMaterial({ color: '#78350f' }); const leaf = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.8 });
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const cx = o + i * (B + road) + B / 2, cz = o + j * (B + road) + B / 2;
      const walk = new THREE.Mesh(new THREE.BoxGeometry(B, 0.4, B), new THREE.MeshStandardMaterial({ color: '#64748b' })); walk.position.set(cx, 0.2, cz); walk.receiveShadow = true; scene.add(walk);
      if ((i * 3 + j) % 7 === 2) { // park
        const g = new THREE.Mesh(new THREE.BoxGeometry(B - 3, 0.5, B - 3), park); g.position.set(cx, 0.45, cz); scene.add(g);
        for (let t = 0; t < 7; t++) { const tx = cx + Math.sin(t * 2.3) * 9, tz = cz + Math.cos(t * 1.7) * 9; const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2.5), trunk); tr.position.set(tx, 1.7, tz); scene.add(tr); const lf = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 10), leaf); lf.position.set(tx, 4, tz); lf.castShadow = true; scene.add(lf); }
        continue;
      }
      for (let k = 0; k < 4; k++) {
        const w = 9 + ((i + k * 3 + j) % 3) * 2, d = 9 + ((j + k) % 3) * 2; const dist = Math.hypot(cx, cz); const h = 8 + ((i * 13 + j * 7 + k * 5) % 9) * (dist < 60 ? 6 : 3);
        const tex = texs[(i + j + k) % 4].clone(); tex.repeat.set(Math.max(1, w / 6), Math.max(1, h / 10)); tex.needsUpdate = true;
        const m = new THREE.Mesh(box, [new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.15 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: '#94a3b8' }), new THREE.MeshStandardMaterial({ color: '#475569' }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })]);
        m.scale.set(w, h, d); m.position.set(cx + (k % 2 ? 6.5 : -6.5), h / 2 + 0.4, cz + (k < 2 ? 6.5 : -6.5)); m.castShadow = m.receiveShadow = true; scene.add(m);
      }
    }
    // streetlights
    const poleM = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.6 }); const lampM = new THREE.MeshBasicMaterial({ color: '#fde68a' });
    for (let i = 0; i < N - 1; i++) for (let k = o + 10; k < -o; k += 26) {
      const p = o + (i + 1) * B + i * road + road / 2 - road / 2 - 0.5;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 6), poleM); pole.position.set(k, 3, p); scene.add(pole);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), lampM); lamp.position.set(k, 6.1, p); scene.add(lamp);
    }
    // vehicles
    const carCols = ['#2563EB', '#0D9488', '#F8FAFC', '#EAB308', '#DC2626']; const cars: { m: THREE.Group; axis: 'x' | 'z'; lane: number; speed: number }[] = [];
    for (let n = 0; n < 22; n++) {
      const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 2), new THREE.MeshStandardMaterial({ color: carCols[n % 5], metalness: 0.4, roughness: 0.4 })); body.position.y = 0.9; body.castShadow = true;
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.8), new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.8, roughness: 0.2 })); top.position.y = 1.9; g.add(body, top);
      const i = n % (N - 1); const p = o + (i + 1) * B + i * road + road / 2; const axis = n % 2 ? 'x' : 'z'; const lane = p + (n % 4 < 2 ? 2.4 : -2.4);
      if (axis === 'z') g.rotation.y = Math.PI / 2; g.position.set(axis === 'x' ? o + ((n * 37) % span) : lane, 0, axis === 'x' ? lane : o + ((n * 53) % span));
      scene.add(g); cars.push({ m: g, axis, lane, speed: (n % 4 < 2 ? 1 : -1) * (12 + (n % 5) * 3) });
    }
    // complaint markers
    const items = getState().complaints.filter((c) => !c.mergedInto);
    const lat0 = 23.172, lng0 = 79.935; const markers: THREE.Group[] = [];
    items.forEach((c) => {
      const x = Math.max(o, Math.min(-o, (c.lng - lng0) * 2600)); const z = Math.max(o, Math.min(-o, -(c.lat - lat0) * 2600));
      const g = new THREE.Group(); const col = new THREE.Color(CATEGORIES[c.category].color);
      const pin = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4, 16), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6 })); pin.rotation.x = Math.PI; pin.position.y = 2;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 16), pin.material); ball.position.y = 4.6;
      const ring = new THREE.Mesh(new THREE.RingGeometry(2, 2.6, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: c.status === 'resolved' ? 0.2 : 0.7, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.5;
      g.add(pin, ball, ring); g.position.set(x, 30, z); g.userData = { c, y: 30 }; scene.add(g); markers.push(g);
    });
    const ray = new THREE.Raycaster(); const mouse = new THREE.Vector2();
    const click = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mouse, cam); const hit = ray.intersectObjects(markers.filter((m) => m.visible), true)[0];
      if (hit) { let g: THREE.Object3D | null = hit.object; while (g && !g.userData.c) g = g.parent; if (g) { setSel(g.userData.c); tween(new THREE.Vector3(g.position.x + 30, 35, g.position.z + 30), g.position.clone()); } }
    };
    renderer.domElement.addEventListener('pointerup', click);
    let tw: { from: THREE.Vector3; to: THREE.Vector3; tf: THREE.Vector3; tt: THREE.Vector3; t: number } | null = null;
    const tween = (to: THREE.Vector3, target: THREE.Vector3) => { tw = { from: cam.position.clone(), to, tf: ctl.target.clone(), tt: target, t: 0 }; };
    api.current = { bird: () => tween(new THREE.Vector3(0.1, 230, 0.1), new THREE.Vector3()), street: () => tween(new THREE.Vector3(o + B + road / 2 + 2, 3, 40), new THREE.Vector3(o + B + road / 2, 3, -40)), filter: (f) => markers.forEach((m) => (m.visible = !f || m.userData.c.category === f)) };
    const clock = new THREE.Clock(); let raf = 0;
    const loop = () => {
      const dt = Math.min(0.05, clock.getDelta()); const t = clock.elapsedTime;
      cars.forEach((c) => { const p = c.m.position; if (c.axis === 'x') { p.x += c.speed * dt; if (p.x > -o) p.x = o; if (p.x < o) p.x = -o; } else { p.z += c.speed * dt; if (p.z > -o) p.z = o; if (p.z < o) p.z = -o; } });
      markers.forEach((m, i) => { m.userData.y = Math.max(0, m.userData.y - dt * 40); m.position.y = m.userData.y + Math.sin(t * 2 + i) * 0.4; (m.children[2] as THREE.Mesh).scale.setScalar(1 + ((t + i * 0.3) % 1.5) / 1.5); });
      if (tw) { tw.t = Math.min(1, tw.t + dt * 0.9); const k = 1 - Math.pow(1 - tw.t, 3); cam.position.lerpVectors(tw.from, tw.to, k); ctl.target.lerpVectors(tw.tf, tw.tt, k); if (tw.t >= 1) tw = null; }
      ctl.update(); renderer.render(scene, cam); raf = requestAnimationFrame(loop);
    };
    loop();
    const resize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    addEventListener('resize', resize);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); renderer.dispose(); el.innerHTML = ''; };
  }, [lowData]);
  useEffect(() => { api.current?.filter(filter); }, [filter]);
  return <Page className="twin"><div className="container-wide section">
    <div className="page-head"><div><h1>3D smart-city digital twin</h1><p className="muted"><span className="badge demo-b">Illustrative model</span> Not real geography: complaint pins are placed from their coordinates on a stylised city grid. <Link to="/map">Use the 2D map instead →</Link></p></div>
      <div className="row gap wrap"><button className="btn ghost sm" onClick={() => api.current?.bird()}>🛰️ Bird's-eye</button><button className="btn ghost sm" onClick={() => api.current?.street()}>🚶 Street level</button>
        <select value={filter} onChange={(e) => setFilter(e.target.value as any)} aria-label="Filter complaints"><option value="">All complaints</option>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.en}</option>)}</select></div></div>
    {lowData ? <div className="card"><p>3D view is off in low-bandwidth mode. <Link to="/map">Open the 2D map</Link>.</p></div> : <div className="twin-wrap"><div ref={host} className="twin-canvas" aria-label="3D city view: drag to rotate, scroll to zoom, click a pin to open its complaint" />
      <p className="twin-help">Drag to rotate · right-drag to pan · scroll to zoom · click a pin</p>
      {sel && <div className="twin-card glass pop"><button className="icon-btn" style={{ float: 'right' }} onClick={() => setSel(null)} aria-label="Close">✕</button><code>{sel.id}</code><h4>{sel.title}</h4><div className="row gap wrap"><CatBadge c={sel.category} /><SevBadge s={sel.severity} /><StatusBadge s={sel.status} /></div><p className="small">General area: {sel.area}</p><Link className="btn sm" to={`/track/${sel.id}`}>Open complaint →</Link></div>}</div>}
  </div></Page>;
}
