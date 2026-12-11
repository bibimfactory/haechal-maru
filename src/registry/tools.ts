import type { RegistryEntry } from "./types";
import AgeCalculator from "@/features/tools/AgeCalculator";
import BaseConverter from "@/features/tools/BaseConverter";
import DDay from "@/features/tools/DDay";
import CharCount from "@/features/tools/CharCount";
import RandomPicker from "@/features/tools/RandomPicker";

/**
 * 자투리(도구) 목록.
 * 새 도구는 src/features/tools/ 에 컴포넌트를 만들고 여기에 한 줄 추가하면 붙어요.
 */
export const tools: RegistryEntry[] = [
  { slug: "age", title: "나이 계산기", emoji: "🎂", description: "만 나이, 세는 나이, 살아온 날 수를 계산해요", component: AgeCalculator },
  { slug: "base", title: "2진수·10진수 변환기", emoji: "🔢", description: "2진수와 10진수를 서로 바꿔요", component: BaseConverter },
  { slug: "dday", title: "디데이 계산기", emoji: "📅", description: "남은 날짜와 며칠 뒤 날짜를 계산해요", component: DDay },
  { slug: "count", title: "글자 수 세기", emoji: "📝", description: "공백 포함·제외 글자 수와 바이트를 세요", component: CharCount },
  { slug: "random", title: "랜덤 뽑기", emoji: "🎲", description: "점심 메뉴, 순서, 팀을 무작위로 정해요", component: RandomPicker },
];
