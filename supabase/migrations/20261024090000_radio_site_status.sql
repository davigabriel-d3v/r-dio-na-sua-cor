-- Status global do site: disponível para leitura pública e alteração apenas por administradores.
create table if not exists public.radio_site_status (
  id integer primary key check (id = 1),
  status text not null default 'lancado' check (status in ('lancado', 'vencido')),
  updated_at timestamptz not null default now()
);

insert into public.radio_site_status (id, status)
values (1, 'lancado')
on conflict (id) do nothing;

alter table public.radio_site_status enable row level security;

drop policy if exists "Public can read radio site status" on public.radio_site_status;
create policy "Public can read radio site status"
on public.radio_site_status for select
to anon, authenticated
using (true);

drop policy if exists "Radio admins can update site status" on public.radio_site_status;
create policy "Radio admins can update site status"
on public.radio_site_status for update
to authenticated
using (
  lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@gmail.com'
  or exists (
    select 1 from public.radio_admins ra
    where ra.user_id = auth.uid()
  )
)
with check (
  lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@gmail.com'
  or exists (
    select 1 from public.radio_admins ra
    where ra.user_id = auth.uid()
  )
);

grant select on public.radio_site_status to anon, authenticated;
grant update on public.radio_site_status to authenticated;

-- Informações usadas pela seção Renovação do painel administrativo.
alter table public.radio_site_status add column if not exists expires_at date;
alter table public.radio_site_status add column if not exists renewal_url text not null default 'https://pay.lowify.com.br/checkout?product_id=VxjFnE';
