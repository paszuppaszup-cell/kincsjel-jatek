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

/* ---------- difficulty badge (#180 colour + distinct shape for colourblind) ---------- */
const DIFF = {
  'Könnyű': { cls: 'easy', label: 'Könnyű', shape: '●' },
  'Közepes': { cls: 'mid', label: 'Közepes', shape: '◆' },
  'Nehéz': { cls: 'hard', label: 'Nehéz', shape: '▲' },
};
export function difficultyBadge(d) {
  const info = DIFF[d] || { cls: 'mid', label: d || 'Közepes', shape: '◆' };
  return `<span class="diff-badge diff-badge--${info.cls}"><span class="diff-badge__shape" aria-hidden="true">${info.shape}</span>${esc(info.label)}</span>`;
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

/* ---------- #237 generated rune avatar from a username hash ---------- */
function hashStr(s) { let h = 0; s = String(s || '?'); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
// Returns an inline SVG (a hexagon in a name-derived hue with the initial).
export function runeAvatar(name, size = 32) {
  const h = hashStr(name);
  const hue = h % 360;
  const initial = (String(name || '?').trim()[0] || '?').toUpperCase();
  const bg = `hsl(${hue} 45% 22%)`, fg = `hsl(${hue} 70% 68%)`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${size}" height="${size}" role="img" aria-label="${esc(name || '')}">`
    + `<polygon points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5" fill="${bg}" stroke="${fg}" stroke-width="2"/>`
    + `<text x="24" y="31" text-anchor="middle" font-family="Georgia,serif" font-size="20" fill="${fg}">${esc(initial)}</text></svg>`;
  return svg;
}

/* ---------- #144 relative time ("2 órája") ---------- */
export function timeAgo(iso) {
  const then = new Date(iso).getTime();
  if (!then) return '';
  const s = Math.round((Date.now() - then) / 1000);
  if (s < 45) return 'most';
  const m = Math.round(s / 60);
  if (m < 60) return m + ' perce';
  const h = Math.round(m / 60);
  if (h < 24) return h + ' órája';
  const d = Math.round(h / 24);
  if (d < 30) return d + ' napja';
  try { return new Date(iso).toLocaleDateString('hu-HU', { year: '2-digit', month: '2-digit', day: '2-digit' }); }
  catch { return ''; }
}

/* ---------- #20 haptic feedback (mobile) ---------- */
export function haptic(ms = 10) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch { /* unsupported */ }
}

/* ---------- #87 responsive thumbnail via Supabase image transform ---------- */
// Rewrites a public storage URL to the on-the-fly render endpoint at a target
// width. If image transforms aren't enabled, callers should keep the original
// as an onerror fallback (see the card markup). Non-storage URLs pass through.
export function thumb(url, width = 400) {
  if (!url) return url;
  try {
    if (url.includes('/storage/v1/object/public/')) {
      const base = url.split('?')[0].replace('/storage/v1/object/public/', '/storage/v1/render/image/public/');
      return base + `?width=${width}&quality=70&resize=cover`;
    }
  } catch { /* fall through */ }
  return url;
}

/* ---------- #7 spark burst (celebratory micro-animation) ---------- */
export function sparkBurst(x, y, count = 14) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let host = document.querySelector('.spark-host');
  if (!host) { host = document.createElement('div'); host.className = 'spark-host'; document.body.appendChild(host); }
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    const ang = (Math.PI * 2 * i) / count + Math.random();
    const dist = 40 + Math.random() * 60;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
    s.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
    s.style.background = i % 3 === 0 ? 'var(--cipher)' : 'var(--signal)';
    host.appendChild(s);
    setTimeout(() => s.remove(), 750);
  }
}

/* ---------- #140 confetti burst (bigger celebration than spark) ---------- */
export function confetti(count = 90) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let host = document.querySelector('.spark-host');
  if (!host) { host = document.createElement('div'); host.className = 'spark-host'; document.body.appendChild(host); }
  const colors = ['var(--signal)', 'var(--cipher)', 'var(--signal-strong)', '#EDE6D3'];
  for (let i = 0; i < count; i++) {
    const c = document.createElement('span');
    c.style.cssText = `position:absolute;top:-12px;left:${Math.random() * 100}vw;width:${6 + Math.random() * 6}px;height:${8 + Math.random() * 8}px;background:${colors[i % colors.length]};opacity:0.9;border-radius:2px;`;
    const dur = 2200 + Math.random() * 1600;
    const drift = (Math.random() - 0.5) * 240;
    c.animate([
      { transform: `translate(0,0) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${drift}px, ${window.innerHeight + 40}px) rotate(${Math.random() * 720}deg)`, opacity: 0.9 },
    ], { duration: dur, easing: 'cubic-bezier(0.3,0.6,0.5,1)' });
    host.appendChild(c);
    setTimeout(() => c.remove(), dur);
  }
}

