"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Provider } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";

/** 카카오는 이메일 동의가 비즈 앱에서만 돼서, 닉네임·프로필 사진만 요청해요. */
const SCOPES: Partial<Record<Provider, string>> = {
  kakao: "profile_nickname profile_image",
};

export default function LoginButtons() {
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const next = params.get("next") ?? "/";

  const signIn = async (provider: Provider) => {
    const sb = getSupabase();
    if (!sb) return setError("로그인 설정이 아직 안 되어 있어요.");
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo, scopes: SCOPES[provider] },
    });
    if (error) setError(error.message);
  };

  return (
    <div className="stack login-buttons">
      <button className="btn-kakao" onClick={() => signIn("kakao")}>카카오로 로그인</button>
      <button className="btn-google" onClick={() => signIn("google")}>구글로 로그인</button>
      <p className="hint">처음이라면 로그인할 때 자동으로 가입돼요. 따로 가입할 필요 없어요.</p>
      {(error || params.get("error")) && <p className="error">{error ?? "로그인에 실패했어요. 다시 시도해 주세요."}</p>}
    </div>
  );
}
