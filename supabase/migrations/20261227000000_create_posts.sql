-- ============================================================
-- Posts: a styling question with 1–4 photos, an occasion and tags.
-- Photos live in Supabase Storage; the post stores their paths.
-- ============================================================

create table public.posts (
  id uuid primary key default gen_random_uuid(),

  -- Who posted it. Defaults to the signed-in user, and the insert
  -- policy below makes sure nobody can post as someone else.
  author_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,

  caption text not null
    check (char_length(trim(caption)) between 1 and 500),

  -- Fixed list so Explore can filter by it later.
  -- Must match OCCASIONS in lib/posts.ts.
  occasion text not null check (occasion in (
    'everyday', 'work', 'date-night', 'party',
    'wedding-event', 'travel', 'weekend', 'other'
  )),

  -- Up to 5 tags, each 1–20 chars of lowercase letters, numbers, hyphens.
  tags text[] not null default '{}'
    check (
      cardinality(tags) <= 5
      and array_to_string(tags, ',') ~ '^([a-z0-9-]{1,20}(,[a-z0-9-]{1,20})*)?$'
    ),

  -- Storage paths like "<user id>/<random id>.webp", in display order.
  image_paths text[] not null
    check (cardinality(image_paths) between 1 and 4),

  created_at timestamptz not null default now()
);

-- The feed lists newest first; profile pages list one author's posts.
create index posts_created_at_idx on public.posts (created_at desc);
create index posts_author_id_idx on public.posts (author_id, created_at desc);

-- ------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------
alter table public.posts enable row level security;

-- Posts are public to signed-in members (master prompt §4).
create policy "Posts are visible to signed-in users"
  on public.posts for select
  to authenticated
  using (true);

-- You can only post as yourself, and only attach photos from your
-- own folder (so you can't reuse someone else's uploads).
create policy "Users can create their own posts"
  on public.posts for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and not exists (
      select 1 from unnest(image_paths) as path
      where path not like (select auth.uid())::text || '/%'
    )
  );

create policy "Users can delete their own posts"
  on public.posts for delete
  to authenticated
  using (author_id = (select auth.uid()));

-- No update policy yet: editing posts isn't part of this step.

revoke all on public.posts from anon;
grant select, insert, delete on public.posts to authenticated;

-- ============================================================
-- Storage bucket for post photos
-- ============================================================

-- Public bucket: photos load from a plain URL (fast, cacheable).
-- Max 1 MB per file; the app compresses to ~200 KB before upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 1048576, array['image/webp', 'image/jpeg']);

-- Signed-in users can upload only into a folder named after their id.
create policy "Users can upload post images to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ...and delete only their own files.
create policy "Users can delete their own post images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- No select policy on purpose: public URLs still work, but nobody can
-- list the bucket to browse everyone's files.
