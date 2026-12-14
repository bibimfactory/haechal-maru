"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./client";

/** 회원 등급: 일반 < 운영진 < 마스터 */
export type Role = "user" | "staff" | "master";

export const ROLE_LABEL: Record<Role, string> = { user: "일반", staff: "운영진", master: "마스터" };
const RANK: Record<Role, number> = { user: 1, staff: 2, master: 3 };

/** 이 프로필이 min 등급 이상인지 (화면 표시용. 실제 권한은 DB가 확인해요) */
export function hasRole(profile: Profile | null, min: Role) {
  return !!profile && RANK[profile.role] >= RANK[min];
}

export interface Profile {
  id: string;
  nickname: string;
  role: Role;
  /** 마당 캐릭터 꾸미기 설정 (없으면 자동으로 정해진 모습) */
  avatar: unknown;
}

interface AuthState {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
}

/**
 * 로그인 상태를 사이트 전체가 함께 쓰는 저장소.
 * 헤더, 내 정보, 댓글이 같은 값을 보므로 닉네임을 바꾸면 모든 곳에 바로 반영돼요.
 */
let state: AuthState = { user: null, profile: null, loading: true };
const listeners = new Set<() => void>();
let started = false;

function set(next: Partial<AuthState>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

async function loadUser(user: User | null) {
  const sb = getSupabase();
  if (!sb || !user) return set({ user: null, profile: null, loading: false });
  const { data } = await sb.from("profiles").select("id, nickname, role, avatar").eq("id", user.id).maybeSingle();
  set({ user, profile: data ?? null, loading: false });
}

function start() {
  if (started) return;
  started = true;
  const sb = getSupabase();
  if (!sb) return set({ loading: false });
  sb.auth.getUser().then(({ data }) => loadUser(data.user));
  sb.auth.onAuthStateChange((event, session) => {
    if (event === "TOKEN_REFRESHED") return;
    // 콜백 안에서 바로 Supabase 호출을 기다리면 막힐 수 있어서 다음 틱으로 미뤄요
    setTimeout(() => loadUser(session?.user ?? null), 0);
  });
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

const serverState: AuthState = { user: null, profile: null, loading: true };

/** 로그인한 사용자와 프로필(닉네임). 로딩 중에는 loading=true */
export function useUser() {
  useEffect(start, []);
  const s = useSyncExternalStore(subscribe, () => state, () => serverState);
  return { ...s, setProfile: (profile: Profile | null) => set({ profile }) };
}
