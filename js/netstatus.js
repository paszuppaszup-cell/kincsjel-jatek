// KINCSJEL — connectivity + update banners (#142 offline, #143 SW update).
// Importing this module installs a fixed top banner that appears when the
// browser goes offline and when a new service-worker version is waiting.

function banner() {
  let el = document.getElementById('kj-net-banner');
  if (!el) {
    el = document.createElement('div');
    el.id = 'kj-net-banner';
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:300;display:none;align-items:center;justify-content:center;gap:.75rem;padding:.5rem 1rem;font-size:.85rem;font-family:var(--font-body);text-align:center;';
    document.body.appendChild(el);
  }
  return el;
}

function showOffline(on) {
  const el = banner();
  if (on) {
    el.style.display = 'flex';
    el.style.background = 'var(--danger-dim, #d2574a)';
    el.style.color = 'var(--parchment, #fff)';
    el.textContent = 'Nincs internetkapcsolat — a haladásod mentve, offline is játszhatsz.';
  } else if (el.dataset.mode !== 'update') {
    el.style.display = 'none';
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => showOffline(true));
  window.addEventListener('online', () => showOffline(false));
  if (!navigator.onLine) showOffline(true);

  // #143 surface a waiting service-worker as a refresh prompt
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) return;
      const offerUpdate = (sw) => {
        if (!sw) return;
        sw.addEventListener('statechange', () => {
          if (sw.state === 'installed' && navigator.serviceWorker.controller) {
            const el = banner();
            el.dataset.mode = 'update';
            el.style.display = 'flex';
            el.style.background = 'var(--signal, #E8A23C)';
            el.style.color = 'var(--void-deep, #0A0E16)';
            el.innerHTML = 'Új verzió érhető el. <button type="button" id="kj-reload" style="background:var(--void-deep);color:var(--signal);border:none;padding:.2rem .7rem;border-radius:4px;cursor:pointer;font-weight:600;">Frissítés</button>';
            el.querySelector('#kj-reload').addEventListener('click', () => location.reload());
          }
        });
      };
      reg.addEventListener('updatefound', () => offerUpdate(reg.installing));
    }).catch(() => {});
  }
}
