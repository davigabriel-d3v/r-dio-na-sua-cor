-- Reduce duplicate RLS evaluation while preserving public and administrator visibility.
-- Radio jingles: all rows are already public, so admin policies only need write access.
drop policy if exists "Admins manage radio jingles" on public.radio_jingles;
drop policy if exists "Radio admins can insert radio jingles" on public.radio_jingles;
drop policy if exists "Radio admins can update radio jingles" on public.radio_jingles;
drop policy if exists "Radio admins can delete radio jingles" on public.radio_jingles;
create policy "Radio admins can insert radio jingles" on public.radio_jingles for insert to authenticated with check (private.is_radio_admin());
create policy "Radio admins can update radio jingles" on public.radio_jingles for update to authenticated using (private.is_radio_admin()) with check (private.is_radio_admin());
create policy "Radio admins can delete radio jingles" on public.radio_jingles for delete to authenticated using (private.is_radio_admin());

-- Programs: public sees published rows; administrators also see drafts.
drop policy if exists "Published programs are public" on public.radio_programs;
drop policy if exists "Radio admins manage programs" on public.radio_programs;
drop policy if exists "Public and admins can read radio programs" on public.radio_programs;
drop policy if exists "Radio admins can insert radio programs" on public.radio_programs;
drop policy if exists "Radio admins can update radio programs" on public.radio_programs;
drop policy if exists "Radio admins can delete radio programs" on public.radio_programs;
create policy "Public and admins can read radio programs" on public.radio_programs for select to anon, authenticated
using (is_published = true or exists (select 1 from public.radio_admins a where a.user_id = (select auth.uid())) or lower(coalesce((select auth.jwt() ->> 'email'), '')) = 'admin@gmail.com');
create policy "Radio admins can insert radio programs" on public.radio_programs for insert to authenticated with check (private.is_radio_admin());
create policy "Radio admins can update radio programs" on public.radio_programs for update to authenticated using (private.is_radio_admin()) with check (private.is_radio_admin());
create policy "Radio admins can delete radio programs" on public.radio_programs for delete to authenticated using (private.is_radio_admin());

-- Publications: public sees active/unexpired posts; admins can see and manage all.
drop policy if exists "Authenticated admins manage radio publications" on public.radio_publications;
drop policy if exists "Public can read active unexpired radio publications" on public.radio_publications;
drop policy if exists "Public and admins can read radio publications" on public.radio_publications;
drop policy if exists "Radio admins can insert radio publications" on public.radio_publications;
drop policy if exists "Radio admins can update radio publications" on public.radio_publications;
drop policy if exists "Radio admins can delete radio publications" on public.radio_publications;
create policy "Public and admins can read radio publications" on public.radio_publications for select to anon, authenticated
using ((is_active = true and expires_at > now()) or exists (select 1 from public.radio_admins a where a.user_id = (select auth.uid())) or lower(coalesce((select auth.jwt() ->> 'email'), '')) = 'admin@gmail.com');
create policy "Radio admins can insert radio publications" on public.radio_publications for insert to authenticated
with check (exists (select 1 from public.radio_admins a where a.user_id = (select auth.uid())) or lower(coalesce((select auth.jwt() ->> 'email'), '')) = 'admin@gmail.com');
create policy "Radio admins can update radio publications" on public.radio_publications for update to authenticated
using (exists (select 1 from public.radio_admins a where a.user_id = (select auth.uid())) or lower(coalesce((select auth.jwt() ->> 'email'), '')) = 'admin@gmail.com')
with check (exists (select 1 from public.radio_admins a where a.user_id = (select auth.uid())) or lower(coalesce((select auth.jwt() ->> 'email'), '')) = 'admin@gmail.com');
create policy "Radio admins can delete radio publications" on public.radio_publications for delete to authenticated
using (exists (select 1 from public.radio_admins a where a.user_id = (select auth.uid())) or lower(coalesce((select auth.jwt() ->> 'email'), '')) = 'admin@gmail.com');

