import type { ComponentType } from "react";

export type Category = "tools" | "games";

/** 랭킹이 있는 게임만 적어요. game 은 DB 의 게임 이름과 같아야 해요. */
export interface RankingConfig {
  game: "snake" | "minesweeper" | "slide" | "typing";
  /** 점수를 화면에 보여 주는 방법 */
  format: "points" | "seconds" | "cpm";
}

export interface RegistryEntry {
  /** 주소에 쓰여요: /tools/<slug>, /games/<slug> */
  slug: string;
  title: string;
  description: string;
  emoji: string;
  /** 화면에 그릴 컴포넌트 ("use client" 컴포넌트) */
  component: ComponentType;
  /** 나중에 댓글 기능이 켜지면 이 항목 아래에 댓글을 달 수 있어요 (기본 true) */
  allowComments?: boolean;
  /** 랭킹표를 보여 줄 게임이면 적어요 */
  ranking?: RankingConfig;
  /** 목록에서 숨기기 (만드는 중일 때) */
  hidden?: boolean;
}