/* ---------- #13 count-up number animation ---------- */
export function countUp(el, to, ms = 900) {
  if (!el) return;
  to = Number(to) || 0;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = to.toLocaleString('hu-HU'); return; }
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / ms);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(to * eased).toLocaleString('hu-HU');
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- #39 typo-tolerant answer check (Levenshtein) ---------- */
export function levenshtein(a, b) {
  a = String(a); b = String(b);
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[n];
}
// Returns 'exact' | 'close' | 'no' comparing a guess to the accepted answer.
export function answerCloseness(guess, answer) {
  const norm = (s) => String(s || '').trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '');
  const g = norm(guess), a = norm(answer);
  if (!g) return 'no';
  if (g === a) return 'exact';
  const tol = a.length > 8 ? 2 : 1;
  return levenshtein(g, a) <= tol ? 'close' : 'no';
}

/* ---------- #59 basic Hungarian profanity filter ---------- */
const BAD = ['fasz', 'geci', 'kurva', 'picsa', 'bazd', 'baszd', 'szar', 'buzi', 'ribanc', 'kocsog'];
export function containsProfanity(text) {
  const t = String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return BAD.some((w) => t.includes(w));
}
export function cleanProfanity(text) {
  let out = String(text || '');
  for (const w of BAD) {
    out = out.replace(new RegExp(w, 'gi'), (m) => m[0] + '*'.repeat(Math.max(1, m.length - 1)));
  }
  return out;
}

/* ---------- #57 spoiler parsing: ||hidden|| → click-to-reveal ---------- */
// Expects already-escaped text; wraps ||...|| spans. Attach one delegated
// click handler per container via bindSpoilers().
export function renderSpoilers(escaped) {
  return String(escaped).replace(/\|\|([^|]+)\|\|/g, '<span class="spoiler" role="button" tabindex="0">$1</span>');
}
export function bindSpoilers(container) {
  if (!container) return;
  container.addEventListener('click', (e) => {
    const s = e.target.closest('.spoiler');
    if (s) s.classList.toggle('is-open');
  });
}

/* ---------- #34 shareable result card (canvas → PNG data URL) ---------- */
export function resultCardImage({ title, score, timeText, rank }) {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1080;
  const g = c.getContext('2d');
  g.fillStyle = '#0A0E16'; g.fillRect(0, 0, 1080, 1080);
  const grad = g.createRadialGradient(540, 200, 60, 540, 200, 700);
  grad.addColorStop(0, 'rgba(232,162,60,0.22)'); grad.addColorStop(1, 'rgba(10,14,22,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 1080, 1080);
  g.fillStyle = '#E8A23C'; g.font = '600 44px Georgia, serif';
  g.textAlign = 'center'; g.fillText('KINCSJEL — ÉJJELI JEL', 540, 200);
  g.fillStyle = '#EDE6D3'; g.font = '600 72px Georgia, serif';
  wrapText(g, title || 'Pálya teljesítve', 540, 400, 900, 84);
  g.fillStyle = '#E8A23C'; g.font = '700 200px monospace';
  g.fillText(String(score ?? ''), 540, 720);
  g.fillStyle = '#8993A6'; g.font = '500 40px monospace';
  const line = [timeText ? '⏱ ' + timeText : '', rank ? '#' + rank + ' a ranglistán' : ''].filter(Boolean).join('    ');
  g.fillText(line, 540, 820);
  g.fillStyle = '#2FA6A0'; g.font = '500 36px monospace';
  g.fillText('paszuppaszup-cell.github.io/kincsjel-jatek', 540, 980);
  return c.toDataURL('image/png');
}
function wrapText(g, text, x, y, maxW, lh) {
  const words = String(text).split(' '); let line = ''; let yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; }
    else line = test;
  }
  g.fillText(line, x, yy);
}
