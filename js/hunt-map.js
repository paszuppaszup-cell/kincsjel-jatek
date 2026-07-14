// KINCSJEL — shared hunt map (Leaflet + CartoDB dark tiles).
//
// Used by the standalone map page (terkep.html) and the logged-in profile
// (palyak.html) so both render identical brand-styled pins and popups.
// Leaflet (`L`) must already be loaded globally via its <script> tag.

import { esc, haversineKm } from './kincsjel.js';

const HUNGARY = [47.1625, 19.5033];

// #64 per-theme pin colour, derived from the theme preset / custom accent.
const PRESET_COLOR = {
  jelzofeny: '#E8A23C', erdo: '#8CC152', varos: '#FF3E88', tenger: '#3FB6D6', kripta: '#C1443F',
};
function huntColor(h) {
  const sv = h.theme?.style_vars;
  if (sv && sv.accent) return sv.accent;
  return PRESET_COLOR[h.theme?.style_preset] || '#E8A23C';
}

function metaLine(h) {
  const t = h.estimated_minutes
    ? (h.estimated_minutes >= 60 ? 'kb. ' + (h.estimated_minutes / 60) + ' óra' : 'kb. ' + h.estimated_minutes + ' perc')
    : null;
  return [h.location_label, t, h.difficulty].filter(Boolean).map(esc).join(' · ');
}

function popupHtml(h, done) {
  const cover = h.cover_url ? `<img class="kj-pop__cover" src="${esc(h.cover_url)}" alt="">` : '';
  const dir = `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`;
  const doneTag = done ? '<span class="kj-pop__done">✓ Teljesítve</span>' : '';
  return `<div>
    ${cover}
    <p class="kj-pop__title">${esc(h.title)} ${doneTag}</p>
    <p class="kj-pop__meta">${metaLine(h)}</p>
    <div class="kj-pop__actions">
      <a class="kj-pop__btn" href="app/aktiv-vadaszat.html?hunt=${encodeURIComponent(h.slug)}">Kezdés</a>
      <a class="kj-pop__btn kj-pop__btn--ghost" href="${dir}" target="_blank" rel="noopener">Útvonal</a>
      <a class="kj-pop__btn kj-pop__btn--ghost" href="palya.html?hunt=${encodeURIComponent(h.slug)}">Részletek</a>
    </div>
  </div>`;
}

function pinIcon(color, done) {
  const c = done ? '#5FB488' : color;
  return L.divIcon({
    className: 'kj-pin',
    html: `<div class="kj-pin__dot" style="background:${c};box-shadow:0 0 0 3px ${c}55, 0 0 12px ${c}88;">${done ? '<span class="kj-pin__check">✓</span>' : ''}</div>`,
    iconSize: [16, 16], iconAnchor: [8, 8], popupAnchor: [0, -10],
  });
}

// #65 locate control — drops the player's marker and, if hunts are supplied,
// reports the nearest one back via onNearest(hunt, km).
function addLocateControl(map, hunts, onNearest) {
  let userMarker = null;
  const Ctrl = L.Control.extend({
    onAdd() {
      const btn = L.DomUtil.create('a', 'leaflet-bar');
      btn.href = '#'; btn.title = 'Hol vagyok?'; btn.setAttribute('role', 'button'); btn.setAttribute('aria-label', 'Hol vagyok?');
      btn.textContent = '◎';
      btn.style.cssText = 'display:flex;align-items:center;justify-content:center;width:34px;height:34px;font-size:18px;';
      L.DomEvent.on(btn, 'click', L.DomEvent.stop);
      L.DomEvent.on(btn, 'click', () => {
        if (!navigator.geolocation) return;
        btn.textContent = '…';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            btn.textContent = '◎';
            const me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            const ll = [me.lat, me.lng];
            if (userMarker) userMarker.remove();
            userMarker = L.circleMarker(ll, { radius: 7, color: '#2FA6A0', fillColor: '#2FA6A0', fillOpacity: 0.9, weight: 2 })
              .addTo(map).bindPopup('Itt vagy');
            // nearest hunt
            let best = null;
            for (const h of hunts || []) {
              if (h.lat == null) continue;
              const km = haversineKm(me, { lat: h.lat, lng: h.lng });
              if (km != null && (!best || km < best.km)) best = { h, km };
            }
            if (best && onNearest) onNearest(best.h, best.km);
            map.setView(ll, 12);
          },
          () => { btn.textContent = '◎'; },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      });
      return btn;
    },
  });
  map.addControl(new Ctrl({ position: 'topleft' }));
}

// Renders the hunt map into `el`. Options:
//   { completedSlugs: Set|Array, onNearest(hunt, km) }
// Returns { map, locatedCount, total }. Safe to call again on the same element —
// a previous map is torn down first so filters (#68) can re-render.
export function renderHuntMap(el, hunts, opts = {}) {
  if (el._kjmap) { try { el._kjmap.remove(); } catch { /* ignore */ } el._kjmap = null; }
  const done = new Set(Array.isArray(opts.completedSlugs) ? opts.completedSlugs : [...(opts.completedSlugs || [])]);

  const map = L.map(el, { zoomControl: true, attributionControl: true }).setView(HUNGARY, 7);
  el._kjmap = map;
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd', maxZoom: 20,
  }).addTo(map);

  addLocateControl(map, hunts, opts.onNearest);

  const located = (hunts || []).filter((h) => h.lat != null && h.lng != null);
  const markers = located.map((h) => {
    const m = L.marker([h.lat, h.lng], { icon: pinIcon(huntColor(h), done.has(h.slug)) }).bindPopup(popupHtml(h, done.has(h.slug)));
    // #267 toggle the emphasised state while this pin's popup is open
    m.on('popupopen', () => m.getElement()?.classList.add('is-selected'));
    m.on('popupclose', () => m.getElement()?.classList.remove('is-selected'));
    return m;
  });

  // #63 cluster when the plugin is present, otherwise a plain feature group
  const group = (typeof L.markerClusterGroup === 'function')
    ? L.markerClusterGroup({ maxClusterRadius: 45, showCoverageOnHover: false })
    : L.featureGroup();
  markers.forEach((m) => group.addLayer(m));
  map.addLayer(group);

  if (markers.length) {
    map.fitBounds(group.getBounds ? group.getBounds().pad(0.3) : L.featureGroup(markers).getBounds().pad(0.3), { maxZoom: 14 });
  }
  setTimeout(() => map.invalidateSize(), 0);
  return { map, locatedCount: located.length, total: (hunts || []).length };
}
