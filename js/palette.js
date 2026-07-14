// KINCSJEL — cover-image palette extraction.
//
// Reads the dominant *vibrant* colour out of a hunt's cover image and derives a
// small token set from it, so each card can tint itself to its own artwork
// (accent for icons/rules/stars, plus a matching dark surface + tile colour).
//
// Supabase storage serves the covers with `access-control-allow-origin: *`, so
// a crossOrigin="anonymous" image can be drawn to a canvas and read back.
// Results are cached in localStorage keyed by the exact URL (the admin appends
// a ?v= cache-buster on re-upload, so a new image gets a new palette).

const CACHE_KEY = (url) => 'kincsjel:palette:' + url;
const SIZE = 64; // downscale — plenty for colour statistics, cheap to read

/* ---------- colour maths ---------- */
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  const d = max - min;
  if (d) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hslToCss(h, s, l) {
  return `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(0)}%)`;
}
function hslaToCss(h, s, l, a) {
  return `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(0)}% / ${a})`;
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* ---------- extraction ---------- */
function analyse(imageData) {
  const d = imageData.data;
  // 36 hue buckets (10° each); score favours saturated, mid-lightness pixels
  const buckets = Array.from({ length: 36 }, () => ({ score: 0, h: 0, s: 0, l: 0, n: 0 }));
  let darkH = 0, darkS = 0, darkL = 0, darkN = 0;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue;
    const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);

    // collect the darker half for the surface tint
    if (l < 0.45) { darkH += h; darkS += s; darkL += l; darkN++; }

    // accent candidates: skip near-black, near-white and washed-out pixels
    if (l < 0.14 || l > 0.92 || s < 0.18) continue;
    const idx = Math.min(35, Math.floor(h / 10));
    // weight: saturation dominates, mid-lightness preferred
    const w = Math.pow(s, 1.6) * (1 - Math.abs(l - 0.55) * 1.1);
    if (w <= 0) continue;
    const b = buckets[idx];
    b.score += w; b.h += h * w; b.s += s * w; b.l += l * w; b.n += w;
  }

  const best = buckets.reduce((a, b) => (b.score > a.score ? b : a), buckets[0]);
  if (!best || best.n === 0 || best.score < 0.5) return null; // greyscale/flat image

  let h = best.h / best.n;
  let s = best.s / best.n;
  let l = best.l / best.n;

  // normalise so every accent stays legible on a dark card and reads as "vivid"
  s = clamp(Math.max(s, 0.58), 0.4, 0.92);
  l = clamp(l, 0.5, 0.66);

  // surface tint: keep the artwork's hue, force it very dark and desaturated
  const dh = darkN ? darkH / darkN : h;
  const ds = darkN ? clamp(darkS / darkN, 0.08, 0.3) : 0.2;

  return {
    accent: hslToCss(h, s, l),
    accentStrong: hslToCss(h, clamp(s + 0.06, 0, 1), clamp(l + 0.1, 0, 0.8)),
    accentDim: hslaToCss(h, s, l, 0.35),
    accentFaint: hslaToCss(h, s, l, 0.1),
    bg: hslToCss(dh, ds * 0.9, 0.07),        // card surface
    bgRaised: hslToCss(dh, ds * 0.8, 0.125), // info tiles
    hue: Math.round(h),
  };
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src = url;
  });
}

// Returns the derived palette for a cover URL, or null when it can't be read
// (no CORS, load error, or a flat/greyscale image with no usable accent).
export async function coverPalette(url) {
  if (!url) return null;
  try {
    const hit = localStorage.getItem(CACHE_KEY(url));
    if (hit) return hit === 'null' ? null : JSON.parse(hit);
  } catch { /* storage blocked — just recompute */ }

  let pal = null;
  try {
    const img = await loadImage(url);
    const c = document.createElement('canvas');
    c.width = SIZE; c.height = SIZE;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, SIZE, SIZE);
    pal = analyse(ctx.getImageData(0, 0, SIZE, SIZE));
  } catch { pal = null; }

  try { localStorage.setItem(CACHE_KEY(url), JSON.stringify(pal)); } catch { /* quota */ }
  return pal;
}

// Applies a palette to an element as CSS custom properties.
//
// It sets the card-local tokens AND re-points the theme's accent/surface tokens
// (--signal*, --void-raised) at the derived colours. Because every existing
// component inside the card already reads those tokens, the buttons, progress
// bar, stars and badges all re-tint to the artwork for free — no per-component
// overrides needed. An unreadable cover just leaves the theme colours in place.
export function applyPalette(el, pal) {
  if (!el || !pal) return;
  const set = (k, v) => el.style.setProperty(k, v);
  set('--card-accent', pal.accent);
  set('--card-accent-faint', pal.accentFaint);
  set('--card-tile', pal.bgRaised);
  // re-point the theme tokens the components already consume
  set('--signal', pal.accent);
  set('--signal-strong', pal.accentStrong);
  set('--signal-dim', pal.accentDim);
  set('--signal-faint', pal.accentFaint);
  set('--void-raised', pal.bg);
  el.dataset.tinted = '1';
}

// Convenience: extract + apply, resolving to the palette (or null).
export async function tintCard(el, url) {
  const pal = await coverPalette(url);
  applyPalette(el, pal);
  return pal;
}
