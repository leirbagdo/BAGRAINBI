begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique check (username ~ '^[a-z0-9_.-]{2,24}$'),
 display_name text not null check (char_length(display_name) between 1 and 40),
 bio text not null default '' check (char_length(bio)<=180),
 avatar_path text,
 cover_path text,
 visibility text not null default 'private' check (visibility in ('private','public')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.profile_settings (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 background_color text not null default '#eae8df' check (background_color ~ '^#[0-9a-fA-F]{6}$'),
 text_color text not null default '#292c26' check (text_color ~ '^#[0-9a-fA-F]{6}$'),
 accent_color text not null default '#59664c' check (accent_color ~ '^#[0-9a-fA-F]{6}$'),
 font_family text not null default 'editorial' check (font_family in ('editorial','modern','mono')),
 gallery_columns smallint not null default 3 check (gallery_columns in (2,3,4)),
 gallery_spacing smallint not null default 12 check (gallery_spacing between 0 and 40),
 spotify_url text not null default '' check (spotify_url='' or spotify_url ~ '^https://open[.]spotify[.]com/(track|album|playlist)/[A-Za-z0-9]{22}$'),
 updated_at timestamptz not null default now()
);
create table public.posts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 image_path text not null unique check (split_part(image_path,'/',1)=user_id::text),
 caption text not null default '' check (char_length(caption)<=240),
 position integer not null default 0 check (position>=0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index posts_owner_position on public.posts(user_id,position,id);
create function public.touch_updated_at() returns trigger language plpgsql set search_path='' as $$begin new.updated_at=now();return new;end;$$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.profile_settings for each row execute function public.touch_updated_at();
create trigger posts_touch before update on public.posts for each row execute function public.touch_updated_at();
alter table public.profiles enable row level security;
alter table public.profile_settings enable row level security;
alter table public.posts enable row level security;
revoke all on public.profiles,public.profile_settings,public.posts from anon;
grant select,insert,update,delete on public.profiles,public.profile_settings,public.posts to authenticated;
create policy profiles_owner on public.profiles for all to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
create policy settings_owner on public.profile_settings for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy posts_owner on public.posts for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('grain-photos','grain-photos',false,2000000,array['image/jpeg']);
create policy grain_read on storage.objects for select to authenticated using (bucket_id='grain-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy grain_insert on storage.objects for insert to authenticated with check (bucket_id='grain-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy grain_delete on storage.objects for delete to authenticated using (bucket_id='grain-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
-- Public read policies deliberately deferred until moderation and privacy checks are implemented.
commit;
