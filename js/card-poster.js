// KINCSJEL — the poster-style hunt card.
//
// One canonical card used everywhere (Pályák rails, landing grid): a large
// cover, the title, an accented location line, a rule, the summary, a rating
// strip and a grid of icon info tiles. The card's colours come from the cover
// image via js/palette.js (see tintCard), falling back to the hunt's theme.

import { esc } from './kincsjel.js';

/* ---------- line-art icon set (matches the brand's stroke style) ---------- */
const I = {
  rune: '<polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 8v8M12 11 8.5 7.5M12 11l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  clock: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7v5.2l3.4 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  pin: '<path d="M12 21s6.5-5.4 6.5-10a6.5 6.5 0 1 0-13 0c0 4.6 6.5 10 6.5 10Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="11" r="2.4" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  bars: '<path d="M5 19v-5M12 19V8M19 19V5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  flag: '<path d="M6 21V4.5M6 5h9.5l-1.6 3.2 1.6 3.3H6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  globe: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.4 3.5 8.5S14.4 18.1 12 20.5c-2.4-2.4-3.5-5.4-3.5-8.5S9.6 5.9 12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
};
const icon = (name, cls = 'pcard__ico') =>
  `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[name] || ''}</svg>`;

function minutesLabel(m) {
  if (!m) return null;
  if (m >= 60) {
    const h = m / 60;
    return (Number.isInteger(h) ? h : String(h).replace('.', ',')) + ' óra';
  }
  return m + ' perc';
}

/* ---------- compact card (carousel / grid listings) ---------- */

const DIFF_CLASS = { 'Könnyű': 'easy', 'Közepes': 'mid', 'Nehéz': 'hard' };

const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 1 1 19.4 13Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';

function metaItem(name, value) {
  if (!value) return '';
  return `<span class="qcard__m">${icon(name, 'qcard__mico')}${esc(value)}</span>`;
}

/**
 * The compact listing card: cover with a difficulty chip and a favourite heart,
 * then title, one-line summary and a small icon meta grid.
 * Its accent (border, summary, active heart) is tinted from the cover art by
 * js/palette.js — the same mechanism that makes a red cover give a red card.
 */
export function compactCard(h, d = {}) {
  const detail = `palya.html?hunt=${encodeURIComponent(h.slug)}`;
  const initial = esc((h.title || '?').trim()[0] || '?');
  const cover = h.cover_url
    ? `<img src="${esc(h.cover_url)}" alt="${esc(h.title)} — borítókép" loading="lazy" decoding="async">`
    : `<span class="cover-mono">${initial}</span>`;

  const dc = DIFF_CLASS[h.difficulty] || 'mid';
  const chip = h.difficulty
    ? `<span class="qcard__diff qcard__diff--${dc}">${esc(h.difficulty)}</span>` : '';

  const meta = [
    metaItem('clock', minutesLabel(h.estimated_minutes)),
    metaItem('pin', d.distance ? d.distance + ' km' : h.location_label),
    metaItem('rune', d.total ? d.total + ' jel' : null),
    metaItem('globe', h.theme?.name),
  ].filter(Boolean).join('');

  return `<article class="qcard${d.featured ? ' is-featured' : ''}" data-slug="${esc(h.slug)}" data-theme="${esc(h.theme?.slug || '')}">
    <a class="qcard__cover" href="${detail}" aria-label="${esc(h.title)}">
      ${cover}
      ${chip}
    </a>
    <button class="qcard__fav${d.fav ? ' is-on' : ''}" type="button" data-fav="${esc(h.slug)}"
            aria-label="Kedvenc" aria-pressed="${!!d.fav}">${HEART}</button>
    <a class="qcard__body" href="${detail}">
      <h3 class="qcard__title">${esc(h.title)}</h3>
      ${h.summary ? `<p class="qcard__sub">${esc(h.summary)}</p>` : ''}
      <div class="qcard__meta">${meta}</div>
    </a>
  </article>`;
}

