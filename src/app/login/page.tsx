import type { Metadata } from "next";
import { Suspense } from "react";
import { features } from "@/lib/site";
import LoginButtons from "./LoginButtons";

export const metadata: Metadata = { title: "로그인" };

export default function Page() {
  return (
    <main className="container narrow">
      <h1>로그인</h1>
      <p className="lead">카카오나 구글 계정으로 로그인해요. 로그인하면 댓글을 달고 게임 랭킹에 이름을 올릴 수 있어요.</p>
      {features.auth ? (
        <Suspense>
          <LoginButtons />
        </Suspense>
      ) : (
        <p className="hint">로그인 기능을 준비하고 있어요.</p>
      )}
    </main>
  );
}
