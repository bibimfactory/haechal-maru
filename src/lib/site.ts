import { supabaseEnabled } from "./supabase/env";

/** 사이트 전체에서 쓰는 이름과 메뉴. 메뉴 이름을 바꾸려면 여기만 고치면 돼요. */
export const site = {
  name: "해찰마루",
  tagline: "잠깐 딴짓하고 가는 마루",
  /** 공유 미리보기 등에 쓰는 대표 주소. 도메인을 바꾸면 여기만 고쳐요. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://haechal-maru.vercel.app",
  sections: {
    // enabled 를 false 로 두면 메뉴와 홈에서 숨고, 주소로 들어와도 마당으로 보내요.
    tools: { label: "자투리", href: "/tools", description: "자투리 시간에 쓰는 작은 도구", enabled: false },
    games: { label: "하루노리", href: "/games", description: "하루 한 판, 가볍게 노는 게임", enabled: false },
    plaza: { label: "어우러마당", href: "/plaza", description: "다 같이 모여 걷고 수다 떠는 광장", enabled: true },
  },
} as const;

/**
 * 기능 스위치. 로그인·댓글·랭킹은 Supabase 환경 변수가 있으면 자동으로 켜져요.
 */
export const features = {
  auth: supabaseEnabled,
  comments: supabaseEnabled,
  ranking: supabaseEnabled,
  /** 실시간 광장. Supabase Realtime 을 써서 로그인과 같이 켜져요. */
  plaza: supabaseEnabled,
} as const;
