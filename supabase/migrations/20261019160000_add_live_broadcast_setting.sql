alter table public.radio_settings
  add column if not exists live_enabled boolean not null default false;
