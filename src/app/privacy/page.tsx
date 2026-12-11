import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "개인정보처리방침" };

const UPDATED = "2026년 12월 11일";

export default function Page() {
  return (
    <main className="container narrow prose">
      <h1>개인정보처리방침</h1>
      <p className="lead">{site.name}(이하 &quot;사이트&quot;)는 친구들과 함께 쓰는 개인 취미 사이트이며, 꼭 필요한 정보만 받습니다.</p>

      <h2>1. 받는 정보</h2>
      <p>카카오 또는 구글로 로그인할 때 아래 정보를 받습니다.</p>
      <ul>
        <li>카카오: 회원 번호, 닉네임, 프로필 사진, 카카오계정 이메일(동의한 경우)</li>
        <li>구글: 계정 식별자, 이름, 프로필 사진, 이메일</li>
      </ul>
      <p>사이트를 이용하면서 직접 남긴 닉네임, 댓글, 게임 기록이 저장됩니다. 로그인하지 않고 도구와 게임만 쓰면 아무 정보도 저장하지 않습니다. 지렁이 게임의 개인 최고 점수 등 일부 값은 이용자의 브라우저에만 저장됩니다.</p>

      <h2>2. 쓰는 곳</h2>
      <ul>
        <li>로그인과 회원 구분</li>
        <li>댓글 작성자와 게임 랭킹에 닉네임 표시</li>
      </ul>
      <p>광고, 마케팅, 판매 목적으로 쓰지 않으며 제3자에게 제공하지 않습니다.</p>

      <h2>3. 보관하는 곳과 기간</h2>
      <p>정보는 데이터베이스 서비스 Supabase(서울 지역 서버)에 저장되고, 사이트는 Vercel에서 운영됩니다. 탈퇴를 요청하면 계정과 함께 댓글, 게임 기록을 지체 없이 삭제합니다.</p>

      <h2>4. 이용자의 권리</h2>
      <p>내 정보 페이지에서 닉네임을 언제든 바꿀 수 있고, 내가 쓴 댓글은 직접 지울 수 있습니다. 계정 삭제나 정보 열람을 원하면 운영자에게 알려 주세요.</p>

      <h2>5. 운영자와 연락처</h2>
      <p>운영자: {site.name} 운영자 (사이트 GitHub 저장소 bibimfactory/haechal-maru 를 통해 연락할 수 있습니다)</p>

      <p className="hint">시행일: {UPDATED}</p>
    </main>
  );
}
