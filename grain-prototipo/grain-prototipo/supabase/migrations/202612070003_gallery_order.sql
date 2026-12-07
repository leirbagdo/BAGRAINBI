begin;
create or replace function public.limit_grain_posts() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,0));
 if (select count(*) from public.posts where user_id=new.user_id)>=24 then raise exception 'post limit reached' using errcode='23514'; end if;
 return new;
end;$$;
create trigger grain_post_limit before insert on public.posts for each row execute function public.limit_grain_posts();
revoke all on function public.limit_grain_posts() from public,anon,authenticated;
create or replace function public.reorder_grain_posts(ids uuid[]) returns void language plpgsql security invoker set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'authentication required' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 if ids is null or cardinality(ids)>24 or cardinality(ids)<>(select count(*) from public.posts where user_id=uid) or cardinality(ids)<>(select count(distinct x) from unnest(ids) x) or cardinality(ids)<>(select count(*) from public.posts where user_id=uid and id=any(ids)) then raise exception 'invalid ordering' using errcode='23514';end if;
 update public.posts p set position=u.ord-1 from unnest(ids) with ordinality u(id,ord) where p.id=u.id and p.user_id=uid;
end;$$;
revoke all on function public.reorder_grain_posts(uuid[]) from public,anon;
grant execute on function public.reorder_grain_posts(uuid[]) to authenticated;
commit;