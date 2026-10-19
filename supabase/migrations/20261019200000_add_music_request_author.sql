-- Guarda o nome de quem pediu a faixa atualmente selecionada.
ALTER TABLE public.radio_settings
  ADD COLUMN IF NOT EXISTS request_author text,
  ADD COLUMN IF NOT EXISTS request_author_track_id uuid;
