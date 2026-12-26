-- ============================================================
-- Comments on posts, with one level of replies.
--   Top-level comment: parent_id is null
--   Reply:             parent_id points at a top-level comment
-- ============================================================

create table public.comments (
  id uuid primary key default gen_random_uuid(),

  post_id uuid not null
    references public.posts (id) on delete cascade,

  author_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,

  -- Deleting a comment also deletes its replies.
  parent_id uuid
    references public.comments (id) on delete cascade,

  body text not null
    check (char_length(trim(body)) between 1 and 1000),

  created_at timestamptz not null default now()
);

-- Post pages load all comments of one post, oldest first.
create index comments_post_id_idx on public.comments (post_id, created_at);
create index comments_parent_id_idx on public.comments (parent_id);

-- ------------------------------------------------------------
-- Enforce "one level of replies" in the database itself.
-- A reply must point at a top-level comment on the same post.
-- (A CHECK constraint can't look at other rows, so this is a trigger.)
-- ------------------------------------------------------------
create or replace function public.validate_comment_parent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent record;
begin
  if new.parent_id is null then
    return new;
  end if;

  select post_id, parent_id into parent
  from public.comments
  where id = new.parent_id;

  if not found then
    raise exception 'Parent comment does not exist';
  end if;
  if parent.post_id <> new.post_id then
    raise exception 'Reply must be on the same post as its parent';
  end if;
  if parent.parent_id is not null then
    raise exception 'Replies can only be one level deep';
  end if;

  return new;
end;
$$;

create trigger comments_validate_parent
  before insert or update on public.comments
  for each row execute function public.validate_comment_parent();

-- ------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------
alter table public.comments enable row level security;

create policy "Comments are visible to signed-in users"
  on public.comments for select
  to authenticated
  using (true);

create policy "Users can comment as themselves"
  on public.comments for insert
  to authenticated
  with check (author_id = (select auth.uid()));

create policy "Users can delete their own comments"
  on public.comments for delete
  to authenticated
  using (author_id = (select auth.uid()));

-- No update policy: editing comments isn't part of the MVP.

revoke all on public.comments from anon;
grant select, insert, delete on public.comments to authenticated;
