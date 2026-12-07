begin;
create or replace function public.save_grain_profile(p jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare uid uuid := auth.uid();
begin
 if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
 insert into public.profiles(id,username,display_name,bio) values(uid,p->>'username',p->>'name',coalesce(p->>'bio',''))
 on conflict(id) do update set username=excluded.username,display_name=excluded.display_name,bio=excluded.bio;
 insert into public.profile_settings(user_id,background_color,text_color,accent_color,font_family,gallery_columns,gallery_spacing,spotify_url)
 values(uid,p->>'background',p->>'foreground',p->>'accent',p->>'font',(p->>'columns')::smallint,coalesce((p->>'spacing')::smallint,12),coalesce(p->>'spotify',''))
 on conflict(user_id) do update set background_color=excluded.background_color,text_color=excluded.text_color,accent_color=excluded.accent_color,font_family=excluded.font_family,gallery_columns=excluded.gallery_columns,gallery_spacing=excluded.gallery_spacing,spotify_url=excluded.spotify_url;
end;$$;
revoke all on function public.save_grain_profile(jsonb) from public,anon;
grant execute on function public.save_grain_profile(jsonb) to authenticated;
commit;