// One info tile: icon + value.
function tile(name, value, wide) {
  if (!value) return '';
  return `<div class="pcard__tile${wide ? ' pcard__tile--wide' : ''}">${icon(name)}<span>${esc(value)}</span></div>`;
}

function stars(avg, count) {
  if (!count) {
    return `<div class="pcard__rate pcard__rate--empty">${icon('rune', 'pcard__ico')}<span>Még nincs értékelve</span></div>`;
  }
  const full = Math.round(avg);
  const marks = Array.from({ length: 5 }, (_, i) =>
    `<span class="pcard__star${i < full ? ' is-on' : ''}" aria-hidden="true">★</span>`).join('');
  return `<div class="pcard__rate"><span class="pcard__stars">${marks}</span><span class="pcard__ratecount">(${count})</span></div>`;
}

/**
 * Builds the poster card markup.
 * @param {object} h  hunt row (slug, title, summary, cover_url, difficulty,
 *                    estimated_minutes, location_label, theme)
 * @param {object} d  derived display data:
 *   { total, solved, done, started, fav, recommended, rating:{avg,count},
 *     distance, finishers, progressHtml }
 */
export function posterCard(h, d = {}) {
  const detail = `palya.html?hunt=${encodeURIComponent(h.slug)}`;
  const play = `app/aktiv-vadaszat.html?hunt=${encodeURIComponent(h.slug)}`;
  const community = `kozosseg.html?hunt=${encodeURIComponent(h.slug)}`;
  const playLabel = d.done ? 'Újra' : (d.started ? 'Folytatom' : 'Játék');

  const initial = esc((h.title || '?').trim()[0] || '?');
  const coverInner = h.cover_url
    ? `<img src="${esc(h.cover_url)}" alt="${esc(h.title)} — borítókép" loading="lazy" decoding="async">`
    : `<span class="cover-mono">${initial}</span>`;

  const rec = d.recommended ? '<span class="pcard__flag">★ Ajánlott kezdés</span>' : '';
  const favOn = d.fav ? ' is-on' : '';

  const rating = d.rating || { avg: 0, count: 0 };

  const tiles = [
    tile('clock', minutesLabel(h.estimated_minutes)),
    tile('pin', d.distance ? d.distance + ' km' : (h.location_label || null)),
    tile('bars', h.difficulty),
    tile('rune', d.total ? d.total + ' jel' : null),
    tile('globe', h.theme?.name || null, true),
  ].filter(Boolean).join('');

  return `<article class="hunt-card pcard" data-slug="${esc(h.slug)}">
    <a class="pcard__cover" href="${detail}" aria-label="${esc(h.title)}">
      ${coverInner}
      ${rec}
      <button class="pcard__fav${favOn}" type="button" data-fav="${esc(h.slug)}"
              aria-label="Kedvenc" aria-pressed="${!!d.fav}" data-tip="Kedvenc">${d.fav ? '♥' : '♡'}</button>
    </a>

    <div class="pcard__body">
      <h3 class="pcard__title"><a href="${detail}">${esc(h.title)}</a></h3>

      ${h.location_label ? `<p class="pcard__sub">${icon('flag', 'pcard__ico')}<span>${esc(h.location_label)}</span></p>` : ''}
      <span class="pcard__rule" aria-hidden="true"></span>

      ${h.summary ? `<p class="pcard__desc">${esc(h.summary)}</p>` : ''}

      ${stars(rating.avg, rating.count)}

      <div class="pcard__grid">${tiles}</div>

      ${d.finishers ? `<p class="pcard__note">${d.finishers} játékos teljesítette</p>` : ''}
      ${d.progressHtml || ''}

      <div class="pcard__actions">
        <a class="btn btn--primary" href="${play}">${playLabel}</a>
        <a class="btn btn--ghost" href="${community}">Közösség</a>
        <button class="btn btn--ghost pcard__share" type="button" data-share="${esc(h.slug)}"
                aria-label="Pálya megosztása" data-tip="Megosztás">⤴</button>
      </div>
    </div>
  </article>`;
}
