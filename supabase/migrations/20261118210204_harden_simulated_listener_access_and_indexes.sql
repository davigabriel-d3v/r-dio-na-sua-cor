-- Restrict simulated listener management to administrators and index foreign keys.
drop policy if exists "Authenticated users can add simulated listeners" on public.radio_simulated_listeners;
drop policy if exists "Authenticated users can remove simulated listeners" on public.radio_simulated_listeners;
drop policy if exists "Authenticated users can view simulated listeners" on public.radio_simulated_listeners;
drop policy if exists "Radio admins can add simulated listeners" on public.radio_simulated_listeners;
drop policy if exists "Radio admins can remove simulated listeners" on public.radio_simulated_listeners;
drop policy if exists "Radio admins can view simulated listeners" on public.radio_simulated_listeners;

create policy "Radio admins can add simulated listeners"
on public.radio_simulated_listeners
for insert to authenticated
with check (private.is_radio_admin());

create policy "Radio admins can remove simulated listeners"
on public.radio_simulated_listeners
for delete to authenticated
using (private.is_radio_admin());

create policy "Radio admins can view simulated listeners"
on public.radio_simulated_listeners
for select to authenticated
using (private.is_radio_admin());

create index if not exists radio_jingles_created_by_idx on public.radio_jingles(created_by);
create index if not exists radio_publications_created_by_idx on public.radio_publications(created_by);
create index if not exists radio_settings_active_jingle_id_idx on public.radio_settings(active_jingle_id);
create index if not exists radio_settings_selected_track_id_idx on public.radio_settings(selected_track_id);
create index if not exists radio_sponsors_created_by_idx on public.radio_sponsors(created_by);
create index if not exists radio_tracks_created_by_idx on public.radio_tracks(created_by);
create index if not exists radio_tracks_section_id_idx on public.radio_tracks(section_id);
create index if not exists radio_updates_created_by_idx on public.radio_updates(created_by);
