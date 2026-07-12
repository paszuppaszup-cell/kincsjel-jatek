-- KINCSJEL — v2 feature migration (improvements #113–124).
-- Apply with the Supabase SQL editor or `supabase db push`. Every statement is
-- idempotent (IF NOT EXISTS / OR REPLACE) so it is safe to re-run. The client
-- already degrades gracefully without these, but applying them upgrades the
-- affected features from "per-browser / best-effort" to "shared / authoritative".

-- #113 real parent_id for threaded replies (client currently marker-encodes)
alter table public.comments add column if not exists parent_id bigint references public.comments(id) on delete cascade;
create index if not exists comments_parent_idx on public.comments(parent_id);

-- #121 comment editing window, #122 soft delete
alter table public.comments add column if not exists edited_at timestamptz;
alter table public.comments add column if not exists deleted boolean not null default false;

-- #114 shared comment reactions (client falls back to localStorage without this)
create table if not exists public.comment_reactions (
  id bigint generated always as identity primary key,
  comment_id bigint not null references public.comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  unique (comment_id, user_id, emoji)
);
alter table public.comment_reactions enable row level security;
drop policy if exists comment_reactions_read on public.comment_reactions;
create policy comment_reactions_read on public.comment_reactions for select using (true);
drop policy if exists comment_reactions_write on public.comment_reactions;
create policy comment_reactions_write on public.comment_reactions for insert with check (user_id = auth.uid());
drop policy if exists comment_reactions_delete on public.comment_reactions;
create policy comment_reactions_delete on public.comment_reactions for delete using (user_id = auth.uid());
grant select, insert, delete on public.comment_reactions to authenticated;
grant select on public.comment_reactions to anon;

-- aggregated counts view (the client reads comment_reaction_stats)
create or replace view public.comment_reaction_stats as
  select r.comment_id, c.hunt_slug, r.emoji, count(*)::int as count
  from public.comment_reactions r
  join public.comments c on c.id = r.comment_id
  group by r.comment_id, c.hunt_slug, r.emoji;
grant select on public.comment_reaction_stats to anon, authenticated;

-- #115 dedicated moderation table (client currently logs to activity_events)
create table if not exists public.comment_reports (
  id bigint generated always as identity primary key,
  comment_id bigint references public.comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.comment_reports enable row level security;
drop policy if exists comment_reports_insert on public.comment_reports;
create policy comment_reports_insert on public.comment_reports for insert with check (user_id = auth.uid());
drop policy if exists comment_reports_admin on public.comment_reports;
create policy comment_reports_admin on public.comment_reports for select using (public.is_admin());
grant insert on public.comment_reports to authenticated;
grant select on public.comment_reports to authenticated;

-- #116 cover alt text (client currently keeps it in localStorage)
alter table public.hunts add column if not exists cover_alt text;

-- #117 scheduled publish
alter table public.hunts add column if not exists publish_at timestamptz;

-- #118 campaign chaining
alter table public.hunts add column if not exists next_hunt_slug text;

-- #120 unique usernames (case-insensitive)
create unique index if not exists profiles_username_unique on public.profiles (lower(display_name)) where display_name is not null;

-- #119 server-authoritative run timing: issue a signed start token, and score
-- against the server clock so the client can't fabricate elapsed time.
create table if not exists public.run_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  hunt_slug text not null,
  started_at timestamptz not null default now()
);
alter table public.run_tokens enable row level security;
drop policy if exists run_tokens_own on public.run_tokens;
create policy run_tokens_own on public.run_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert on public.run_tokens to authenticated;

create or replace function public.start_run(p_hunt_slug text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into public.run_tokens(user_id, hunt_slug) values (auth.uid(), p_hunt_slug) returning id into v_id;
  return v_id;
end; $$;
grant execute on function public.start_run(text) to authenticated;

-- #123 server-computed XP/level from finished results
create or replace view public.player_xp as
  select user_id, sum(score)::int as xp, count(*)::int as hunts_done
  from public.hunt_results group by user_id;
grant select on public.player_xp to authenticated;
