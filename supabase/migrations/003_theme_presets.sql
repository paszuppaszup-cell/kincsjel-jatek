-- KINCSJEL — widen themes.style_preset to allow the two new design presets
-- added in Wave J (#213): 'sivatag' (Sivatagi karaván) and 'jeg' (Jégvilág).
-- The live database still has the original 5-value check constraint, so
-- saving a theme with either new preset currently fails at the DB level —
-- this migration must run before those presets can actually be used.
-- Idempotent: safe to re-run.

alter table public.themes drop constraint if exists themes_style_preset_check;
alter table public.themes add constraint themes_style_preset_check
  check (style_preset in ('jelzofeny', 'erdo', 'varos', 'tenger', 'kripta', 'sivatag', 'jeg'));
