// KINCSJEL — shared Supabase client + data helpers (ES module).
//
// The URL and key below are PUBLIC by design: the publishable key only grants
// what Row Level Security allows (read published hunts, read answer-free clues,
// call check_answer). The correct answers live behind check_answer() and are
// never sent to the browser. Never put the service_role / secret key here.

// #108 pinned to an exact version so a breaking upstream release can't silently
// change behaviour (bump deliberately, not on every page load).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';

export const SUPABASE_URL = 'https://loqrbxiesihtedmzixvd.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Krhg6Ibgmb6ZhkIZywf-Ag_3tTgoP4R';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Register the service worker once (installable PWA + offline shell). The path
// is resolved relative to this module so it works both at the site root and in
// the /app/ subfolder, and the scope covers the whole app.
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    const swUrl = new URL('../service-worker.js', import.meta.url);
    navigator.serviceWorker.register(swUrl, { scope: new URL('./', swUrl).pathname }).catch(() => {});
  } catch { /* not fatal */ }
}

// Curated per-theme design-system presets (see styles/theme-styles.css).
// A theme's `style_preset` names one of these — it renders purely from the
// CSS in theme-styles.css. Each preset also carries its base colors/corner/
// font here so the admin "custom theme" editor can use it as a starting
// point that the admin then fine-tunes.
export const THEME_STYLES = [
  { slug: 'jelzofeny', name: 'Jelzőfény (alap)', accent: '#E8A23C', secondary: '#2FA6A0', background: '#0A0E16', corners: 'lagy', font: 'serif' },
  { slug: 'erdo',      name: 'Erdei ösvény',     accent: '#8CC152', secondary: '#E0B24D', background: '#0A100A', corners: 'kerek', font: 'serif' },
  { slug: 'varos',     name: 'Városi neon',      accent: '#FF3E88', secondary: '#29E0E8', background: '#07080D', corners: 'eles',  font: 'mono' },
  { slug: 'tenger',    name: 'Tengerparti',      accent: '#3FB6D6', secondary: '#E8C15C', background: '#070D12', corners: 'lagy',  font: 'serif' },
  { slug: 'kripta',    name: 'Ódon kripta',      accent: '#C1443F', secondary: '#C9A24B', background: '#0B0808', corners: 'eles',  font: 'cinzel' },
  { slug: 'sivatag',   name: 'Sivatagi karaván', accent: '#E0A44B', secondary: '#C97B4A', background: '#0F0B05', corners: 'lagy',  font: 'serif' },
  { slug: 'jeg',       name: 'Jégvilág',         accent: '#7FD4E8', secondary: '#B9C6E0', background: '#070E13', corners: 'lagy',  font: 'serif' },
];

// Corner and heading-font vocabularies a custom theme can choose from. Kept
// as a small fixed set (rather than free CSS) so every combination stays
// legible and on-brand.
export const THEME_CORNERS = [
  { slug: 'eles',  name: 'Éles',  sm: '0px', md: '2px',  sheet: '10px' },
  { slug: 'lagy',  name: 'Lágy',  sm: '4px', md: '9px',  sheet: '26px' },
  { slug: 'kerek', name: 'Kerek', sm: '8px', md: '16px', sheet: '32px' },
];
export const THEME_FONTS = [
  { slug: 'serif',  name: 'Klasszikus (Cormorant)', family: "'Cormorant SC', serif",     transform: 'none',      tracking: '0.015em' },
  { slug: 'cinzel', name: 'Gótikus (Cinzel)',        family: "'Cinzel', serif",           transform: 'uppercase', tracking: '0.05em' },
  { slug: 'mono',   name: 'Technikai (mono)',        family: "'IBM Plex Mono', monospace", transform: 'uppercase', tracking: '0.08em' },
  { slug: 'sans',   name: 'Modern (sans)',           family: "'IBM Plex Sans', sans-serif", transform: 'none',     tracking: '0.01em' },
];

/* -------- small color math for deriving a full token set from a few picks -------- */
function hexToRgb(hex) {
  let h = String(hex || '').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6 || /[^0-9a-fA-F]/.test(h)) return { r: 0, g: 0, b: 0 };
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function toHex({ r, g, b }) {
  return '#' + [r, g, b].map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('');
}
function rgba(hex, a) { const { r, g, b } = hexToRgb(hex); return `rgba(${r}, ${g}, ${b}, ${a})`; }
function lighten(hex, amt) { const { r, g, b } = hexToRgb(hex); return toHex({ r: r + (255 - r) * amt, g: g + (255 - g) * amt, b: b + (255 - b) * amt }); }

