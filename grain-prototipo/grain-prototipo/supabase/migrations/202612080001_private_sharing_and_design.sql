begin;
create table public.profile_access (
 owner_id uuid not null references public.profiles(id) on delete cascade,
 viewer_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(owner_id,viewer_id), check(owner_id<>viewer_id)
);
create index profile_access_viewer on public.profile_access(viewer_id,owner_id);
alter table public.profile_access enable row level security;
revoke all on public.profile_access from public,anon,authenticated;
grant select,insert,delete on public.profile_access to authenticated;
create policy grain_access_read on public.profile_access for select to authenticated using ((select auth.uid()) in (owner_id,viewer_id));
create policy grain_access_grant on public.profile_access for insert to authenticated with check ((select auth.uid())=owner_id);
create policy grain_access_revoke on public.profile_access for delete to authenticated using ((select auth.uid())=owner_id or (select auth.uid())=viewer_id);
create policy grain_profile_guest on public.profiles for select to authenticated using (exists(select 1 from public.profile_access a where a.owner_id=profiles.id and a.viewer_id=(select auth.uid())));
create policy grain_settings_guest on public.profile_settings for select to authenticated using (exists(select 1 from public.profile_access a where a.owner_id=profile_settings.user_id and a.viewer_id=(select auth.uid())));
create policy grain_posts_guest on public.posts for select to authenticated using (exists(select 1 from public.profile_access a where a.owner_id=posts.user_id and a.viewer_id=(select auth.uid())));
alter table public.profiles add constraint grain_avatar_owner check (avatar_path is null or avatar_path ~ ('^'||id::text||'/avatar-[0-9a-f-]{36}[.]jpg$')) not valid;
alter table public.profiles add constraint grain_cover_owner check (cover_path is null or cover_path ~ ('^'||id::text||'/cover-[0-9a-f-]{36}[.]jpg$')) not valid;
create policy grain_shared_images on storage.objects for select to authenticated using (bucket_id='grain-photos' and (exists(select 1 from public.profiles p join public.profile_access a on a.owner_id=p.id where a.viewer_id=(select auth.uid()) and (p.avatar_path=objects.name or p.cover_path=objects.name)) or exists(select 1 from public.posts p join public.profile_access a on a.owner_id=p.user_id where a.viewer_id=(select auth.uid()) and p.image_path=objects.name)));
alter table public.profile_settings add column gallery_style text not null default 'grid' check(gallery_style in ('grid','masonry','journal','editorial','polaroid','square'));
alter table public.profile_settings add column title_scale smallint not null default 100 check(title_scale between 75 and 125);
alter table public.profile_settings add column texture text not null default 'none' check(texture in ('none','paper'));
alter table public.profile_settings add column music_position text not null default 'top' check(music_position in ('top','bottom'));
create or replace function public.save_grain_profile(p jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'authentication required' using errcode='42501';end if;
 insert into public.profiles(id,username,display_name,bio) values(uid,p->>'username',p->>'name',coalesce(p->>'bio','')) on conflict(id) do update set username=excluded.username,display_name=excluded.display_name,bio=excluded.bio;
 insert into public.profile_settings(user_id,background_color,text_color,accent_color,font_family,gallery_columns,gallery_spacing,spotify_url,gallery_style,title_scale,texture,music_position)
 values(uid,p->>'background',p->>'foreground',p->>'accent',p->>'font',(p->>'columns')::smallint,coalesce((p->>'spacing')::smallint,12),coalesce(p->>'spotify',''),coalesce(p->>'galleryStyle','grid'),coalesce((p->>'titleScale')::smallint,100),coalesce(p->>'texture','none'),coalesce(p->>'musicPosition','top'))
 on conflict(user_id) do update set background_color=excluded.background_color,text_color=excluded.text_color,accent_color=excluded.accent_color,font_family=excluded.font_family,gallery_columns=excluded.gallery_columns,gallery_spacing=excluded.gallery_spacing,spotify_url=excluded.spotify_url,gallery_style=excluded.gallery_style,title_scale=excluded.title_scale,texture=excluded.texture,music_position=excluded.music_position;
end;$$;
revoke all on function public.save_grain_profile(jsonb) from public,anon;
grant execute on function public.save_grain_profile(jsonb) to authenticated;
commit;