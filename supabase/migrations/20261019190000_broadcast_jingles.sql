alter table public.radio_settings
  add column if not exists active_jingle_id uuid references public.radio_jingles(id) on delete set null;

alter table public.radio_settings
  add column if not exists active_jingle_started_at timestamptz;

grant select on public.radio_settings to anon, authenticated;
grant update on public.radio_settings to authenticated;
