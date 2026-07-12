// KINCSJEL — shared header + tabbar (#26 unified header, #27 breadcrumb,
// #7 unified pattern). One source of truth for the top bar and bottom nav so
// every page renders them identically instead of copy-pasting markup.

import { t } from './i18n.js';

const ICONS = {
  back: '<path d="M14 5l-7 7 7 7" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  compass: '<circle cx="12" cy="12" r="8.25" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M12 6.5 14 12 12 17.5 10 12Z" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/>',
  map: '<path d="M9 4 3.5 6v14l5.5-2 6 2 5.5-2V4l-5.5 2-6-2Z" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0V4Z" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/><path d="M7 6H4.5v1.5A2.5 2.5 0 0 0 7 10M17 6h2.5v1.5A2.5 2.5 0 0 1 17 10M10 13.5V16h4v-2.5M8.5 20h7M12 16v4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  profile: '<circle cx="12" cy="9" r="3.2" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M5.5 19.5c1.2-3.4 4-5 6.5-5s5.3 1.6 6.5 5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
};
function svg(name) { return `<svg viewBox="0 0 24 24" aria-hidden="true" style="width:22px;height:22px;">${ICONS[name] || ''}</svg>`; }

// Renders the top bar into `el`. opts: { title, back (href|true), breadcrumb:[{label,href}], meta }
export function mountHeader(el, opts = {}) {
  if (!el) return;
  const backHref = opts.back === true ? 'index.html' : opts.back;
  const backBtn = backHref
    ? `<a class="topbar__back" href="${backHref}" aria-label="${t('nav.back')}" style="display:inline-flex;align-items:center;justify-content:center;width:var(--tap-min);height:var(--tap-min);margin-left:calc(var(--space-2)*-1);color:var(--parchment);text-decoration:none;">${svg('back')}</a>`
    : '';
  const crumb = (opts.breadcrumb && opts.breadcrumb.length)
    ? `<nav class="breadcrumb" aria-label="Útvonal" style="font-family:var(--font-mono);font-size:var(--text-xs);color:var(--ash);padding:0 var(--space-5) var(--space-1);">`
      + opts.breadcrumb.map((c, i) => (i ? ' <span aria-hidden="true">›</span> ' : '')
        + (c.href ? `<a href="${c.href}" style="color:var(--cipher);">${c.label}</a>` : `<span>${c.label}</span>`)).join('')
      + `</nav>`
    : '';
  el.innerHTML = `<header class="topbar">
      <div class="topbar__group" style="display:flex;align-items:center;gap:var(--space-2);">
        ${backBtn}<span class="topbar__brand">${opts.title || 'KINCSJEL'}</span>
      </div>
      <span class="topbar__meta">${opts.meta || ''}</span>
    </header>${crumb}`;
}

const TABS = [
  { key: 'palyak', href: 'palyak.html', icon: 'compass', label: 'nav.hunts' },
  { key: 'terkep', href: 'terkep.html', icon: 'map', label: 'nav.map' },
  { key: 'ranglista', href: 'ranglista.html', icon: 'trophy', label: 'nav.leaderboard' },
  { key: 'profilom', href: 'profilom.html', icon: 'profile', label: 'nav.profile' },
];
// Renders the bottom tab bar into `el`, marking `active` as current (#29 adds Profilom).
export function mountTabbar(el, active) {
  if (!el) return;
  el.outerHTML = `<nav class="tabbar" aria-label="${t('nav.main')}">` + TABS.map((tb) =>
    `<a class="tabbar__item" href="${tb.href}"${tb.key === active ? ' aria-current="page"' : ''}>${svg(tb.icon)}${t(tb.label)}</a>`
  ).join('') + `</nav>`;
}
