create table if not exists public.radio_music_requests (
  id uuid primary key default gen_random_uuid(),
  person_name text not null check (char_length(trim(person_name)) between 1 and 100),
  song_name text not null check (char_length(trim(song_name)) between 1 and 150),
  message text not null default '' check (char_length(message) <= 1000),
  created_at timestamptz not null default now(),
  is_read boolean not null default false
);

alter table public.radio_music_requests enable row level security;

create policy "Public can submit music requests"
on public.radio_music_requests for insert to anon, authenticated
with check (
  char_length(trim(person_name)) between 1 and 100
  and char_length(trim(song_name)) between 1 and 150
  and char_length(message) <= 1000
);

create policy "Radio admin can read music requests"
on public.radio_music_requests for select to authenticated
using ((auth.jwt() ->> 'email') = 'admin@gmail.com');

create policy "Radio admin can update music requests"
on public.radio_music_requests for update to authenticated
using ((auth.jwt() ->> 'email') = 'admin@gmail.com')
with check ((auth.jwt() ->> 'email') = 'admin@gmail.com');

create policy "Radio admin can delete music requests"
on public.radio_music_requests for delete to authenticated
using ((auth.jwt() ->> 'email') = 'admin@gmail.com');

grant insert on public.radio_music_requests to anon, authenticated;
grant select, update, delete on public.radio_music_requests to authenticated;