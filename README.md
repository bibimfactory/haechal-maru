# 해찰마루

잠깐 딴짓하고 가는 마루. 미니게임과 작은 편의 도구를 모아 둔 쉼터 사이트예요.

- **자투리** (`/tools/*`): 나이 계산기, 2진수·10진수 변환기, 디데이 계산기, 글자 수 세기, 랜덤 뽑기
- **하루노리** (`/games/*`): 지렁이 게임, 지뢰찾기, 숫자 밀기 퍼즐, 속담 타자 (게임마다 랭킹)
- **로그인·댓글** : 카카오·구글 로그인, 페이지마다 댓글
- **어우러마당** (`/plaza`): 실시간 광장 (준비 중)

## 실행

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 배포용 빌드 확인
```

Next.js(App Router) + TypeScript 프로젝트라서 Vercel에서 저장소를 가져오기(Import)만 하면 설정 없이 배포돼요.

## 새 도구·게임 붙이기

1. `src/features/tools/` 또는 `src/features/games/` 에 `"use client"` 컴포넌트를 만들어요.
2. `src/registry/tools.ts` 또는 `src/registry/games.ts` 목록에 한 줄 추가해요.

```ts
{ slug: "dday", title: "디데이 계산기", emoji: "📅", description: "...", component: DDay },
```

메인 카드, 목록 페이지, `/tools/dday` 주소가 자동으로 생겨요.

## 폴더 구조

```
src/
  app/            페이지 (메인, /tools, /games, /plaza)
  components/     헤더, 카드 목록, 상세 페이지 틀, 댓글 자리
  features/       도구·게임 본체
  registry/       도구·게임 목록 (여기에 등록)
  lib/site.ts     사이트 이름, 메뉴 이름, 기능 스위치
```

## 로그인·댓글·랭킹 (Supabase)

1. Supabase 프로젝트의 **SQL Editor** 에 `supabase/migrations/0001_init.sql` 을 붙여 넣고 실행해요.
   이어서 `0002_roles.sql`(회원 등급, 맨 아래 이메일을 본인 것으로), `0003_avatar.sql`(캐릭터 꾸미기)도 차례로 실행해요.
2. `.env.example` 의 두 값을 `.env.local` 과 Vercel 환경 변수에 넣어요.
3. Supabase **Authentication > Sign In / Providers** 에서 Kakao, Google 을 켜요.
   카카오는 이메일을 받지 않으므로 **Allow users without an email** 을 켜요.
4. Supabase **Authentication > URL Configuration** 의 Site URL 에 배포 주소를,
   Redirect URLs 에 `https://<배포 주소>/auth/callback`, `http://localhost:3000/auth/callback` 을 넣어요.

점수는 브라우저가 직접 저장할 수 없어요. 게임을 시작할 때 서버가 시각을 기록하고(`start_game`),
끝날 때 제출된 점수가 걸린 시간과 맞는지 검사한 뒤에만 저장해요(`submit_score`).
타자 게임은 맞게 친 글자 수만 받고 타수는 서버가 계산해요.

## 나중 단계를 위한 자리

| 기능 | 붙일 곳 |
| --- | --- |
| 어우러마당 (Colyseus/Socket.IO) | `app/plaza/page.tsx`. 실시간 서버는 이 저장소 밖에 따로 두고 `NEXT_PUBLIC_PLAZA_SERVER_URL` 로 접속해요. |

필요한 환경 변수는 `.env.example` 에 적어 두었어요.
