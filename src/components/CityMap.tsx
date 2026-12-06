import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
// @ts-ignore - ESM plugin builds without bundled types
import { MarkerClusterGroup } from 'leaflet.markercluster';
// @ts-ignore
import { HeatLayer } from 'leaflet.heat';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { CATEGORIES, Complaint, SEVERITY, STATUS } from '../lib/data';

/** Public-safe map: shows category, general area, photo and status. Never names, phones or addresses. */
export default function CityMap({ items, heat, onSelect, height = 520, center }: { items: Complaint[]; heat: boolean; onSelect?: (c: Complaint) => void; height?: number; center?: [number, number] }) {
  const el = useRef<HTMLDivElement>(null); const map = useRef<L.Map | null>(null); const layer = useRef<any>(null); const heatL = useRef<any>(null);
  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: true, scrollWheelZoom: false }).setView(center || [23.172, 79.935], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(m);
    m.on('focus', () => m.scrollWheelZoom.enable()); map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    const m = map.current; if (!m) return;
    layer.current?.remove(); heatL.current?.remove();
    const g: any = new (MarkerClusterGroup as any)({ showCoverageOnHover: false, maxClusterRadius: 45 });
    items.forEach((c) => {
      const cat = CATEGORIES[c.category];
      const icon = L.divIcon({ className: '', html: `<div class="mk ${c.status === 'resolved' ? 'res' : ''}" style="--c:${cat.color};--s:${SEVERITY[c.severity].color}"><span>${cat.icon}</span></div>`, iconSize: [34, 34], iconAnchor: [17, 34] });
      const mk = L.marker([c.lat, c.lng], { icon, title: cat.en });
      const div = document.createElement('div'); div.className = 'pop-card';
      div.innerHTML = `${c.images[0] ? `<img src="${c.images[0]}" alt="" />` : ''}<b></b><small></small><span class="badge" style="--c:${STATUS[c.status].color}">${STATUS[c.status].en}</span><a href="/track/${c.id}">Open ${c.id} →</a>`;
      (div.querySelector('b') as HTMLElement).textContent = `${cat.icon} ${cat.en}`;
      (div.querySelector('small') as HTMLElement).textContent = `General area: ${c.area} · ${SEVERITY[c.severity].en} priority`;
      mk.bindPopup(div, { maxWidth: 240 }); if (onSelect) mk.on('click', () => onSelect(c));
      g.addLayer(mk);
    });
    m.addLayer(g); layer.current = g;
    if (heat) { heatL.current = new (HeatLayer as any)(items.filter((c) => c.status !== 'resolved').map((c) => [c.lat, c.lng, SEVERITY[c.severity].rank / 4]), { radius: 35, blur: 25 }).addTo(m); }
  }, [items, heat]);
  return <div ref={el} className="map" style={{ height }} role="region" aria-label="Interactive civic issues map" tabIndex={0} />;
}
