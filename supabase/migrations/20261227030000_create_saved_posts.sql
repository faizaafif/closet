-- ============================================================
-- Saved posts: a private bookmark list per user.
-- ============================================================

create table public.saved_posts (
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,

  -- If the post is deleted, it disappears from everyone's saved list.
  post_id uuid not null
    references public.posts (id) on delete cascade,

  created_at timestamptz not null default now(),

  -- Each post can be saved once per user.
  primary key (user_id, post_id)
);

-- The Saved page lists one user's saves, newest first.
create index saved_posts_user_created_idx
  on public.saved_posts (user_id, created_at desc);

-- ------------------------------------------------------------
-- RLS: saves are private. You can only see, add and remove your own.
-- ------------------------------------------------------------
alter table public.saved_posts enable row level security;

create policy "Users can see their own saves"
  on public.saved_posts for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can save posts for themselves"
  on public.saved_posts for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can remove their own saves"
  on public.saved_posts for delete
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.saved_posts from anon;
grant select, insert, delete on public.saved_posts to authenticated;
