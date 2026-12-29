-- 僅限新專案首次安裝。已存在資料時不可重新執行。
begin;
create schema gift_private;
revoke all on schema gift_private from public, anon, authenticated;
create table gift_private.events (mode text primary key check(mode in ('test','live')), drawn boolean not null default false);
insert into gift_private.events(mode) values ('test'),('live');
create table gift_private.entries (mode text not null references gift_private.events(mode), uid uuid not null references auth.users(id), nickname text not null, hint text not null, gift_code text not null, recipient uuid references auth.users(id), primary key(mode,uid), unique(mode,gift_code), unique(mode,recipient), foreign key(mode,recipient) references gift_private.entries(mode,uid));
-- 拒絕一般角色直接讀寫；安全定義者函式以擁有者權限運行並自行驗證呼叫者。
alter table gift_private.events enable row level security;
alter table gift_private.entries enable row level security;
revoke all on all tables in schema gift_private from public, anon, authenticated;
create function gift_private.check_mode(m text) returns void language plpgsql set search_path='' as $$ begin if m is null or m not in ('test','live') then raise exception '模式錯誤'; end if; end $$;
create function gift_private.check_admin() returns void language plpgsql security definer set search_path='' as $$ begin if auth.uid() is null or not exists(select 1 from auth.users where id=auth.uid() and lower(email)='andy85670@gmail.com' and email_confirmed_at is not null) then raise exception '僅限管理員'; end if; end $$;
create function public.gift_status(p_mode text) returns jsonb language plpgsql security definer set search_path='' as $$ begin perform gift_private.check_mode(p_mode); if auth.uid() is null then raise exception '請先登入'; end if; return (select jsonb_build_object('drawn',drawn,'count',(select count(*) from gift_private.entries where mode=p_mode)) from gift_private.events where mode=p_mode); end $$;
create function public.gift_mine(p_mode text) returns jsonb language plpgsql security definer set search_path='' as $$ begin perform gift_private.check_mode(p_mode); if auth.uid() is null then raise exception '請先登入'; end if; return (select jsonb_build_object('nickname',a.nickname,'my_hint',a.hint,'receive_code',a.gift_code,'drawn',e.drawn,'send_hint',case when e.drawn then b.hint end,'send_code',case when e.drawn then b.gift_code end) from gift_private.entries a join gift_private.events e on e.mode=a.mode left join gift_private.entries b on b.mode=a.mode and b.uid=a.recipient where a.uid=auth.uid() and a.mode=p_mode); end $$;
create function public.gift_submit(p_mode text,p_name text,p_hint text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); locked boolean;
begin
 perform gift_private.check_mode(p_mode); if u is null then raise exception '請先登入'; end if;
 if p_name is null or char_length(trim(p_name)) not between 1 and 30 then raise exception '請輸入暱稱'; end if;
 if p_hint is null or trim(p_hint) !~ '^[ㄅ-ㄩ]{1,30}$' then raise exception '請只輸入注音符號，不含空格或聲調'; end if;
 select drawn into locked from gift_private.events where mode=p_mode for update;
 if locked then raise exception '抽籤已完成，無法修改'; end if;
 insert into gift_private.entries(mode,uid,nickname,hint,gift_code) values(p_mode,u,trim(p_name),trim(p_hint),upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))) on conflict(mode,uid) do update set nickname=excluded.nickname,hint=excluded.hint;
 return public.gift_mine(p_mode);
end $$;
create function public.gift_draw(p_mode text) returns jsonb language plpgsql security definer set search_path='' as $$
declare ids uuid[]; perm uuid[]; n int; done boolean;
begin
 perform gift_private.check_mode(p_mode); perform gift_private.check_admin();
 select drawn into done from gift_private.events where mode=p_mode for update;
 if done then raise exception '抽籤已完成'; end if;
 select array_agg(uid order by uid) into ids from gift_private.entries where mode=p_mode;
 n:=coalesce(array_length(ids,1),0); if n<2 then raise exception '至少需要兩位參加者'; end if;
 loop select array_agg(v order by random()) into perm from unnest(ids) v; exit when not exists(select 1 from generate_subscripts(ids,1) g where ids[g]=perm[g]); end loop;
 update gift_private.entries a set recipient=perm[g.i] from generate_subscripts(ids,1) g(i) where a.mode=p_mode and a.uid=ids[g.i];
 update gift_private.events set drawn=true where mode=p_mode;
 return jsonb_build_object('drawn',true,'count',n);
end $$;
create function public.gift_reset_test() returns void language plpgsql security definer set search_path='' as $$ begin perform gift_private.check_admin(); perform 1 from gift_private.events where mode='test' for update; update gift_private.entries set recipient=null where mode='test'; delete from gift_private.entries where mode='test'; update gift_private.events set drawn=false where mode='test'; end $$;
revoke execute on all functions in schema gift_private from public, anon, authenticated;
revoke execute on function public.gift_status(text), public.gift_submit(text,text,text), public.gift_mine(text), public.gift_draw(text), public.gift_reset_test() from public, anon;
grant execute on function public.gift_status(text), public.gift_submit(text,text,text), public.gift_mine(text), public.gift_draw(text), public.gift_reset_test() to authenticated;
commit;
