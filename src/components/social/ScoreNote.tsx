"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SubmitResult } from "@/lib/ranking";

/** 게임이 끝난 뒤 기록이 랭킹에 올라갔는지 알려 주는 한 줄 */
export default function ScoreNote({ result }: { result: SubmitResult | null }) {
  const pathname = usePathname();
  if (!result || result.status === "off") return null;
  if (result.status === "saved") return <p className="hint">기록이 랭킹에 저장됐어요.</p>;
  if (result.status === "rejected") return <p className="error">기록을 저장하지 못했어요.</p>;
  return (
    <p className="hint">
      <Link href={`/login?next=${encodeURIComponent(pathname)}`}>로그인</Link>하면 기록이 랭킹에 올라가요.
    </p>
  );
}
