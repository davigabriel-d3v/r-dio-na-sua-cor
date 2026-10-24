-- Automação do vencimento do site da Rádio na Cor.
-- O status escolhido manualmente prevalece até a data de vencimento ser atualizada.
alter table public.radio_site_status
  add column if not exists automation_enabled boolean not null default true,
  add column if not exists manual_override boolean not null default false;

-- Marca alterações manuais de status e reativa a automação quando uma nova data é salva.
create or replace function public.handle_radio_site_status_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.expires_at is distinct from old.expires_at then
    new.automation_enabled := true;
    new.manual_override := false;
  elsif new.status is distinct from old.status
    and coalesce(current_setting('app.radio_expiration_job', true), '') <> 'on' then
    new.automation_enabled := false;
    new.manual_override := true;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists radio_site_status_update_automation on public.radio_site_status;
create trigger radio_site_status_update_automation
before update on public.radio_site_status
for each row execute function public.handle_radio_site_status_update();

-- Função executada pelo agendador do banco, independente de visitantes ou administradores conectados.
create or replace function public.refresh_radio_site_expiration()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform set_config('app.radio_expiration_job', 'on', true);

  update public.radio_site_status
  set status = 'vencido',
      updated_at = now()
  where id = 1
    and automation_enabled = true
    and manual_override = false
    and expires_at is not null
    and expires_at <= (now() at time zone 'America/Sao_Paulo')::date
    and status <> 'vencido';
end;
$$;

revoke all on function public.refresh_radio_site_expiration() from public, anon, authenticated;

-- Supabase disponibiliza pg_cron; executa às 00:05 no horário de Brasília (03:05 UTC).
create extension if not exists pg_cron with schema extensions;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid)
    from cron.job
    where jobname = 'radio-site-expiration-daily';

    perform cron.schedule(
      'radio-site-expiration-daily',
      '5 3 * * *',
      $job$select public.refresh_radio_site_expiration();$job$
    );
  end if;
end;
$$;
