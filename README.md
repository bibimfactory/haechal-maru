# 해찰마루

잠깐 딴짓하고 가는 마루. 미니게임과 작은 편의 도구를 모아 둔 쉼터 사이트예요.

- **자투리** (`/tools/*`): 나이 계산기, 2진수·10진수 변환기
- **하루노리** (`/games/*`): 지렁이 게임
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

## 나중 단계를 위한 자리

| 기능 | 붙일 곳 |
| --- | --- |
| 댓글 (Supabase) | `components/CommentsSlot.tsx`. 모든 도구·게임 페이지 아래에 이미 들어가 있고, `features.comments` 를 켜면 그려져요. `(category, slug)` 를 키로 쓰면 돼요. |
| 로그인 (Supabase) | `components/Header.tsx` 의 로그인 버튼 자리, `app/layout.tsx` 의 전역 Provider 자리 |
| 어우러마당 (Colyseus/Socket.IO) | `app/plaza/page.tsx`. 실시간 서버는 이 저장소 밖에 따로 두고 `NEXT_PUBLIC_PLAZA_SERVER_URL` 로 접속해요. |

필요한 환경 변수는 `.env.example` 에 적어 두었어요.