// Turns a compact custom-theme description {accent, secondary, background,
// corners, font} into the full set of CSS custom-property overrides that
// tokens.css/components.css read. Returned as a plain prop->value map.
export function computeThemeVars(sv) {
  if (!sv || !sv.accent) return {};
  const corner = THEME_CORNERS.find((c) => c.slug === sv.corners) || THEME_CORNERS[1];
  const font = THEME_FONTS.find((f) => f.slug === sv.font) || THEME_FONTS[0];
  const bg = sv.background || '#0A0E16';
  return {
    '--signal': sv.accent,
    '--signal-strong': lighten(sv.accent, 0.18),
    '--signal-dim': rgba(sv.accent, 0.35),
    '--signal-faint': rgba(sv.accent, 0.08),
    '--cipher': sv.secondary || sv.accent,
    '--cipher-dim': rgba(sv.secondary || sv.accent, 0.35),
    '--void': lighten(bg, 0.03),
    '--void-deep': bg,
    '--void-raised': lighten(bg, 0.07),
    '--radius-sm': corner.sm,
    '--radius-md': corner.md,
    '--radius-sheet': corner.sheet,
    '--font-display': font.family,
    '--heading-transform': font.transform,
    '--heading-tracking': font.tracking,
    '--glow-signal': `0 0 22px ${rgba(sv.accent, 0.5)}`,
    '--glow-signal-soft': `0 0 14px ${rgba(sv.accent, 0.32)}`,
    '--glow-cipher': `0 0 18px ${rgba(sv.secondary || sv.accent, 0.42)}`,
  };
}

// The inline props applyThemeStyle may set — used to fully clear a previous
// theme before applying a new one, so no stale override leaks across.
const THEME_VAR_KEYS = Object.keys(computeThemeVars({ accent: '#000000' }));

