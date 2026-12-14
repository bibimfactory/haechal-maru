"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { features } from "@/lib/site";
import { useUser } from "@/lib/supabase/useUser";
import PlazaRoom from "./PlazaRoom";
import { defaultAvatar, sanitizeAvatar } from "./avatar";

function isTouch() {
  return window.matchMedia("(hover: none) and (pointer: coarse)").matches;
}

/** 마당 입구: 로그인돼 있으면 바로 입장, 아니면 로그인 안내 */
export default function Plaza() {
  const { user, profile, loading } = useUser();
  const [inside, setInside] = useState(false);
  const [immersive, setImmersive] = useState(false);

  // 모바일 전체화면 동안 뒤쪽 페이지가 스크롤되지 않게
  useEffect(() => {
    if (!inside || !immersive) return;
    document.body.classList.add("plaza-lock");
    return () => document.body.classList.remove("plaza-lock");
  }, [inside, immersive]);

  function enter() {
    const touch = isTouch();
    setImmersive(touch);
    if (touch) document.documentElement.requestFullscreen?.().catch(() => {});
    setInside(true);
  }

  function exit() {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    setInside(false);
  }

  if (!features.plaza) return <p className="hint">마당을 준비하고 있어요.</p>;
  if (loading) return <div className="panel plaza-gate"><p className="hint">확인하는 중…</p></div>;

  if (!user) {
    return (
      <div className="panel plaza-gate">
        <p>마당에 들어가려면 로그인이 필요해요.</p>
        <Link href="/login?next=/plaza" className="btn-ghost plaza-enter">로그인하고 입장하기</Link>
      </div>
    );
  }

  const nick = profile?.nickname ?? "손님";

  if (inside) {
    const avatar = sanitizeAvatar(profile?.avatar, defaultAvatar(user.id));
    return <PlazaRoom userId={user.id} nick={nick} avatar={avatar} immersive={immersive} onExit={exit} />;
  }

  return (
    <div className="panel plaza-gate">
      <p><b>{nick}</b>님, 어서 오세요. <Link href="/me">캐릭터 꾸미기</Link></p>
      <button type="button" className="plaza-enter" onClick={enter}>마당 입장하기</button>
      <p className="hint">
        <span className="only-mouse">방향키로 걷고, 엔터를 눌러 채팅해요.</span>
        <span className="only-touch">입장하면 전체 화면으로 바뀌어요. 왼쪽 아래 조이스틱으로 걷고, 말하기 버튼으로 채팅해요.</span>
      </p>
    </div>
  );
}
