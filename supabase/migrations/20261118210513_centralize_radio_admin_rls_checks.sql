-- Reuse the centralized administrator predicate so Auth context is evaluated once.
drop policy if exists "Public and admins can read radio programs" on public.radio_programs;
create policy "Public and admins can read radio programs" on public.radio_programs for select to anon, authenticated
using (is_published = true or (select private.is_radio_admin()));

drop policy if exists "Public and admins can read radio publications" on public.radio_publications;
drop policy if exists "Radio admins can insert radio publications" on public.radio_publications;
drop policy if exists "Radio admins can update radio publications" on public.radio_publications;
drop policy if exists "Radio admins can delete radio publications" on public.radio_publications;
create policy "Public and admins can read radio publications" on public.radio_publications for select to anon, authenticated
using ((is_active = true and expires_at > now()) or (select private.is_radio_admin()));
create policy "Radio admins can insert radio publications" on public.radio_publications for insert to authenticated
with check ((select private.is_radio_admin()));
create policy "Radio admins can update radio publications" on public.radio_publications for update to authenticated
using ((select private.is_radio_admin())) with check ((select private.is_radio_admin()));
create policy "Radio admins can delete radio publications" on public.radio_publications for delete to authenticated
using ((select private.is_radio_admin()));

drop policy if exists "Radio admins can update site status" on public.radio_site_status;
create policy "Radio admins can update site status" on public.radio_site_status for update to authenticated
using ((select private.is_radio_admin()))
with check ((select private.is_radio_admin()));