// Applies a theme's look to an element: sets the preset class via data-style,
// and, if the theme has custom style_vars, layers the derived token overrides
// (plus a matching screen backdrop) inline so they win over the preset.
export function applyThemeStyle(el, theme) {
  if (!el) return;
  el.dataset.style = theme?.style_preset || 'jelzofeny';
  THEME_VAR_KEYS.forEach((k) => el.style.removeProperty(k));
  el.style.removeProperty('background');
  const sv = theme?.style_vars;
  if (sv && sv.accent) {
    const vars = computeThemeVars(sv);
    for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
    if (el.classList.contains('screen')) {
      el.style.background = `radial-gradient(120% 70% at 50% -10%, ${lighten(sv.background || '#0A0E16', 0.1)} 0%, ${sv.background || '#0A0E16'} 60%)`;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Public reads (players)                                              */
/* ------------------------------------------------------------------ */

export async function listThemes() {
  const { data, error } = await supabase
    .from('themes').select('slug,name,sort,style_preset,style_vars').order('sort');
  if (error) throw error;
  return data;
}

export async function listPublishedHunts() {
  const { data, error } = await supabase
    .from('hunts')
    .select('id,slug,title,summary,difficulty,estimated_minutes,location_label,lat,lng,cover_url,sort,theme:themes(slug,name,style_preset,style_vars)')
    .eq('status', 'published')
    .order('sort');
  if (error) throw error;
  return data;
}

export async function getPublishedHunt(slug) {
  // #139 tolerate mistyped/uppercased slugs in shared links (ILIKE = case-insensitive)
  const norm = String(slug || '').trim();
  const { data, error } = await supabase
    .from('hunts')
    .select('id,slug,title,summary,intro_legend,difficulty,estimated_minutes,location_label,lat,lng,cover_url,theme:themes(slug,name,style_preset,style_vars)')
    .ilike('slug', norm).eq('status', 'published').maybeSingle();
  if (error) throw error;
  return data;
}

export async function getPublicClues(huntId) {
  const { data, error } = await supabase
    .from('public_clues')
    .select('id,position,label,puzzle_text,hint_text,location_meta,blocks,buttons,has_answer')
    .eq('hunt_id', huntId).order('position');
  if (error) throw error;
  return data;
}

// Clue count per published hunt: { [huntId]: count }
export async function publicClueCounts() {
  const { data, error } = await supabase.from('public_clues').select('hunt_id');
  if (error) throw error;
  const out = {};
  for (const r of data) out[r.hunt_id] = (out[r.hunt_id] || 0) + 1;
  return out;
}

// Server-side answer check — never reveals the answer.
export async function checkAnswer(clueId, guess) {
  const { data, error } = await supabase.rpc('check_answer', {
    p_clue_id: clueId, p_guess: guess ?? ''
  });
  if (error) throw error;
  return data === true;
}

/* ------------------------------------------------------------------ */
/* Player progress — anonymous, stored in the browser                 */
/* ------------------------------------------------------------------ */

const PKEY = (slug) => 'kincsjel:progress:' + slug;

export function getProgress(slug) {
  try { return JSON.parse(localStorage.getItem(PKEY(slug))) || {}; }
  catch { return {}; }
}
export function saveProgress(slug, p) {
  localStorage.setItem(PKEY(slug), JSON.stringify(p));
}
export function ensureStarted(slug) {
  const p = getProgress(slug);
  if (!p.startedAt) { p.startedAt = Date.now(); saveProgress(slug, p); }
  return p;
}
export function markSolved(slug, position) {
  const p = ensureStarted(slug);
  const set = new Set(p.solved || []);
  set.add(position);
  p.solved = [...set].sort((a, b) => a - b);
  saveProgress(slug, p);
  return p;
}
export function addHint(slug) {
  const p = ensureStarted(slug);
  p.hints = (p.hints || 0) + 1;
  saveProgress(slug, p);
  return p;
}
export function addWrong(slug) {
  const p = ensureStarted(slug);
  p.wrong = (p.wrong || 0) + 1;
  saveProgress(slug, p);
  return p;
}
// Whole-run elapsed time in seconds since the hunt was first opened, minus any
// paused time (#36). If currently paused, the clock is frozen at pause start.
export function elapsedSeconds(slug) {
  const p = getProgress(slug);
  if (!p.startedAt) return 0;
  const end = p.pauseStart || Date.now();
  const paused = p.pausedMs || 0;
  return Math.max(0, Math.floor((end - p.startedAt - paused) / 1000));
}

/* ---- #36 pause / resume the run clock ---- */
export function pauseRun(slug) {
  const p = ensureStarted(slug);
  if (!p.pauseStart) { p.pauseStart = Date.now(); saveProgress(slug, p); }
  return p;
}
export function resumeRun(slug) {
  const p = getProgress(slug);
  if (p.pauseStart) { p.pausedMs = (p.pausedMs || 0) + (Date.now() - p.pauseStart); delete p.pauseStart; saveProgress(slug, p); }
  return p;
}
export function isPaused(slug) { return !!getProgress(slug).pauseStart; }

/* ---- #37 per-clue timing ---- */
export function markClueOpen(slug, pos) {
  const p = ensureStarted(slug);
  p.clueOpenAt = p.clueOpenAt || {};
  if (!p.clueOpenAt[pos]) { p.clueOpenAt[pos] = Date.now(); saveProgress(slug, p); }
  return p;
}
export function recordClueSolved(slug, pos) {
  const p = ensureStarted(slug);
  p.clueTimes = p.clueTimes || {};
  const open = (p.clueOpenAt || {})[pos];
  if (open) { p.clueTimes[pos] = Math.max(1, Math.round((Date.now() - open) / 1000)); if (p.clueOpenAt) delete p.clueOpenAt[pos]; saveProgress(slug, p); }
  return p;
}
export function clueTimes(slug) { return getProgress(slug).clueTimes || {}; }
export function slowestClue(slug) {
  const t = clueTimes(slug);
  let best = null;
  for (const k of Object.keys(t)) if (!best || t[k] > best.seconds) best = { pos: Number(k), seconds: t[k] };
  return best;
}
export function solvedCount(slug) {
  return (getProgress(slug).solved || []).length;
}
// first unsolved position given a clue count; returns count+1 if all solved
// (fallback for legacy/strictly-linear progress with no explicit pointer)
export function currentPosition(slug, total) {
  const solved = new Set(getProgress(slug).solved || []);
  for (let i = 1; i <= total; i++) if (!solved.has(i)) return i;
  return total + 1;
}
// Explicit "where the player should land next" pointer — needed because a
// card's button can jump anywhere, not just to the next position, so
// "first unsolved" is no longer a reliable guess.
export function setCurrent(slug, position) {
  const p = ensureStarted(slug);
  p.current = position;
  saveProgress(slug, p);
  return p;
}
export function getCurrent(slug, total) {
  const p = getProgress(slug);
  if (p.current) return Math.min(p.current, total);
  return currentPosition(slug, total);
}
export function markDone(slug) {
  const p = ensureStarted(slug);
  p.done = true;
  saveProgress(slug, p);
  return p;
}
export function isDone(slug) {
  return !!getProgress(slug).done;
}
// The most-recently-started hunt that isn't finished yet (for a "resume" bar),
// or null. Scans the per-hunt progress entries in localStorage.
export function lastActiveProgress() {
  let best = null;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || k.indexOf('kincsjel:progress:') !== 0) continue;
    let p; try { p = JSON.parse(localStorage.getItem(k)); } catch { continue; }
    if (!p || !p.startedAt || p.done) continue;
    const slug = k.slice('kincsjel:progress:'.length);
    if (!best || p.startedAt > best.startedAt) best = { slug, startedAt: p.startedAt };
  }
  return best;
}
export function elapsedLabel(slug) {
  const p = getProgress(slug);
  if (!p.startedAt) return '00:00';
  let s = elapsedSeconds(slug);
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  const pad = (n) => String(n).padStart(2, '0');
  return (h > 0 ? pad(h) + ':' : '') + pad(m) + ':' + pad(s);
}

/* ------------------------------------------------------------------ */
/* Auth (admin only — players never sign in)                          */
/* ------------------------------------------------------------------ */

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}
export async function signUp(email, password, displayName) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: displayName ? { data: { display_name: displayName } } : undefined,
  });
  if (error) throw error;
  return data;
}
export async function signOut() {
  await supabase.auth.signOut();
}
// #112 sign out of every device/session, not just this browser.
export async function signOutEverywhere() {
  await supabase.auth.signOut({ scope: 'global' });
}
// #101 send the built-in password-reset email; the link returns to jelszo-uj.html.
export async function requestPasswordReset(email) {
  const redirectTo = new URL('jelszo-uj.html', location.href).href;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw error;
}
// #101 set a new password (called on the recovery page after the email link).
export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}
// #105 passwordless magic-link sign-in (built-in email).
export async function signInWithMagicLink(email) {
  const emailRedirectTo = new URL('index.html', location.href).href;
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo } });
  if (error) throw error;
}
// #104 Google OAuth (requires the Google provider enabled in the Supabase dashboard).
export async function signInWithGoogle() {
  const redirectTo = new URL('index.html', location.href).href;
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
  if (error) throw error;
}

