import Link from "next/link";
import { site } from "@/lib/site";

export default function Header() {
  const { tools, games, plaza } = site.sections;
  return (
    <header className="header">
      <Link href="/" className="logo">{site.name}</Link>
      <nav className="nav">
        <Link href={tools.href}>{tools.label}</Link>
        <Link href={games.href}>{games.label}</Link>
        <Link href={plaza.href} className="muted">{plaza.label}</Link>
      </nav>
      {/* 로그인 버튼 자리: features.auth 를 켜면 여기에 붙여요 */}
    </header>
  );
}
