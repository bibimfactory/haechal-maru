"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./client";

export interface Profile {
  id: string;
  nickname: string;
}

/** 로그인한 사용자와 프로필(닉네임). 로딩 중에는 loading=true */
export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) {
      setLoading(false);
      return;
    }
    let alive = true;
    const load = async (u: User | null) => {
      if (!alive) return;
      setUser(u);
      if (u) {
        const { data } = await sb.from("profiles").select("id, nickname").eq("id", u.id).maybeSingle();
        if (alive) setProfile(data ?? null);
      } else {
        setProfile(null);
      }
      if (alive) setLoading(false);
    };
    sb.auth.getUser().then(({ data }) => load(data.user));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      // 콜백 안에서 바로 Supabase 호출을 기다리면 막힐 수 있어서 다음 틱으로 미뤄요
      setTimeout(() => load(session?.user ?? null), 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { user, profile, loading, setProfile };
}
