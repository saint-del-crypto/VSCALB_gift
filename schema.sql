-- Run once in Supabase SQL Editor. Do not run again after participants join.
create schema if not exists gift_private;
revoke all on schema gift_private from public, anon, authenticated;
create table gift_private.event (id int primary key default 1 check (id=1), drawn boolean not null default false);
insert into gift_private.event(id) values (1);
create table gift_private.entries (uid uuid primary key references auth.users(id), nickname text not null, hint text not null, gift_code text unique not null, recipient uuid unique references auth.users(id));
revoke all on all tables in schema gift_private from public, anon, authenticated;

create function public.gift_status() returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object('drawn',e.drawn,'count',(select count(*) from gift_private.entries)) from gift_private.event e where e.id=1
$$;
create function public.gift_submit(p_name text,p_hint text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); locked boolean;
begin
 if u is null then raise exception '請先登入'; end if;
 if char_length(trim(p_name)) not between 1 and 30 then raise exception '請輸入暱稱'; end if;
 if trim(p_hint) !~ '^[ㄅ-ㄩ]{1,30}$' then raise exception '請只輸入注音符號，不含空格或聲調'; end if;
 select drawn into locked from gift_private.event where id=1 for update;
 if locked then raise exception '抽籤已完成，無法修改'; end if;
 insert into gift_private.entries(uid,nickname,hint,gift_code) values(u,trim(p_name),trim(p_hint),upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))) on conflict(uid) do update set nickname=excluded.nickname,hint=excluded.hint;
 return public.gift_mine();
end $$;
create function public.gift_mine() returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null then raise exception '請先登入'; end if;
 select jsonb_build_object('nickname',a.nickname,'my_hint',a.hint,'receive_code',a.gift_code,'drawn',e.drawn,'send_hint',case when e.drawn then b.hint end,'send_code',case when e.drawn then b.gift_code end) into result from gift_private.entries a cross join gift_private.event e left join gift_private.entries b on b.uid=a.recipient where a.uid=auth.uid() and e.id=1;
 return result;
end $$;
create function public.gift_draw() returns jsonb language plpgsql security definer set search_path='' as $$
declare ids uuid[]; perm uuid[]; n int; i int; done boolean; admin_email text;
begin
 if auth.uid() is null then raise exception '請先以管理員帳號登入'; end if;
 select email into admin_email from auth.users where id=auth.uid();
 if lower(coalesce(admin_email,'')) <> 'andy85670@gmail.com' then raise exception '僅管理員可抽籤'; end if;
 select drawn into done from gift_private.event where id=1 for update;
 if done then raise exception '抽籤已完成，無法重複抽籤'; end if;
 select array_agg(uid order by uid) into ids from gift_private.entries;
 n:=coalesce(array_length(ids,1),0);
 if n<2 then raise exception '至少需要兩位參加者'; end if;
 loop
   select array_agg(v order by random()) into perm from unnest(ids) v;
   exit when not exists (select 1 from generate_subscripts(ids,1) g where ids[g]=perm[g]);
 end loop;
 -- Set all recipients in one statement to satisfy unique constraint on first draw.
 update gift_private.entries a set recipient=perm[g.i] from generate_subscripts(ids,1) g(i) where a.uid=ids[g.i];
 update gift_private.event set drawn=true where id=1;
 return jsonb_build_object('drawn',true,'count',n);
end $$;
revoke execute on function public.gift_status() from public, anon;
revoke execute on function public.gift_submit(text,text) from public, anon;
revoke execute on function public.gift_mine() from public, anon;
revoke execute on function public.gift_draw() from public, anon;
grant execute on function public.gift_status(), public.gift_submit(text,text), public.gift_mine(), public.gift_draw() to authenticated;
