alter table public.radio_settings
  add column if not exists live_enabled boolean not null default false;


alter table public.radio_tracks add column if not exists sort_order integer;
update public.radio_tracks set sort_order = ranked.position from (select id, row_number() over (order by created_at desc, id) as position from public.radio_tracks) as ranked where public.radio_tracks.id = ranked.id and public.radio_tracks.sort_order is null;
alter table public.radio_tracks alter column sort_order set default 0;