// #110 export the signed-in player's own data (results, comments, ratings, activity) as JSON.
export async function exportMyData() {
  const { data: u } = await supabase.auth.getUser();
  const user = u?.user;
  if (!user) return null;
  const out = { exported_at: new Date().toISOString(), account: { id: user.id, email: user.email } };
  const grab = async (table, sel) => { try { const { data } = await supabase.from(table).select(sel).eq('user_id', user.id); return data || []; } catch { return []; } };
  out.results = await grab('hunt_results', '*');
  out.comments = await grab('comments', 'id,hunt_slug,body,created_at');
  out.ratings = await grab('hunt_ratings', 'hunt_slug,stars');
  out.activity = await grab('activity_events', 'type,hunt_slug,clue_pos,created_at');
  return out;
}
export async function currentUser() {
  const { data } = await supabase.auth.getUser();
  return data?.user || null;
}
export async function isAdmin() {
  const { data, error } = await supabase.rpc('is_admin');
  if (error) return false;
  return data === true;
}

/* ------------------------------------------------------------------ */
/* Activity tracking (signed-in players only)                          */
/* ------------------------------------------------------------------ */

// Records one timestamped in-app event for the current user. No-op for
// anonymous visitors, and never throws — activity logging must not break play.
export async function logEvent(type, opts = {}) {
  try {
    const { data } = await supabase.auth.getUser();
    const user = data?.user;
    if (!user) return;
    await supabase.from('activity_events').insert({
      user_id: user.id,
      type,
      hunt_slug: opts.huntSlug ?? null,
      clue_pos: opts.cluePos ?? null,
      detail: opts.detail ?? null,
      meta: opts.meta ?? null,
    });
  } catch (err) {
    console.warn('logEvent failed', err);
  }
}

