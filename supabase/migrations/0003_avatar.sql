-- 해찰마루: 내 캐릭터 꾸미기 설정 저장
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 Run 하면 돼요. (한 번만)

-- 부위별 아이템과 색 번호를 담는 작은 JSON 이에요. 비어 있으면 자동으로 정해진 모습을 써요.
alter table public.profiles
  add column avatar jsonb
  check (avatar is null or (jsonb_typeof(avatar) = 'object' and octet_length(avatar::text) <= 1000));

-- 본인이 닉네임과 캐릭터만 바꿀 수 있어요 (등급은 여전히 못 바꿔요)
grant update (nickname, avatar) on public.profiles to authenticated;
