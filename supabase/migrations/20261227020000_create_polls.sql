-- ============================================================
-- Polls: a post can have 2–4 options (e.g. "Sneakers" / "Loafers").
-- The post's caption is the poll question.
-- Each signed-in user gets one vote per poll; votes are anonymous.
-- ============================================================

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),

  post_id uuid not null
    references public.posts (id) on delete cascade,

  -- Display order. 0–3 plus the unique rule below caps a poll at 4 options.
  position smallint not null check (position between 0 and 3),

  label text not null
    check (char_length(trim(label)) between 1 and 60),

  unique (post_id, position),
  -- Lets poll_votes check that an option belongs to the right post.
  unique (id, post_id)
);

create table public.poll_votes (
  post_id uuid not null references public.posts (id) on delete cascade,
  option_id uuid not null,
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),

  -- One vote per user per poll. Changing your vote updates this row.
  primary key (post_id, user_id),

  -- The option must belong to this same post (no voting for an option
  -- from another poll). Deleting an option deletes its votes.
  foreign key (option_id, post_id)
    references public.poll_options (id, post_id) on delete cascade
);

create index poll_votes_option_id_idx on public.poll_votes (option_id);

-- ------------------------------------------------------------
-- RLS: poll options
-- ------------------------------------------------------------
alter table public.poll_options enable row level security;

create policy "Poll options are visible to signed-in users"
  on public.poll_options for select
  to authenticated
  using (true);

-- Only the post's author can add options to it.
create policy "Post authors can add poll options"
  on public.poll_options for insert
  to authenticated
  with check (
    exists (
      select 1 from public.posts
      where posts.id = poll_options.post_id
        and posts.author_id = (select auth.uid())
    )
  );

-- No update/delete: options are fixed once posted (they go when the post goes).

revoke all on public.poll_options from anon;
grant select, insert on public.poll_options to authenticated;

-- ------------------------------------------------------------
-- RLS: votes. You can only see, add, change or remove YOUR OWN vote.
-- Totals come from poll_results() below, so nobody can see who
-- voted for what.
-- ------------------------------------------------------------
alter table public.poll_votes enable row level security;

create policy "Users can see their own votes"
  on public.poll_votes for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can vote as themselves"
  on public.poll_votes for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can change their own vote"
  on public.poll_votes for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can remove their own vote"
  on public.poll_votes for delete
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.poll_votes from anon;
grant select, insert, update, delete on public.poll_votes to authenticated;

-- ------------------------------------------------------------
-- Vote totals for one poll. Runs with elevated rights (security
-- definer) so it can count everyone's votes, but only ever returns
-- totals per option — never who voted.
-- ------------------------------------------------------------
create or replace function public.poll_results(target_post_id uuid)
returns table (option_id uuid, votes bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, count(v.user_id)
  from public.poll_options o
  left join public.poll_votes v on v.option_id = o.id
  where o.post_id = target_post_id
  group by o.id;
$$;

revoke all on function public.poll_results(uuid) from public, anon;
grant execute on function public.poll_results(uuid) to authenticated;
