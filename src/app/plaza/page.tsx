import type { Metadata } from "next";
import { site } from "@/lib/site";

const section = site.sections.plaza;

export const metadata: Metadata = { title: section.label };

/**
 * 어우러마당: 캐릭터가 돌아다니며 채팅하는 실시간 광장.
 * 실시간 서버(Colyseus 또는 Socket.IO)는 이 저장소 밖에 따로 두고,
 * NEXT_PUBLIC_PLAZA_SERVER_URL 로 접속해요. features.plaza 를 켜면서 구현해요.
 */
export default function Page() {
  return (
    <main className="container">
      <h1>{section.label}</h1>
      <p className="lead">다 같이 모여 노는 광장이 곧 열려요. 조금만 기다려 주세요!</p>
    </main>
  );
}
