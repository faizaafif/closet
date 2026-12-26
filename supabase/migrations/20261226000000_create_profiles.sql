-- ============================================================
-- Profiles: one public profile per user.
--
-- Supabase keeps login details (email, password) in the private
-- `auth.users` table. Other users can't and shouldn't read that,
-- so the public side of each user lives here instead.
-- ============================================================

create table public.profiles (
  -- Same id as the user's row in auth.users. Deleting the user
  -- deletes their profile too.
  id uuid primary key references auth.users (id) on delete cascade,

  -- Unique handle, e.g. @avery.styles
  -- 3–20 chars: lowercase letters, numbers, underscore, period.
  username text not null unique
    check (username ~ '^[a-z0-9_.]{3,20}$'),

  display_name text not null
    check (char_length(display_name) between 1 and 50),

  bio text check (char_length(bio) <= 160),
  avatar_url text,

  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Row Level Security: who can do what with each row.
-- With RLS on, everything is blocked unless a policy allows it.
-- ------------------------------------------------------------
alter table public.profiles enable row level security;

-- Signed-in users can see everyone's profile (the app is
-- public to members, like the feed). Logged-out visitors can't.
create policy "Profiles are visible to signed-in users"
  on public.profiles for select
  to authenticated
  using (true);

-- Users can edit only their own profile.
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert or delete policies on purpose: profiles are created
-- by the trigger below and removed when the user is deleted.

revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;

-- ------------------------------------------------------------
-- Username helpers
-- ------------------------------------------------------------

-- Turns any text (a requested username, or the part of an email
-- before @) into a valid username that isn't taken yet.
create or replace function public.generate_username(seed text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text;
  candidate text;
begin
  base := regexp_replace(lower(coalesce(seed, '')), '[^a-z0-9_.]', '', 'g');
  base := left(base, 15);
  if char_length(base) < 3 then
    base := base || 'user';
  end if;

  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    candidate := base || floor(random() * 10000)::int::text;
  end loop;

  return candidate;
end;
$$;

revoke all on function public.generate_username(text) from public, anon, authenticated;

-- Lets the sign-up form check if a username is free before the
-- account exists. Returns only true/false, never profile data.
create or replace function public.username_available(name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles where username = lower(name)
  );
$$;

revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- ------------------------------------------------------------
-- Create a profile automatically when someone signs up.
-- Reads the name and username the sign-up form sent as metadata.
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_username text;
begin
  new_username := public.generate_username(
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1))
  );

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    new_username,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), new_username), 50)
  );

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- Backfill: give accounts created before this migration a profile.
-- ------------------------------------------------------------
-- One row at a time, so each generated username sees the ones before it.
do $$
declare
  u record;
  new_username text;
begin
  for u in
    select id, email, raw_user_meta_data
    from auth.users
    where id not in (select id from public.profiles)
  loop
    new_username := public.generate_username(
      coalesce(u.raw_user_meta_data ->> 'username', split_part(u.email, '@', 1))
    );
    insert into public.profiles (id, username, display_name)
    values (
      u.id,
      new_username,
      left(coalesce(nullif(trim(u.raw_user_meta_data ->> 'name'), ''), new_username), 50)
    );
  end loop;
end;
$$;
