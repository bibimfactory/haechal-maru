/** 사이트 전체에서 쓰는 이름과 메뉴. 메뉴 이름을 바꾸려면 여기만 고치면 돼요. */
export const site = {
  name: "해찰마루",
  tagline: "잠깐 딴짓하고 가는 마루",
  sections: {
    tools: { label: "자투리", href: "/tools", description: "자투리 시간에 쓰는 작은 도구" },
    games: { label: "하루노리", href: "/games", description: "하루 한 판, 가볍게 노는 게임" },
    plaza: { label: "어우러마당", href: "/plaza", description: "다 같이 모이는 광장 (준비 중)" },
  },
} as const;

/**
 * 나중 단계 기능을 켜고 끄는 스위치.
 * 해당 기능을 구현하면서 true로 바꿔요.
 */
export const features = {
  /** Supabase 댓글·로그인 */
  comments: false,
  auth: false,
  /** 실시간 광장 (별도 서버) */
  plaza: false,
} as const;
