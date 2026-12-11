import type { RegistryEntry } from "./types";
import Snake from "@/features/games/Snake";
import Minesweeper from "@/features/games/Minesweeper";
import SlidePuzzle from "@/features/games/SlidePuzzle";
import Typing from "@/features/games/Typing";

/**
 * 하루노리(게임) 목록.
 * 새 게임은 src/features/games/ 에 컴포넌트를 만들고 여기에 한 줄 추가하면 붙어요.
 */
export const games: RegistryEntry[] = [
  { slug: "snake", title: "지렁이 게임", emoji: "🪱", description: "먹이를 먹고 길어지는 지렁이. 벽과 몸에 부딪히면 끝!", component: Snake, ranking: { game: "snake", format: "points" } },
  { slug: "minesweeper", title: "지뢰찾기", emoji: "💣", description: "숫자를 보고 지뢰를 피해 모든 칸을 열어요", component: Minesweeper, ranking: { game: "minesweeper", format: "seconds" } },
  { slug: "slide", title: "숫자 밀기 퍼즐", emoji: "🧩", description: "칸을 밀어서 1부터 15까지 순서대로 맞춰요", component: SlidePuzzle, ranking: { game: "slide", format: "seconds" } },
  { slug: "typing", title: "속담 타자", emoji: "⌨️", description: "속담 다섯 줄을 빠르고 정확하게 쳐 봐요", component: Typing, ranking: { game: "typing", format: "cpm" } },
];
