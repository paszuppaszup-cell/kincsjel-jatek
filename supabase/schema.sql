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
                  check (style_preset in ('jelzofeny', 'erdo', 'varos', 'tenger', 'kripta')),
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
-- admin_emails: no policies, no grants → only SECURITY DEFINER trigger reads it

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

-- defense in depth: players never touch the base clues table (which holds the
-- answer) — they read public_clues and guess via check_answer()
revoke all on table clues from anon;

grant execute on function is_admin()               to anon, authenticated;
grant execute on function check_answer(uuid, text) to anon, authenticated;
grant execute on function admin_list_users()       to authenticated;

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
