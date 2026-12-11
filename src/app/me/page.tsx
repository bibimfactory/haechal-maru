import type { Metadata } from "next";
import MyPage from "./MyPage";
import MyRecords from "./MyRecords";

export const metadata: Metadata = { title: "내 정보" };

export default function Page() {
  return (
    <main className="container">
      <h1>내 정보</h1>
      <p className="lead">댓글과 랭킹에는 닉네임이 보여요.</p>
      <MyPage />
      <MyRecords />
    </main>
  );
}
