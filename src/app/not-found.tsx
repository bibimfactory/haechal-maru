import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container">
      <h1>길을 잃었어요</h1>
      <p className="lead">찾는 페이지가 없어요. <Link href="/">마루로 돌아가기</Link></p>
    </main>
  );
}
