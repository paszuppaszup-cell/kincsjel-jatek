// KINCSJEL — shared Supabase client + data helpers (ES module).
//
// The URL and key below are PUBLIC by design: the publishable key only grants
// what Row Level Security allows (read published hunts, read answer-free clues,
// call check_answer). The correct answers live behind check_answer() and are
// never sent to the browser. Never put the service_role / secret key here.

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPABASE_URL = 'https://loqrbxiesihtedmzixvd.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Krhg6Ibgmb6ZhkIZywf-Ag_3tTgoP4R';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Curated per-theme design systems (see styles/theme-styles.css). A theme's
// `style_preset` picks one of these — admins choose from this fixed list
// rather than raw colors, so every combination stays legible and on-brand.
export const THEME_STYLES = [
  { slug: 'jelzofeny', name: 'Jelzőfény (alap)' },
  { slug: 'erdo', name: 'Erdei ösvény' },
  { slug: 'varos', name: 'Városi neon' },
  { slug: 'tenger', name: 'Tengerparti' },
  { slug: 'kripta', name: 'Ódon kripta' },
];

/* ------------------------------------------------------------------ */
/* Public reads (players)                                              */
/* ------------------------------------------------------------------ */

export async function listThemes() {
  const { data, error } = await supabase
    .from('themes').select('slug,name,sort,style_preset').order('sort');
  if (error) throw error;
  return data;
}

export async function listPublishedHunts() {
  const { data, error } = await supabase
    .from('hunts')
    .select('id,slug,title,summary,difficulty,estimated_minutes,location_label,sort,theme:themes(slug,name,style_preset)')
    .eq('status', 'published')
    .order('sort');
  if (error) throw error;
  return data;
}

export async function getPublishedHunt(slug) {
  const { data, error } = await supabase
    .from('hunts')
    .select('id,slug,title,summary,intro_legend,difficulty,estimated_minutes,location_label,theme:themes(slug,name,style_preset)')
    .eq('slug', slug).eq('status', 'published').maybeSingle();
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
export function elapsedLabel(slug) {
  const p = getProgress(slug);
  if (!p.startedAt) return '00:00';
  let s = Math.max(0, Math.floor((Date.now() - p.startedAt) / 1000));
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
export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}
export async function signOut() {
  await supabase.auth.signOut();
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
/* Theme management (admin only — name, slug, and which design system   */
/* the theme's hunts render with)                                       */
/* ------------------------------------------------------------------ */

// Full theme rows for the admin UI (id + style_preset, unlike listThemes()).
export async function listThemesAdmin() {
  const { data, error } = await supabase
    .from('themes').select('id,slug,name,sort,style_preset').order('sort');
  if (error) throw error;
  return data;
}

// Creates a new theme when `theme.id` is absent, otherwise updates it.
export async function saveTheme(theme) {
  const row = { name: theme.name, slug: theme.slug, style_preset: theme.style_preset };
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

/* ------------------------------------------------------------------ */
/* Small DOM helper                                                   */
/* ------------------------------------------------------------------ */

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
