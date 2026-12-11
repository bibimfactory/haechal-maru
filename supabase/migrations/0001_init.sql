-- 해찰마루 DB 구조: 프로필(닉네임), 댓글, 게임 점수와 랭킹
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 Run 하면 돼요. (한 번만)

------------------------------------------------------------
-- 1. 프로필 (닉네임)
------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null unique check (char_length(nickname) between 2 and 12),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "프로필은 누구나 볼 수 있음" on public.profiles
  for select using (true);
create policy "내 프로필만 수정" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- 가입하면 카카오·구글 이름으로 프로필을 자동으로 만들어요 (겹치면 숫자를 붙여요)
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text;
  candidate text;
  tries int := 0;
begin
  base := left(coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'user_name'), ''),
    '해찰러'
  ), 12);
  if char_length(base) < 2 then
    base := '해찰러';
  end if;

  candidate := base;
  while exists (select 1 from public.profiles where nickname = candidate) and tries < 30 loop
    tries := tries + 1;
    candidate := left(base, 8) || (floor(random() * 9000) + 1000)::int::text;
  end loop;

  insert into public.profiles (id, nickname) values (new.id, candidate);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

------------------------------------------------------------
-- 2. 댓글
------------------------------------------------------------
create table public.comments (
  id bigint generated always as identity primary key,
  category text not null check (category in ('tools', 'games')),
  slug text not null check (slug ~ '^[a-z0-9-]{1,40}$'),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);

create index comments_page_idx on public.comments (category, slug, created_at desc);

alter table public.comments enable row level security;

create policy "댓글은 누구나 볼 수 있음" on public.comments
  for select using (true);
create policy "로그인한 사람만 본인 이름으로 작성" on public.comments
  for insert to authenticated with check (auth.uid() = user_id);
create policy "본인 댓글만 삭제" on public.comments
  for delete to authenticated using (auth.uid() = user_id);

-- 도배 방지: 1분에 5개까지
create function public.comments_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.comments
      where user_id = new.user_id and created_at > now() - interval '1 minute') >= 5 then
    raise exception '댓글을 너무 빨리 달고 있어요. 잠시 후 다시 시도해 주세요.';
  end if;
  return new;
end;
$$;

create trigger comments_rate_limit
  before insert on public.comments
  for each row execute function public.comments_rate_limit();

------------------------------------------------------------
-- 3. 게임 점수와 랭킹
--    점수는 브라우저가 직접 넣을 수 없고, start_game / submit_score 함수로만 들어가요.
--    서버가 게임 시작 시각을 기록해 두고, 제출된 점수가 걸린 시간과 맞는지 검사해요.
------------------------------------------------------------
create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null,
  started_at timestamptz not null default now(),
  finished boolean not null default false
);

alter table public.game_sessions enable row level security; -- 정책 없음: 함수로만 접근

create table public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null,
  score integer not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index scores_game_idx on public.scores (game, score);

alter table public.scores enable row level security;

create policy "점수는 누구나 볼 수 있음" on public.scores
  for select using (true);

-- 시간이 짧을수록 좋은 게임 (점수 = 걸린 시간 ms)
create function public.lower_is_better(p_game text)
returns boolean
language sql
immutable
as $$ select p_game in ('minesweeper', 'slide') $$;

create function public.start_game(p_game text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  sid uuid;
begin
  if auth.uid() is null then
    raise exception 'login required';
  end if;
  if p_game not in ('snake', 'minesweeper', 'slide', 'typing') then
    raise exception 'unknown game';
  end if;

  delete from public.game_sessions
  where user_id = auth.uid() and (finished or started_at < now() - interval '1 day');

  insert into public.game_sessions (user_id, game) values (auth.uid(), p_game)
  returning id into sid;
  return sid;
end;
$$;

-- 통과하면 기록된 점수를, 거부되면 null 을 돌려줘요. 한 판(세션)에 한 번만 낼 수 있어요.
create function public.submit_score(p_session uuid, p_score integer, p_detail jsonb default '{}'::jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.game_sessions%rowtype;
  elapsed_ms integer;
  final integer;
begin
  select * into s from public.game_sessions
  where id = p_session and user_id = auth.uid() and not finished
  for update;
  if not found then
    return null;
  end if;

  update public.game_sessions set finished = true where id = p_session;
  elapsed_ms := (extract(epoch from (now() - s.started_at)) * 1000)::integer;

  if s.game = 'snake' then
    -- 20x20 판에서 최대 397개, 먹이 하나에 최소 한 칸(120ms) 이동
    if p_score < 0 or p_score > 397 or p_score * 120 > elapsed_ms + 500 then
      return null;
    end if;
    final := p_score;
  elsif s.game in ('minesweeper', 'slide') then
    -- 점수 = 걸린 시간(ms). 서버가 잰 시간과 1.5초 넘게 차이 나면 거부
    if p_score < 1000 or abs(elapsed_ms - p_score) > 1500 then
      return null;
    end if;
    final := p_score;
  elsif s.game = 'typing' then
    -- 보낸 값 = 맞게 친 글자 수. 분당 타수는 서버가 잰 시간으로 계산
    if p_score < 1 or p_score > 2000 or elapsed_ms < 3000 then
      return null;
    end if;
    final := round(p_score * 60000.0 / elapsed_ms);
    if final > 1500 then
      return null;
    end if;
  else
    return null;
  end if;

  insert into public.scores (user_id, game, score, detail)
  values (auth.uid(), s.game, final, coalesce(p_detail, '{}'::jsonb));
  return final;
end;
$$;

-- 게임별 1인 최고 기록 순위
create function public.leaderboard(p_game text, p_limit integer default 10)
returns table (rank bigint, nickname text, score integer, created_at timestamptz)
language sql
stable
set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id) s.user_id, s.score, s.created_at
    from public.scores s
    where s.game = p_game
    order by s.user_id,
      case when public.lower_is_better(p_game) then s.score else -s.score end,
      s.created_at
  )
  select
    row_number() over (
      order by case when public.lower_is_better(p_game) then b.score else -b.score end, b.created_at
    ) as rank,
    p.nickname, b.score, b.created_at
  from best b
  join public.profiles p on p.id = b.user_id
  order by rank
  limit least(greatest(p_limit, 1), 50);
$$;

------------------------------------------------------------
-- 4. 권한 (Data API)
------------------------------------------------------------
revoke all on public.profiles, public.comments, public.scores, public.game_sessions from anon, authenticated;
grant select on public.profiles, public.comments, public.scores to anon, authenticated;
grant update (nickname) on public.profiles to authenticated;
grant insert (category, slug, body), delete on public.comments to authenticated;

revoke execute on function public.start_game(text) from public, anon;
revoke execute on function public.submit_score(uuid, integer, jsonb) from public, anon;
grant execute on function public.start_game(text) to authenticated;
grant execute on function public.submit_score(uuid, integer, jsonb) to authenticated;
grant execute on function public.leaderboard(text, integer) to anon, authenticated;