/* ------------------------------------------------------------------ */
/* Leaderboard (idő / pontszám)                                        */
/* ------------------------------------------------------------------ */

// Finalizes a completed run for the signed-in player. The score is computed
// server-side and only the player's best result is kept. No-op for anon.
export async function submitResult(huntSlug, elapsedSeconds, hints, wrong) {
  try {
    const { data } = await supabase.auth.getUser();
    if (!data?.user) return null;
    const { data: score, error } = await supabase.rpc('submit_result', {
      p_hunt_slug: huntSlug,
      p_elapsed: Math.max(0, Math.round(elapsedSeconds || 0)),
      p_hints: Math.max(0, Math.round(hints || 0)),
      p_wrong: Math.max(0, Math.round(wrong || 0)),
    });
    if (error) throw error;
    return score;
  } catch (err) {
    console.warn('submitResult failed', err);
    return null;
  }
}

/* ---- ratings ---- */

// Submits/updates the current player's 1-5 star rating for a hunt.
export async function rateHunt(huntSlug, stars) {
  const { data } = await supabase.auth.getUser();
  if (!data?.user) return false;
  const { error } = await supabase.rpc('rate_hunt', { p_hunt_slug: huntSlug, p_stars: stars });
  if (error) throw error;
  return true;
}

// The current player's own rating for a hunt (1-5), or null.
export async function getMyRating(huntSlug) {
  const { data } = await supabase.auth.getUser();
  if (!data?.user) return null;
  const { data: rows, error } = await supabase
    .from('hunt_ratings').select('stars').eq('hunt_slug', huntSlug).maybeSingle();
  if (error) return null;
  return rows?.stars ?? null;
}

// Average + count per hunt: { [slug]: { avg, count } }.
export async function listRatingStats() {
  const { data, error } = await supabase
    .from('hunt_rating_stats').select('hunt_slug,avg_stars,rating_count');
  if (error) throw error;
  const out = {};
  for (const r of data || []) out[r.hunt_slug] = { avg: Number(r.avg_stars), count: r.rating_count };
  return out;
}

/* ---- favourites (per browser, no login needed) ---- */

const FAV_KEY = 'kincsjel:favorites';
export function listFavorites() {
  try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch { return []; }
}
export function isFavorite(slug) { return listFavorites().includes(slug); }
export function toggleFavorite(slug) {
  const favs = new Set(listFavorites());
  favs.has(slug) ? favs.delete(slug) : favs.add(slug);
  localStorage.setItem(FAV_KEY, JSON.stringify([...favs]));
  return favs.has(slug);
}

// Hunt slugs the player has started, most recent first.
export function recentlyPlayedSlugs(limit = 6) {
  const rows = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || k.indexOf('kincsjel:progress:') !== 0) continue;
    let p; try { p = JSON.parse(localStorage.getItem(k)); } catch { continue; }
    if (!p || !p.startedAt) continue;
    rows.push({ slug: k.slice('kincsjel:progress:'.length), t: p.startedAt });
  }
  return rows.sort((a, b) => b.t - a.t).slice(0, limit).map((r) => r.slug);
}

// Public leaderboard rows, best score first. Pass a hunt slug to scope it to
// one hunt, or nothing for the combined board.
export async function getLeaderboard(huntSlug, limit = 100) {
  let q = supabase
    .from('leaderboard')
    .select('hunt_slug,hunt_title,player,elapsed_seconds,hints_used,wrong_answers,score,completed_at')
    .order('score', { ascending: false })
    .order('elapsed_seconds', { ascending: true })
    .limit(limit);
  if (huntSlug) q = q.eq('hunt_slug', huntSlug);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}

/* ------------------------------------------------------------------ */
/* Username + community (per-hunt comments)                            */
/* ------------------------------------------------------------------ */

// Sets the current player's username (shown on the leaderboard + comments).
// Returns the stored value (null if cleared). Requires a signed-in user.
export async function setUsername(name) {
  const { data, error } = await supabase.rpc('set_username', { p_name: name ?? '' });
  if (error) throw error;
  return data;
}

