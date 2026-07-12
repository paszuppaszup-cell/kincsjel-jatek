// KINCSJEL — client display preferences (persisted in localStorage).
// Powers the light / outdoor / font-size controls (#10, #11, #25). Importing
// this module immediately applies the saved prefs to <html>; call the setters
// from a settings UI to change them.

const KEY = 'kincsjel:prefs';

const DEFAULTS = { mode: 'dark', fontscale: 'md' };

export function getPrefs() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return { ...DEFAULTS }; }
}

export function applyPrefs(p = getPrefs()) {
  const root = document.documentElement;
  // dark is the base (no attribute); light/outdoor are explicit overrides
  if (p.mode && p.mode !== 'dark') root.setAttribute('data-mode', p.mode);
  else root.removeAttribute('data-mode');
  if (p.fontscale && p.fontscale !== 'md') root.setAttribute('data-fontscale', p.fontscale);
  else root.removeAttribute('data-fontscale');
}

export function setPref(name, value) {
  const p = getPrefs();
  p[name] = value;
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage full/blocked */ }
  applyPrefs(p);
  return p;
}

// self-apply as early as the module evaluates
applyPrefs();
