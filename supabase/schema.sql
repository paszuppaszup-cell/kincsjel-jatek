-- KINCSJEL — Éjjeli Jel · database schema
-- Safe to keep in the public repo: contains structure, security policies and
-- functions only. NO secrets, NO clue answers (those are seeded separately and
-- never committed, and are never exposed to the browser).
--
-- Security model in one line: players (anon) read published hunts + a
-- answer-free view of clues; a SECURITY DEFINER function checks guesses
-- server-side so the correct answer never leaves the database. Only admins
-- (rows in admin_users) may write.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists themes (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  name          text not null,
  sort          int  not null default 0,
  -- which per-theme design system (styles/theme-styles.css) hunts under this
  -- theme render with — lets themes look visually distinct instead of every
  -- hunt sharing one look. Named preset acts as the base / graceful fallback.
  style_preset  text not null default 'jelzofeny'
                  check (style_preset in ('jelzofeny', 'erdo', 'varos', 'tenger', 'kripta', 'sivatag', 'jeg')),
  -- optional fully-custom look: {accent, secondary, background, corners, font}.
  -- When present it overrides the preset (see applyThemeStyle in js/kincsjel.js).
  style_vars    jsonb,
  created_at    timestamptz not null default now()
);

create table if not exists hunts (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,
  title             text not null,
  theme_id          uuid references themes(id) on delete set null,
  location_label    text,
  lat               double precision,   -- map position (null = not shown on the map)
  lng               double precision,
  cover_url         text,               -- optional cover / index image (hunt-media bucket)
  difficulty        text not null default 'Közepes'
                      check (difficulty in ('Könnyű', 'Közepes', 'Nehéz')),
  estimated_minutes int,
  summary           text,
  intro_legend      text,
  status            text not null default 'draft'
                      check (status in ('draft', 'published')),
  sort              int  not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  published_at      timestamptz
);

create table if not exists clues (
  id             uuid primary key default gen_random_uuid(),
  hunt_id        uuid not null references hunts(id) on delete cascade,
  position       int  not null,
  label          text,
  puzzle_text    text,                    -- legacy single-paragraph body (pre-blocks)
  hint_text      text,
  location_meta  text,
  answer         text,                    -- SECRET: never granted to anon. Optional — not every card is a riddle.
  -- Ordered content blocks: [{id, type: 'text'|'image'|'video'|'audio'|'puzzle', ...}]
  blocks         jsonb not null default '[]'::jsonb,
  -- Custom navigation buttons: [{id, label, target: 'next' | <position:int>}]
  buttons        jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now(),
  unique (hunt_id, position)
);

create index if not exists clues_hunt_position_idx on clues (hunt_id, position);
create index if not exists hunts_status_idx on hunts (status);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if new.status = 'published' and (old.status is distinct from 'published') then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists hunts_set_updated_at on hunts;
create trigger hunts_set_updated_at
  before update on hunts
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Admin identity
-- ---------------------------------------------------------------------------

create table if not exists admin_users (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_users where user_id = auth.uid());
$$;

-- Allowlist of e-mails that become admins on sign-up. The actual addresses are
-- seeded directly into the DB (not committed here — public repo). Anyone else
-- who registers gets a normal, powerless account. Not readable via the API.
create table if not exists admin_emails (
  email text primary key
);

-- On sign-up: create a profile + a 'register' activity event for everyone,
-- and grant admin only if the e-mail is on the allowlist.
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (user_id, email, display_name)
    values (new.id, new.email, nullif(new.raw_user_meta_data->>'display_name', ''))
    on conflict (user_id) do nothing;

  if exists (select 1 from admin_emails where lower(email) = lower(new.email)) then
    insert into admin_users (user_id) values (new.id) on conflict do nothing;
  end if;

  insert into activity_events (user_id, type, detail)
    values (new.id, 'register', new.email);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------------------------
-- Player profiles + timestamped activity log
-- ---------------------------------------------------------------------------