// A hunt's comments, newest first, with the author's display name.
export async function listComments(huntSlug) {
  const { data, error } = await supabase
    .from('hunt_comments')
    .select('id,hunt_slug,user_id,author,body,created_at')
    .eq('hunt_slug', huntSlug)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// Posts a comment as the signed-in user. Returns false if not signed in.
// #106 client-side rate limit (defence in depth; the authoritative limit
// belongs in an RLS policy, see supabase/schema.sql notes).
export async function addComment(huntSlug, body) {
  const { data } = await supabase.auth.getUser();
  const user = data?.user;
  if (!user) return false;
  const RL_KEY = 'kincsjel:lastcomment';
  const last = Number(localStorage.getItem(RL_KEY) || 0);
  if (Date.now() - last < 15000) throw new Error('Túl gyorsan írsz — várj pár másodpercet a következő hozzászólásig.');
  // no .select() → PostgREST returns minimal (the base table has no public read)
  const { error } = await supabase.from('comments')
    .insert({ hunt_slug: huntSlug, user_id: user.id, body });
  if (error) throw error;
  try { localStorage.setItem('kincsjel:lastcomment', String(Date.now())); } catch { /* ignore */ }
  return true;
}

// Deletes a comment (RLS: only the author or an admin succeeds).
export async function deleteComment(id) {
  const { error } = await supabase.from('comments').delete().eq('id', id);
  if (error) throw error;
}

/* ------------------------------------------------------------------ */
/* Admin: registered users + their activity                            */
/* ------------------------------------------------------------------ */

// One row per registered user with activity stats (admin only via RPC).
export async function adminListUsers() {
  const { data, error } = await supabase.rpc('admin_list_users');
  if (error) throw error;
  return data || [];
}

// A single user's timestamped activity, newest first (admin-gated by RLS).
export async function adminUserActivity(userId) {
  const { data, error } = await supabase
    .from('activity_events')
    .select('id,type,hunt_slug,clue_pos,detail,created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

/* ------------------------------------------------------------------ */
/* Theme management (admin only — name, slug, and which design system   */
/* the theme's hunts render with)                                       */
/* ------------------------------------------------------------------ */

// Full theme rows for the admin UI (id + style_preset + style_vars).
export async function listThemesAdmin() {
  const { data, error } = await supabase
    .from('themes').select('id,slug,name,sort,style_preset,style_vars').order('sort');
  if (error) throw error;
  return data;
}

// Creates a new theme when `theme.id` is absent, otherwise updates it.
export async function saveTheme(theme) {
  const row = {
    name: theme.name,
    slug: theme.slug,
    style_preset: theme.style_preset,
    style_vars: theme.style_vars ?? null,
  };
  if (theme.id) {
    const { error } = await supabase.from('themes').update(row).eq('id', theme.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('themes').insert({ ...row, sort: theme.sort ?? 0 });
    if (error) throw error;
  }
}

// Safe to call even if hunts use this theme — hunts.theme_id is ON DELETE SET NULL.
export async function deleteTheme(id) {
  const { error } = await supabase.from('themes').delete().eq('id', id);
  if (error) throw error;
}

/* ------------------------------------------------------------------ */
/* Media storage (admin uploads for card blocks)                      */
/* ------------------------------------------------------------------ */

const MEDIA_BUCKET = 'hunt-media';

// Uploads a file under hunt/clue/block scoped path and returns its public URL.
export async function uploadCardMedia(huntId, clueId, blockId, file) {
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${huntId}/${clueId}/${blockId}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET)
    .upload(path, file, { upsert: true, cacheControl: '3600' });
  if (error) throw error;
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

// Uploads a hunt's cover / index image and returns its public URL. A cache-
// buster is appended so a re-upload to the same path shows immediately.
export async function uploadHuntCover(huntId, file) {
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `covers/${huntId}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET)
    .upload(path, file, { upsert: true, cacheControl: '3600' });
  if (error) throw error;
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl + '?v=' + Date.now();
}

/* ------------------------------------------------------------------ */
/* Geo helpers (#65 nearest, #66 distance)                             */
/* ------------------------------------------------------------------ */

// Great-circle distance in km between two {lat,lng} points.
export function haversineKm(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const R = 6371, toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}
// Resolves the browser geolocation once (or null on denial/timeout).
export function getPosition() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
}

/* ------------------------------------------------------------------ */
/* Gamification — derived client-side from local progress + results     */
/* (#46 badges, #47 XP/levels, #49 streak, #48 weekly, #52 nemesis,     */
/*  #53 theme seals)                                                    */
/* ------------------------------------------------------------------ */

// Every hunt slug the player has finished on this device.
export function localCompletedSlugs() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || k.indexOf('kincsjel:progress:') !== 0) continue;
    let p; try { p = JSON.parse(localStorage.getItem(k)); } catch { continue; }
    if (p && p.done) out.push(k.slice('kincsjel:progress:'.length));
  }
  return out;
}

// A local XP total: 60 per solved clue across all hunts, +200 per finished hunt.
export function localXp() {
  let xp = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || k.indexOf('kincsjel:progress:') !== 0) continue;
    let p; try { p = JSON.parse(localStorage.getItem(k)); } catch { continue; }
    if (!p) continue;
    xp += (p.solved?.length || 0) * 60 + (p.done ? 200 : 0);
  }
  return xp;
}

export const LEVELS = [
  { min: 0, name: 'Kezdő nyomolvasó' },
  { min: 300, name: 'Ösvényjáró' },
  { min: 800, name: 'Jelfejtő' },
  { min: 1600, name: 'Éjjeli vadász' },
  { min: 3000, name: 'Jelmester' },
  { min: 5000, name: 'Nagymester' },
];
export function computeLevel(xp) {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].min) idx = i;
  const cur = LEVELS[idx], next = LEVELS[idx + 1] || null;
  const span = next ? next.min - cur.min : 1;
  const into = xp - cur.min;
  const pct = next ? Math.min(100, Math.round((into / span) * 100)) : 100;
  return { level: idx + 1, name: cur.name, xp, next, pct };
}

// Records that the player was active today; maintains a consecutive-day streak.
export function recordPlayDay() {
  const KEY = 'kincsjel:playdays';
  const today = new Date().toISOString().slice(0, 10);
  let days = [];
  try { days = JSON.parse(localStorage.getItem(KEY)) || []; } catch { days = []; }
  if (!days.includes(today)) { days.push(today); days = days.slice(-400); localStorage.setItem(KEY, JSON.stringify(days)); }
  return computeStreak();
}
export function computeStreak() {
  const KEY = 'kincsjel:playdays';
  let days = [];
  try { days = JSON.parse(localStorage.getItem(KEY)) || []; } catch { days = []; }
  const set = new Set(days);
  let streak = 0;
  const d = new Date();
  for (;;) {
    const iso = d.toISOString().slice(0, 10);
    if (set.has(iso)) { streak++; d.setDate(d.getDate() - 1); }
    else if (streak === 0 && iso === new Date().toISOString().slice(0, 10)) { d.setDate(d.getDate() - 1); }
    else break;
  }
  return streak;
}

// Badge catalogue + which ones the current local state has earned (#46).
export function computeBadges() {
  const done = localCompletedSlugs();
  let flawless = false, owl = false, fast = false;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || k.indexOf('kincsjel:progress:') !== 0) continue;
    let p; try { p = JSON.parse(localStorage.getItem(k)); } catch { continue; }
    if (!p || !p.done) continue;
    if ((p.wrong || 0) === 0 && (p.hints || 0) === 0) flawless = true;
    const hr = new Date(p.startedAt).getHours();
    if (hr >= 22 || hr < 5) owl = true;
  }
  const streak = computeStreak();
  return [
    { slug: 'first', icon: '🧭', name: 'Első jel', earned: done.length >= 1 },
    { slug: 'three', icon: '🗺️', name: 'Három ösvény', earned: done.length >= 3 },
    { slug: 'flawless', icon: '💎', name: 'Hibátlan', earned: flawless },
    { slug: 'owl', icon: '🦉', name: 'Éjjeli bagoly', earned: owl },
    { slug: 'streak', icon: '🔥', name: '3 napos sorozat', earned: streak >= 3 },
    { slug: 'fast', icon: '⚡', name: 'Villám', earned: fast },
  ];
}

// #48 deterministic weekly-challenge pick — rotates by ISO week, stable within a week.
export function isoWeek(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}
export function weeklyHunt(hunts) {
  if (!hunts || !hunts.length) return null;
  return hunts[isoWeek() % hunts.length];
}

// #52 nemesis — the leaderboard row one place above the given player.
export function nemesisFor(rows, playerName) {
  const i = (rows || []).findIndex((r) => r.player === playerName);
  if (i > 0) return { player: rows[i - 1].player, gap: rows[i - 1].score - rows[i].score };
  return null;
}

/* ------------------------------------------------------------------ */
/* Community extras — replies, reactions, reports (#54, #56, #58)       */
/* Built on the EXISTING schema (comments, activity_events, leaderboard) */
/* so they work without a new migration.                                */
/* ------------------------------------------------------------------ */

// Replies (#56) are encoded in comments.body with an invisible marker so no
// parent_id column is required: "↳<parentId><text>".
const REPLY_RE = /^↳(\d+|[0-9a-fA-F-]{36})([\s\S]*)$/;
export function decodeComment(body) {
  const m = REPLY_RE.exec(String(body || ''));
  return m ? { parentId: m[1], text: m[2] } : { parentId: null, text: String(body || '') };
}
export async function addReply(huntSlug, parentId, body) {
  return addComment(huntSlug, '↳' + parentId + '' + body);
}

// Reactions (#54): tries a shared table (comment_reactions) if the optional
// migration has been applied; otherwise falls back to per-browser localStorage
// so the UI still works. Returns the new "on" state.
const RX_KEY = 'kincsjel:reactions';
function localRx() { try { return JSON.parse(localStorage.getItem(RX_KEY)) || {}; } catch { return {}; } }
export async function toggleReaction(commentId, emoji) {
  const { data } = await supabase.auth.getUser();
  const user = data?.user;
  if (user) {
    try {
      const { data: existing } = await supabase.from('comment_reactions')
        .select('id').eq('comment_id', commentId).eq('user_id', user.id).eq('emoji', emoji).maybeSingle();
      if (existing !== undefined) {
        if (existing) { await supabase.from('comment_reactions').delete().eq('id', existing.id); return false; }
        await supabase.from('comment_reactions').insert({ comment_id: commentId, user_id: user.id, emoji });
        return true;
      }
    } catch { /* table absent — fall through to local */ }
  }
  const rx = localRx();
  const key = commentId + '|' + emoji;
  rx[key] = rx[key] ? 0 : 1;
  localStorage.setItem(RX_KEY, JSON.stringify(rx));
  return !!rx[key];
}
// { [commentId]: { [emoji]: count } } merged from shared table + local picks.
export async function listReactions(huntSlug) {
  const out = {};
  try {
    const { data } = await supabase.from('comment_reaction_stats')
      .select('comment_id,emoji,count').eq('hunt_slug', huntSlug);
    for (const r of data || []) { (out[r.comment_id] ||= {})[r.emoji] = r.count; }
  } catch { /* shared table absent */ }
  const rx = localRx();
  for (const key of Object.keys(rx)) {
    if (!rx[key]) continue;
    const [cid, emoji] = key.split('|');
    (out[cid] ||= {})[emoji] = (out[cid][emoji] || 0) + 1;
  }
  return out;
}

// Flags a comment for moderator review — recorded as an activity_event so it
// needs no new table; the admin moderation view reads it back (#58).
export async function reportComment(commentId, reason, huntSlug) {
  const { data } = await supabase.auth.getUser();
  if (!data?.user) return false;
  await logEvent('comment_report', { huntSlug: huntSlug ?? null, detail: reason ?? null, meta: { comment_id: commentId } });
  return true;
}

/* ------------------------------------------------------------------ */
/* Admin analytics (#77) + moderation queue (#58)                       */
/* ------------------------------------------------------------------ */

// Aggregated activity for the admin dashboard, from activity_events.
export async function adminActivityAnalytics(days = 30) {
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { data, error } = await supabase
    .from('activity_events')
    .select('type,hunt_slug,clue_pos,user_id,created_at')
    .gte('created_at', since)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// Reported comments awaiting moderation — the report events plus, when
// resolvable, the reported comment body (admin can read all comments).
export async function adminReportedComments() {
  const { data, error } = await supabase
    .from('activity_events')
    .select('id,user_id,hunt_slug,detail,meta,created_at')
    .eq('type', 'comment_report')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

/* ------------------------------------------------------------------ */
/* Completion stats (#50) — derived from the public leaderboard view,   */
/* which already holds one finished row per (hunt, player).             */
/* ------------------------------------------------------------------ */

// { [slug]: finisher_count } — how many distinct players completed each hunt.
export async function completionStats() {
  try {
    const { data, error } = await supabase.from('leaderboard').select('hunt_slug,player');
    if (error) throw error;
    const out = {};
    for (const r of data || []) out[r.hunt_slug] = (out[r.hunt_slug] || 0) + 1;
    return out;
  } catch { return {}; }
}

/* ------------------------------------------------------------------ */
/* Small DOM helper                                                   */
/* ------------------------------------------------------------------ */

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
