// KINCSJEL — shared hunt map (Leaflet + CartoDB dark tiles).
//
// Used by the standalone map page (terkep.html) and the logged-in profile
// (profil.html) so both render identical brand-styled pins and popups.
// Leaflet (`L`) must already be loaded globally via its <script> tag.

import { esc } from './kincsjel.js';

const HUNGARY = [47.1625, 19.5033];

function metaLine(h) {
  const t = h.estimated_minutes
    ? (h.estimated_minutes >= 60 ? 'kb. ' + (h.estimated_minutes / 60) + ' óra' : 'kb. ' + h.estimated_minutes + ' perc')
    : null;
  return [h.location_label, t, h.difficulty].filter(Boolean).map(esc).join(' · ');
}

function popupHtml(h) {
  const cover = h.cover_url ? `<img class="kj-pop__cover" src="${esc(h.cover_url)}" alt="">` : '';
  const dir = `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`;
  return `<div>
    ${cover}
    <p class="kj-pop__title">${esc(h.title)}</p>
    <p class="kj-pop__meta">${metaLine(h)}</p>
    <div class="kj-pop__actions">
      <a class="kj-pop__btn" href="app/aktiv-vadaszat.html?hunt=${encodeURIComponent(h.slug)}">Kezdés</a>
      <a class="kj-pop__btn kj-pop__btn--ghost" href="${dir}" target="_blank" rel="noopener">Útvonal</a>
      <a class="kj-pop__btn kj-pop__btn--ghost" href="ranglista.html?hunt=${encodeURIComponent(h.slug)}">Ranglista</a>
    </div>
  </div>`;
}

// Adds a "locate me" control that drops a marker at the player's position.
function addLocateControl(map) {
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
            const ll = [pos.coords.latitude, pos.coords.longitude];
            if (userMarker) userMarker.remove();
            userMarker = L.circleMarker(ll, { radius: 7, color: '#2FA6A0', fillColor: '#2FA6A0', fillOpacity: 0.9, weight: 2 })
              .addTo(map).bindPopup('Itt vagy');
            map.setView(ll, 14);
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

// Renders the hunt map into `el`. Returns { map, locatedCount, total }.
export function renderHuntMap(el, hunts) {
  const map = L.map(el, { zoomControl: true, attributionControl: true }).setView(HUNGARY, 7);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd', maxZoom: 20,
  }).addTo(map);

  const pinIcon = L.divIcon({
    className: 'kj-pin', html: '<div class="kj-pin__dot"></div>',
    iconSize: [16, 16], iconAnchor: [8, 8], popupAnchor: [0, -10],
  });

  addLocateControl(map);

  const located = (hunts || []).filter((h) => h.lat != null && h.lng != null);
  const markers = located.map((h) => L.marker([h.lat, h.lng], { icon: pinIcon }).bindPopup(popupHtml(h)));
  markers.forEach((m) => m.addTo(map));
  if (markers.length) {
    map.fitBounds(L.featureGroup(markers).getBounds().pad(0.3), { maxZoom: 14 });
  }
  // a map created in a hidden/late-sized container needs a nudge once visible
  setTimeout(() => map.invalidateSize(), 0);
  return { map, locatedCount: located.length, total: (hunts || []).length };
}