-- Settings and tracks are fully readable by the public; admin policies only need write access.
drop policy if exists "Admins can manage radio settings" on public.radio_settings;
drop policy if exists "Radio admins can insert radio settings" on public.radio_settings;
drop policy if exists "Radio admins can update radio settings" on public.radio_settings;
drop policy if exists "Radio admins can delete radio settings" on public.radio_settings;
create policy "Radio admins can insert radio settings" on public.radio_settings for insert to authenticated with check (private.is_radio_admin());
create policy "Radio admins can update radio settings" on public.radio_settings for update to authenticated using (private.is_radio_admin()) with check (private.is_radio_admin());
create policy "Radio admins can delete radio settings" on public.radio_settings for delete to authenticated using (private.is_radio_admin());

drop policy if exists "Admins can manage tracks" on public.radio_tracks;
drop policy if exists "Radio admins can insert radio tracks" on public.radio_tracks;
drop policy if exists "Radio admins can update radio tracks" on public.radio_tracks;
drop policy if exists "Radio admins can delete radio tracks" on public.radio_tracks;
create policy "Radio admins can insert radio tracks" on public.radio_tracks for insert to authenticated with check (private.is_radio_admin());
create policy "Radio admins can update radio tracks" on public.radio_tracks for update to authenticated using (private.is_radio_admin()) with check (private.is_radio_admin());
create policy "Radio admins can delete radio tracks" on public.radio_tracks for delete to authenticated using (private.is_radio_admin());

-- Sponsors and updates already have public SELECT policies that include admin visibility.
drop policy if exists "Radio admins manage sponsors" on public.radio_sponsors;
drop policy if exists "Radio admins can insert radio sponsors" on public.radio_sponsors;
drop policy if exists "Radio admins can update radio sponsors" on public.radio_sponsors;
drop policy if exists "Radio admins can delete radio sponsors" on public.radio_sponsors;
create policy "Radio admins can insert radio sponsors" on public.radio_sponsors for insert to authenticated with check (private.is_radio_admin());
create policy "Radio admins can update radio sponsors" on public.radio_sponsors for update to authenticated using (private.is_radio_admin()) with check (private.is_radio_admin());
create policy "Radio admins can delete radio sponsors" on public.radio_sponsors for delete to authenticated using (private.is_radio_admin());

drop policy if exists "Radio admins manage updates" on public.radio_updates;
drop policy if exists "Radio admins can insert radio updates" on public.radio_updates;
drop policy if exists "Radio admins can update radio updates" on public.radio_updates;
drop policy if exists "Radio admins can delete radio updates" on public.radio_updates;
create policy "Radio admins can insert radio updates" on public.radio_updates for insert to authenticated with check (private.is_radio_admin());
create policy "Radio admins can update radio updates" on public.radio_updates for update to authenticated using (private.is_radio_admin()) with check (private.is_radio_admin());
create policy "Radio admins can delete radio updates" on public.radio_updates for delete to authenticated using (private.is_radio_admin());

-- YouTube videos: one SELECT policy covers published content and admin-only drafts.
drop policy if exists "Anyone can view published YouTube videos" on public.radio_youtube_videos;
drop policy if exists "Radio admins can view all YouTube videos" on public.radio_youtube_videos;
drop policy if exists "Public and admins can read YouTube videos" on public.radio_youtube_videos;
create policy "Public and admins can read YouTube videos" on public.radio_youtube_videos for select to anon, authenticated
using (is_published = true or private.is_radio_admin());

-- Avoid per-row re-evaluation of auth context for site status updates.
drop policy if exists "Radio admins can update site status" on public.radio_site_status;
create policy "Radio admins can update site status" on public.radio_site_status for update to authenticated
using (lower(coalesce((select auth.jwt() ->> 'email'), '')) = 'admin@gmail.com' or exists (select 1 from public.radio_admins ra where ra.user_id = (select auth.uid())))
with check (lower(coalesce((select auth.jwt() ->> 'email'), '')) = 'admin@gmail.com' or exists (select 1 from public.radio_admins ra where ra.user_id = (select auth.uid())));
