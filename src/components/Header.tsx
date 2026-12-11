import Link from "next/link";
import { features, site } from "@/lib/site";
import AuthButton from "./auth/AuthButton";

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
      {features.auth && <AuthButton />}
    </header>
  );
}
