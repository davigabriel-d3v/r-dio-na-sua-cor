create table if not exists public.radio_youtube_videos (
  id uuid primary key default gen_random_uuid(),
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  source_url text not null,
  title text not null check (char_length(trim(title)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists radio_youtube_videos_public_order_idx
  on public.radio_youtube_videos (is_published, sort_order, created_at desc);

alter table public.radio_youtube_videos enable row level security;

drop policy if exists "Anyone can view published YouTube videos" on public.radio_youtube_videos;
drop policy if exists "Radio admins can view all YouTube videos" on public.radio_youtube_videos;
drop policy if exists "Radio admins can add YouTube videos" on public.radio_youtube_videos;
drop policy if exists "Radio admins can edit YouTube videos" on public.radio_youtube_videos;
drop policy if exists "Radio admins can delete YouTube videos" on public.radio_youtube_videos;

create policy "Anyone can view published YouTube videos"
  on public.radio_youtube_videos for select to anon, authenticated
  using (is_published = true);

create policy "Radio admins can view all YouTube videos"
  on public.radio_youtube_videos for select to authenticated
  using (exists (select 1 from public.radio_admins a where a.user_id = auth.uid()));

create policy "Radio admins can add YouTube videos"
  on public.radio_youtube_videos for insert to authenticated
  with check (exists (select 1 from public.radio_admins a where a.user_id = auth.uid()));

create policy "Radio admins can edit YouTube videos"
  on public.radio_youtube_videos for update to authenticated
  using (exists (select 1 from public.radio_admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.radio_admins a where a.user_id = auth.uid()));

create policy "Radio admins can delete YouTube videos"
  on public.radio_youtube_videos for delete to authenticated
  using (exists (select 1 from public.radio_admins a where a.user_id = auth.uid()));

grant select on public.radio_youtube_videos to anon, authenticated;
grant insert, update, delete on public.radio_youtube_videos to authenticated;
