alter table public.radio_settings
  add column if not exists youtube_video_url text;
