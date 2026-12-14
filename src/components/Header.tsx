import Link from "next/link";
import { features, site } from "@/lib/site";
import AuthButton from "./auth/AuthButton";

export default function Header() {
  const sections = Object.values(site.sections).filter((s) => s.enabled);
  return (
    <header className="header">
      <Link href="/" className="logo">{site.name}</Link>
      <nav className="nav">
        {sections.map((s) => <Link key={s.href} href={s.href}>{s.label}</Link>)}
      </nav>
      {features.auth && <AuthButton />}
    </header>
  );
}
