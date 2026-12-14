-- 해찰마루 회원 등급: 일반(user) < 운영진(staff) < 마스터(master)
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 Run 하면 돼요. (한 번만)
-- 맨 아래 "처음 마스터 지정" 줄의 이메일을 본인 이메일로 바꾼 뒤 실행하세요.

------------------------------------------------------------
-- 1. 등급 칸 추가 (기존 회원은 모두 일반)
------------------------------------------------------------
alter table public.profiles
  add column role text not null default 'user'
  check (role in ('user', 'staff', 'master'));

-- 등급은 본인이 바꿀 수 없어요: profiles 수정 권한은 nickname 칸뿐이에요 (0001 참고)

------------------------------------------------------------
-- 2. 등급 확인 함수
------------------------------------------------------------
create function public.role_rank(r text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case r when 'master' then 3 when 'staff' then 2 when 'user' then 1 else 0 end;
$$;

-- 로그인한 내가 min 등급 이상인지
create function public.has_role(min text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select public.role_rank(p.role) >= public.role_rank(min)
       from public.profiles p where p.id = auth.uid()),
    false);
$$;

------------------------------------------------------------
-- 3. 등급 바꾸기 (마스터만)
------------------------------------------------------------
create function public.set_role(target uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_role('master') then
    raise exception '마스터만 등급을 바꿀 수 있어요.';
  end if;
  if new_role not in ('user', 'staff', 'master') then
    raise exception '없는 등급이에요: %', new_role;
  end if;
  if new_role <> 'master'
     and (select role from public.profiles where id = target) = 'master'
     and (select count(*) from public.profiles where role = 'master') <= 1 then
    raise exception '마지막 마스터는 내릴 수 없어요.';
  end if;
  update public.profiles set role = new_role where id = target;
  if not found then
    raise exception '그런 회원이 없어요.';
  end if;
end;
$$;

------------------------------------------------------------
-- 4. 운영진 이상은 다른 사람 댓글도 지울 수 있어요
------------------------------------------------------------
create policy "운영진은 댓글 삭제" on public.comments
  for delete to authenticated using (public.has_role('staff'));

------------------------------------------------------------
-- 5. 권한
------------------------------------------------------------
revoke execute on function public.has_role(text) from public, anon;
revoke execute on function public.set_role(uuid, text) from public, anon;
grant execute on function public.has_role(text) to authenticated;
grant execute on function public.set_role(uuid, text) to authenticated;

------------------------------------------------------------
-- 6. 처음 마스터 지정 (이메일을 본인 것으로 바꾸세요)
------------------------------------------------------------
update public.profiles set role = 'master'
where id = (select id from auth.users where email = '여기에-본인-이메일@example.com');