create table if not exists profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  email        text,
  display_name text,
  created_at   timestamptz not null default now()
);

-- Append-only log of what a signed-in player does, so the admin can review a
-- user's timestamped in-app activity. Anonymous play is not tracked.
create table if not exists activity_events (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  type        text not null,   -- register | hunt_open | clue_open | hint_used | clue_solved | answer_wrong | hunt_complete
  hunt_slug   text,
  clue_pos    int,
  detail      text,
  meta        jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists activity_user_time_idx on activity_events (user_id, created_at desc);

-- Admin overview: one row per registered user with activity stats. Gated by
-- is_admin() inside the function so non-admins get an empty set.
create or replace function admin_list_users()
returns table (user_id uuid, email text, display_name text,
               created_at timestamptz, event_count bigint, last_active timestamptz)
language sql stable security definer set search_path = public as $$
  select p.user_id, p.email, p.display_name, p.created_at,
         count(a.id) as event_count, max(a.created_at) as last_active
  from profiles p
  left join activity_events a on a.user_id = p.user_id
  where is_admin()
  group by p.user_id, p.email, p.display_name, p.created_at
  order by p.created_at desc;
$$;

-- ---------------------------------------------------------------------------
-- Leaderboard (idő / pontszám)
-- ---------------------------------------------------------------------------

-- One finalized result per player per hunt (best score kept).
create table if not exists hunt_results (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  hunt_slug       text not null,
  elapsed_seconds int,
  hints_used      int not null default 0,
  wrong_answers   int not null default 0,
  score           int not null default 0,
  completed_at    timestamptz not null default now(),
  unique (user_id, hunt_slug)
);
create index if not exists hunt_results_slug_score_idx on hunt_results (hunt_slug, score desc);

-- Writes go only through this function: it derives the score server-side (so a
-- client can't submit an arbitrary one) and keeps the player's best result.
create or replace function submit_result(p_hunt_slug text, p_elapsed int, p_hints int, p_wrong int)
returns int language plpgsql security definer set search_path = public as $$
declare v_score int;
begin
  if auth.uid() is null then return null; end if;
  v_score := greatest(0, 10000 - coalesce(p_elapsed, 0) / 2
                              - coalesce(p_hints, 0) * 400
                              - coalesce(p_wrong, 0) * 150);
  insert into hunt_results (user_id, hunt_slug, elapsed_seconds, hints_used, wrong_answers, score)
    values (auth.uid(), p_hunt_slug, p_elapsed, p_hints, p_wrong, v_score)
  on conflict (user_id, hunt_slug) do update
    set elapsed_seconds = excluded.elapsed_seconds,
        hints_used      = excluded.hints_used,
        wrong_answers   = excluded.wrong_answers,
        score           = excluded.score,
        completed_at    = now()
    where excluded.score > hunt_results.score;
  return v_score;
end;
$$;

-- Public leaderboard: display name + stats only. No e-mail, no user_id, and
-- only for published hunts. Runs as owner so it can read profiles/hunts.
create or replace view leaderboard
with (security_invoker = false) as
  select r.hunt_slug,
         h.title as hunt_title,
         coalesce(nullif(p.display_name, ''), 'Névtelen kalandozó') as player,
         r.elapsed_seconds, r.hints_used, r.wrong_answers, r.score, r.completed_at
  from hunt_results r
  join hunts h on h.slug = r.hunt_slug and h.status = 'published'
  left join profiles p on p.user_id = r.user_id;

-- ---------------------------------------------------------------------------
-- Username + community (per-hunt comments)
-- ---------------------------------------------------------------------------

-- Lets a signed-in player set/change the username shown on the leaderboard and
-- in comments (updates profiles.display_name, which the public views read).
create or replace function set_username(p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare v text;
begin
  if auth.uid() is null then return null; end if;
  v := nullif(btrim(p_name), '');
  update profiles set display_name = v where user_id = auth.uid();
  return v;
end;
$$;

create table if not exists comments (
  id         bigint generated always as identity primary key,
  hunt_slug  text not null,
  user_id    uuid not null references auth.users(id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists comments_hunt_time_idx on comments (hunt_slug, created_at desc);

-- Public read goes through this view: author display name + body only (the
-- base table, holding user_id, has no public SELECT). Published hunts only.
create or replace view hunt_comments
with (security_invoker = false) as
  select c.id, c.hunt_slug, c.user_id,
         coalesce(nullif(p.display_name, ''), 'Névtelen kalandozó') as author,
         c.body, c.created_at
  from comments c
  join hunts h on h.slug = c.hunt_slug and h.status = 'published'
  left join profiles p on p.user_id = c.user_id;

-- Per-hunt star ratings (1-5, one per player). Public average via the view.
create table if not exists hunt_ratings (
  user_id    uuid not null references auth.users(id) on delete cascade,
  hunt_slug  text not null,
  stars      int  not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, hunt_slug)
);

create or replace function rate_hunt(p_hunt_slug text, p_stars int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if p_stars < 1 or p_stars > 5 then return; end if;
  insert into hunt_ratings (user_id, hunt_slug, stars)
    values (auth.uid(), p_hunt_slug, p_stars)
  on conflict (user_id, hunt_slug) do update
    set stars = excluded.stars, updated_at = now();
end;
$$;

create or replace view hunt_rating_stats
with (security_invoker = false) as
  select hunt_slug, round(avg(stars)::numeric, 1) as avg_stars, count(*) as rating_count
  from hunt_ratings
  group by hunt_slug;

-- ---------------------------------------------------------------------------
-- Answer checking — server-side, never reveals the answer
-- ---------------------------------------------------------------------------

create or replace function check_answer(p_clue_id uuid, p_guess text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from clues
    where id = p_clue_id
      and lower(btrim(answer)) = lower(btrim(coalesce(p_guess, '')))
  );
$$;

-- ---------------------------------------------------------------------------
-- Answer-free public view of clues (only for published hunts).
-- Runs as owner (security_invoker=false) so it bypasses the clues RLS and
-- exposes exactly these columns — never `answer`.
-- ---------------------------------------------------------------------------

create or replace view public_clues
with (security_invoker = false) as
  select c.id, c.hunt_id, c.position, c.label,
         c.puzzle_text, c.hint_text, c.location_meta,
         c.blocks, c.buttons,
         (c.answer is not null and btrim(c.answer) <> '') as has_answer
  from clues c
  join hunts h on h.id = c.hunt_id
  where h.status = 'published';

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table themes       enable row level security;
alter table hunts        enable row level security;
alter table clues        enable row level security;
alter table admin_users  enable row level security;
alter table admin_emails enable row level security;
alter table profiles        enable row level security;
alter table activity_events enable row level security;
alter table hunt_results    enable row level security;
alter table comments        enable row level security;
-- admin_emails: no policies, no grants → only SECURITY DEFINER trigger reads it

-- comments: a user posts only as themselves, sees/deletes own (admins any).
-- The public read is via the hunt_comments view; the own-row SELECT policy is
-- also what lets PostgREST resolve a DELETE by id (it needs the row visible).
drop policy if exists comments_insert_own on comments;
create policy comments_insert_own on comments for insert with check (user_id = auth.uid());
drop policy if exists comments_read_own on comments;
create policy comments_read_own on comments for select using (user_id = auth.uid() or is_admin());
drop policy if exists comments_delete_own on comments;
create policy comments_delete_own on comments for delete using (user_id = auth.uid() or is_admin());

alter table hunt_ratings enable row level security;
drop policy if exists ratings_own on hunt_ratings;
create policy ratings_own on hunt_ratings for select using (user_id = auth.uid() or is_admin());

-- hunt_results: a player reads only their own rows (admins read all); the
-- public board is the `leaderboard` view. Writes go through submit_result().
drop policy if exists hunt_results_read_own on hunt_results;
create policy hunt_results_read_own on hunt_results for select
  using (user_id = auth.uid() or is_admin());

-- profiles / activity_events: a user sees only their own; admins see everyone.
drop policy if exists profiles_read on profiles;
create policy profiles_read on profiles for select
  using (user_id = auth.uid() or is_admin());

drop policy if exists activity_insert_own on activity_events;
create policy activity_insert_own on activity_events for insert
  with check (user_id = auth.uid());

drop policy if exists activity_read on activity_events;
create policy activity_read on activity_events for select
  using (user_id = auth.uid() or is_admin());

-- themes: everyone reads, only admins write
drop policy if exists themes_read on themes;
create policy themes_read on themes for select using (true);
drop policy if exists themes_admin_write on themes;
create policy themes_admin_write on themes for all
  using (is_admin()) with check (is_admin());

-- hunts: everyone reads published ones; admins read/write everything
drop policy if exists hunts_read on hunts;
create policy hunts_read on hunts for select
  using (status = 'published' or is_admin());
drop policy if exists hunts_admin_write on hunts;
create policy hunts_admin_write on hunts for all
  using (is_admin()) with check (is_admin());

-- clues base table: only admins touch it directly (players use public_clues)
drop policy if exists clues_admin_all on clues;
create policy clues_admin_all on clues for all
  using (is_admin()) with check (is_admin());

-- admin_users: an admin may see the admin list; nobody writes it from the API
drop policy if exists admin_users_read on admin_users;
create policy admin_users_read on admin_users for select using (is_admin());

-- ---------------------------------------------------------------------------
-- Grants (PostgREST connects as anon / authenticated)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

grant select on themes to anon, authenticated;
grant select on hunts  to anon, authenticated;
grant select on public_clues to anon, authenticated;

grant select on clues to authenticated;            -- gated further by RLS (is_admin)
grant insert, update, delete on themes to authenticated;
grant insert, update, delete on hunts  to authenticated;
grant insert, update, delete on clues  to authenticated;
grant select on admin_users to authenticated;
grant select on profiles to authenticated;
grant select, insert on activity_events to authenticated;
grant select on hunt_results to authenticated;
grant select on leaderboard to anon, authenticated;
grant select, insert, delete on comments to authenticated;
grant select on hunt_comments to anon, authenticated;
grant select on hunt_ratings to authenticated;
grant select on hunt_rating_stats to anon, authenticated;

-- defense in depth: players never touch the base clues table (which holds the
-- answer) — they read public_clues and guess via check_answer()
revoke all on table clues from anon;

grant execute on function is_admin()               to anon, authenticated;
grant execute on function check_answer(uuid, text) to anon, authenticated;
grant execute on function admin_list_users()       to authenticated;
grant execute on function submit_result(text, int, int, int) to authenticated;
grant execute on function set_username(text)                 to authenticated;
grant execute on function rate_hunt(text, int)               to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: hunt media (images / video / audio used inside card blocks)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('hunt-media', 'hunt-media', true)
on conflict (id) do nothing;

drop policy if exists "hunt-media public read" on storage.objects;
create policy "hunt-media public read" on storage.objects
  for select using (bucket_id = 'hunt-media');

drop policy if exists "hunt-media admin insert" on storage.objects;
create policy "hunt-media admin insert" on storage.objects
  for insert with check (bucket_id = 'hunt-media' and is_admin());

drop policy if exists "hunt-media admin update" on storage.objects;
create policy "hunt-media admin update" on storage.objects
  for update using (bucket_id = 'hunt-media' and is_admin());

drop policy if exists "hunt-media admin delete" on storage.objects;
create policy "hunt-media admin delete" on storage.objects
  for delete using (bucket_id = 'hunt-media' and is_admin());

-- refresh PostgREST schema cache
notify pgrst, 'reload schema';
