import type { Metadata } from "next";
import { site } from "@/lib/site";
import Plaza from "@/features/plaza/Plaza";

const section = site.sections.plaza;

export const metadata: Metadata = { title: section.label, description: section.description };

/**
 * 어우러마당: 캐릭터가 돌아다니며 채팅하는 실시간 광장.
 * 지금은 Supabase Realtime(Broadcast + Presence)으로 돌아가요. DB에 저장하는 건 없어요.
 */
export default function Page() {
  return (
    <main className="container">
      <h1>{section.label}</h1>
      <p className="lead">{section.description}</p>
      <Plaza />
    </main>
  );
}
