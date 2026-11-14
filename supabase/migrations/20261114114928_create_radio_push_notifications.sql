-- Inscrições de Web Push e histórico de envios da Rádio Assembleia.
create table if not exists public.radio_push_subscriptions (
  endpoint text primary key,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
alter table public.radio_push_subscriptions enable row level security;

create table if not exists public.radio_push_notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 100),
  body text not null check (char_length(trim(body)) between 1 and 300),
  target_url text not null default '/',
  image_url text,
  sent_count integer not null default 0,
  failed_count integer not null default 0,
  created_by uuid,
  created_at timestamptz not null default now()
);
alter table public.radio_push_notifications enable row level security;

-- Chaves VAPID geradas automaticamente pelo Edge Function e protegidas por RLS.
create table if not exists public.radio_push_config (
  id integer primary key check (id = 1),
  public_key text not null,
  private_key text not null,
  subject text not null default 'mailto:admin@gmail.com',
  created_at timestamptz not null default now()
);
alter table public.radio_push_config enable row level security;

revoke all on public.radio_push_subscriptions from anon, authenticated;
revoke all on public.radio_push_notifications from anon, authenticated;
revoke all on public.radio_push_config from anon, authenticated;
