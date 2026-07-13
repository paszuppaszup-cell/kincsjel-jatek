// KINCSJEL — service worker. Network-first (so players always get fresh
// content and live Supabase data when online), with a cached shell that keeps
// already-visited pages working offline.
// #167 bump this version string on every deploy so the activate handler purges
// the previous shell — offline visitors then pick up the new assets.
const CACHE = 'kincsjel-v2';
const SHELL = [
  './', './index.html', './palyak.html', './palya.html', './terkep.html',
  './ranglista.html', './kozosseg.html', './profilom.html', './jatekos.html',
  './ujdonsagok.html', './bekuldes.html', './adatvedelem.html', './404.html', './offline.html',
  './styles/tokens.css', './styles/components.css', './styles/theme-styles.css',
  './js/kincsjel.js', './js/ui.js', './js/hunt-map.js', './js/card-render.js',
  './js/prefs.js', './js/header.js', './js/i18n.js', './js/cache.js', './js/errlog.js',
  './js/netstatus.js', './js/tools.js', './js/authui.js',
  './app/aktiv-vadaszat.html', './app/rejtveny.html', './app/megtalaltad.html',
  './icon.svg', './manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // ignore individual failures so one missing asset can't abort install
      .then((c) => Promise.allSettled(SHELL.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // never intercept the live database/auth — always go to the network
  if (url.hostname.indexOf('supabase.co') !== -1) return;

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && (url.origin === location.origin || url.hostname.indexOf('unpkg.com') !== -1 || url.hostname.indexOf('cartocdn.com') !== -1 || url.hostname.indexOf('jsdelivr.net') !== -1)) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((c) => c || (req.mode === 'navigate' ? (caches.match('./offline.html').then((o) => o || caches.match('./index.html'))) : undefined)))
  );
});
