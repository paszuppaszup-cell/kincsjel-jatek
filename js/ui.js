// KINCSJEL — shared UI helpers (toast, difficulty badge, progress, share).
// Used across the customer pages so the look and behaviour stay consistent on
// both mobile and desktop.

import { esc } from './kincsjel.js';

/* ---------- toast notifications ---------- */
let toastHost = null;
export function toast(message, kind = '') {
  if (!toastHost) {
    toastHost = document.createElement('div');
    toastHost.className = 'toast-host';
    toastHost.setAttribute('role', 'status');
    toastHost.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastHost);
  }
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' toast--' + kind : '');
  el.textContent = message;
  toastHost.appendChild(el);
  // force reflow so the enter transition runs
  void el.offsetWidth;
  el.classList.add('is-in');
  const remove = () => { el.classList.remove('is-in'); setTimeout(() => el.remove(), 250); };
  setTimeout(remove, 3200);
  el.addEventListener('click', remove);
}

/* ---------- difficulty badge ---------- */
const DIFF = {
  'Könnyű': { cls: 'easy', label: 'Könnyű' },
  'Közepes': { cls: 'mid', label: 'Közepes' },
  'Nehéz': { cls: 'hard', label: 'Nehéz' },
};
export function difficultyBadge(d) {
  const info = DIFF[d] || { cls: 'mid', label: d || 'Közepes' };
  return `<span class="diff-badge diff-badge--${info.cls}"><span class="diff-badge__dot" aria-hidden="true"></span>${esc(info.label)}</span>`;
}

/* ---------- progress indicator ---------- */
// Compact dots when a hunt is short, a labelled bar when it's long.
export function progressView(solved, total, done) {
  const t = total || 0;
  if (done) return `<div class="hunt-progress is-done"><span class="hunt-progress__label">Teljesítve ✓</span></div>`;
  if (!t) return '';
  if (t <= 8) {
    const dots = Array.from({ length: t }, (_, i) =>
      `<span class="pdot ${i < solved ? 'is-on' : ''}"></span>`).join('');
    return `<div class="hunt-progress"><span class="pdots" aria-hidden="true">${dots}</span><span class="hunt-progress__label">${solved}/${t} jel</span></div>`;
  }
  const pct = Math.round((solved / t) * 100);
  return `<div class="hunt-progress">
    <span class="pbar"><span class="pbar__fill" style="width:${pct}%"></span></span>
    <span class="hunt-progress__label">${solved}/${t} jel</span>
  </div>`;
}

/* ---------- star rating (read-only display) ---------- */
export function starDisplay(avg, count) {
  if (!count) return `<span class="stars stars--empty">Még nincs értékelve</span>`;
  const full = Math.round(avg);
  const stars = Array.from({ length: 5 }, (_, i) =>
    `<span class="star ${i < full ? 'is-on' : ''}" aria-hidden="true">★</span>`).join('');
  return `<span class="stars">${stars}<span class="stars__num">${avg.toFixed(1)} (${count})</span></span>`;
}

/* ---------- share ---------- */
// Shares a hunt via the Web Share API, falling back to copying the link.
export async function shareHunt(hunt) {
  const url = new URL('app/aktiv-vadaszat.html?hunt=' + encodeURIComponent(hunt.slug), location.href).href;
  const data = { title: 'KINCSJEL — ' + (hunt.title || 'pálya'), text: `Játszd végig: ${hunt.title}`, url };
  try {
    if (navigator.share) { await navigator.share(data); return; }
    await navigator.clipboard.writeText(url);
    toast('A pálya linkje a vágólapra másolva.', 'ok');
  } catch (err) {
    if (err && err.name === 'AbortError') return; // user cancelled the share sheet
    try { await navigator.clipboard.writeText(url); toast('Link a vágólapra másolva.', 'ok'); return; }
    catch { /* clipboard blocked — fall through to a manual copy prompt */ }
    try { window.prompt('Másold ki a pálya linkjét:', url); }
    catch { toast('Link: ' + url); }
  }
}
