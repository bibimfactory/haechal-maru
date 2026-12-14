"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase/client";
import { ROLE_LABEL, useUser } from "@/lib/supabase/useUser";

export default function MyPage() {
  const { user, profile, loading, setProfile } = useUser();
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile) setNickname(profile.nickname);
  }, [profile]);

  if (loading) return <p className="hint">불러오는 중…</p>;
  if (!user) return <p>로그인이 필요해요. <Link href="/login?next=/me">로그인하러 가기</Link></p>;

  const save = async () => {
    const sb = getSupabase();
    const value = nickname.trim();
    if (!sb || !profile) return;
    if (value.length < 2 || value.length > 12) return setMessage("닉네임은 2~12자로 정해 주세요.");
    const { data, error } = await sb.from("profiles").update({ nickname: value }).eq("id", profile.id).select("id");
    if (error) return setMessage(error.code === "23505" ? "이미 누가 쓰는 닉네임이에요." : "저장하지 못했어요.");
    if (!data?.length) return setMessage("저장하지 못했어요. 다시 로그인해 주세요.");
    setProfile({ ...profile, nickname: value });
    setMessage("저장했어요!");
  };

  const signOut = async () => {
    await getSupabase()?.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="stack">
      {profile && profile.role !== "user" && (
        <p className="hint">등급: <b>{ROLE_LABEL[profile.role]}</b></p>
      )}
      <label className="field">
        <span>닉네임</span>
        <input value={nickname} maxLength={12} onChange={(e) => setNickname(e.target.value)} />
      </label>
      <div className="row">
        <button onClick={save}>저장</button>
        <button className="btn-ghost" onClick={signOut}>로그아웃</button>
      </div>
      {message && <p className="hint">{message}</p>}
    </div>
  );
}
