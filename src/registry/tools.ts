import type { RegistryEntry } from "./types";
import AgeCalculator from "@/features/tools/AgeCalculator";
import BaseConverter from "@/features/tools/BaseConverter";

/**
 * 자투리(도구) 목록.
 * 새 도구는 src/features/tools/ 에 컴포넌트를 만들고 여기에 한 줄 추가하면 붙어요.
 */
export const tools: RegistryEntry[] = [
  { slug: "age", title: "나이 계산기", emoji: "🎂", description: "만 나이, 세는 나이, 살아온 날 수를 계산해요", component: AgeCalculator },
  { slug: "base", title: "2진수·10진수 변환기", emoji: "🔢", description: "2진수와 10진수를 서로 바꿔요", component: BaseConverter },
];
