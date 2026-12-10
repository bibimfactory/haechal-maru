import type { RegistryEntry } from "./types";
import Snake from "@/features/games/Snake";

/**
 * 하루노리(게임) 목록.
 * 새 게임은 src/features/games/ 에 컴포넌트를 만들고 여기에 한 줄 추가하면 붙어요.
 */
export const games: RegistryEntry[] = [
  { slug: "snake", title: "지렁이 게임", emoji: "🪱", description: "먹이를 먹고 길어지는 지렁이. 벽과 몸에 부딪히면 끝!", component: Snake },
];
