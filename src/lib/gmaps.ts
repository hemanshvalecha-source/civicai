/** Google Maps helpers. Key-free by default (public embed + official Maps URLs).
 *  If VITE_GOOGLE_MAPS_API_KEY is set, the Maps Embed API is used instead, which also allows an in-app Street View. */
export const GMAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';
export type GView = 'satellite' | 'map' | 'street';
export const placeQuery = (name: string) => `${name}, Jabalpur, Madhya Pradesh`;
const ll = (lat: number, lng: number) => `${lat.toFixed(6)},${lng.toFixed(6)}`;

/** iframe src. `q` is a place name or "lat,lng". Street View in-app needs a key (and lat/lng). */
export function embedUrl(q: string, view: GView, zoom = 17, at?: { lat: number; lng: number }) {
  if (GMAPS_KEY) {
    if (view === 'street' && at) return `https://www.google.com/maps/embed/v1/streetview?key=${GMAPS_KEY}&location=${ll(at.lat, at.lng)}&fov=80`;
    return `https://www.google.com/maps/embed/v1/place?key=${GMAPS_KEY}&q=${encodeURIComponent(q)}&zoom=${zoom}&maptype=${view === 'map' ? 'roadmap' : 'satellite'}`;
  }
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=${view === 'map' ? 'm' : 'k'}&z=${zoom}&ie=UTF8&iwloc=&output=embed`;
}
/** Official Google Maps URLs (https://developers.google.com/maps/documentation/urls/get-started): no key needed. */
export const gLinks = (q: string, at?: { lat: number; lng: number }) => ({
  maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(at ? ll(at.lat, at.lng) : q)}`,
  street: at ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${ll(at.lat, at.lng)}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,
  directions: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(at ? ll(at.lat, at.lng) : q)}`,
});
