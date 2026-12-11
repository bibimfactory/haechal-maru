"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "@/lib/supabase/useUser";

export default function AuthButton() {
  const { user, profile, loading } = useUser();
  const pathname = usePathname();
  if (loading) return <span className="auth-slot" />;
  if (!user) {
    return (
      <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="auth-slot btn-ghost">
        로그인
      </Link>
    );
  }
  return (
    <Link href="/me" className="auth-slot btn-ghost" title="내 정보">
      {profile?.nickname ?? "내 정보"}
    </Link>
  );
}
