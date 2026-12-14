"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase/client";
import { useUser } from "@/lib/supabase/useUser";
import {
  avatarCatalog, avatarSheet, defaultAvatar, DIR, drawSprite, FRAME, loadAvatarParts, sanitizeAvatar, walkFrame,
  type AvatarConfig,
} from "./avatar";

type ItemSlot = "hair" | "top" | "bottom" | "shoes";
const SLOTS: { slot: ItemSlot; label: string; color: keyof AvatarConfig; palette: "hair" | "cloth" }[] = [
  { slot: "hair", label: "머리", color: "hairColor", palette: "hair" },
  { slot: "top", label: "상의", color: "topColor", palette: "cloth" },
  { slot: "bottom", label: "하의", color: "bottomColor", palette: "cloth" },
  { slot: "shoes", label: "신발", color: "shoesColor", palette: "cloth" },
];
const TURN = [DIR.down, DIR.left, DIR.up, DIR.right];
const SCALE = 3;

/**
 * 캐릭터 꾸미기: 부위와 색을 고르면 미리보기가 바로 바뀌고, 저장하면 마당에 반영돼요.
 * 내 정보 페이지에서 쓰고, 마당 안에서는 inPlaza 로 창처럼 띄워요.
 */
export default function AvatarEditor({ inPlaza = false, onClose, onSaved }: {
  inPlaza?: boolean;
  onClose?: () => void;
  onSaved?: (cfg: AvatarConfig) => void;
} = {}) {
  const { user, profile, setProfile } = useUser();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [cfg, setCfg] = useState<AvatarConfig | null>(null);
  const [turn, setTurn] = useState(0);
  const [walking, setWalking] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadAvatarParts().then(() => setReady(true), () => setFailed(true));
  }, []);

  // 저장된 설정(없으면 자동 모습)으로 시작
  useEffect(() => {
    if (user && profile && !cfg) setCfg(sanitizeAvatar(profile.avatar, defaultAvatar(user.id)));
  }, [user, profile, cfg]);

  // 미리보기: 제자리 걷기 애니메이션
  useEffect(() => {
    if (!ready || !cfg) return;
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    let raf = 0;
    const start = performance.now();
    const loop = (t: number) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.imageSmoothingEnabled = false;
      g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      g.fillStyle = "rgba(0,0,0,.18)";
      g.beginPath();
      g.ellipse(FRAME.footX, FRAME.footY, 15, 4, 0, 0, Math.PI * 2);
      g.fill();
      const sheet = avatarSheet(cfg);
      if (sheet) drawSprite(g, sheet, FRAME.footX, FRAME.footY, TURN[turn], walkFrame((t - start) / 1000, walking));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ready, cfg, turn, walking]);

  if (!user || !profile) return null;
  const catalog = ready ? avatarCatalog() : null;

  const set = (patch: Partial<AvatarConfig>) => {
    setCfg((c) => (c ? { ...c, ...patch } : c));
    setMessage(null);
  };

  const save = async () => {
    const sb = getSupabase();
    if (!sb || !cfg) return;
    setSaving(true);
    const { data, error } = await sb.from("profiles").update({ avatar: cfg }).eq("id", profile.id).select("id");
    setSaving(false);
    if (error || !data?.length) return setMessage("저장하지 못했어요. 잠시 후 다시 해 주세요.");
    setProfile({ ...profile, avatar: cfg });
    onSaved?.(cfg);
    setMessage(inPlaza ? "저장했어요! 마당에 바로 바뀌었어요." : "저장했어요! 마당에 다시 들어가면 바뀐 모습으로 보여요.");
  };

  const randomize = () => {
    if (!user) return;
    set(defaultAvatar(`${user.id}:${Math.random()}`));
  };

  return (
    <section className={inPlaza ? "avatar-editor in-plaza" : "panel avatar-editor"} role={inPlaza ? "dialog" : undefined} aria-label="캐릭터 꾸미기">
      <div className="avatar-editor-head">
        <h2>캐릭터 꾸미기</h2>
        {onClose && <button type="button" className="avatar-editor-close" onClick={onClose} aria-label="꾸미기 닫기">✕</button>}
      </div>
      {failed && <p className="hint">캐릭터 그림을 불러오지 못했어요. 새로고침해 주세요.</p>}
      {!failed && (!catalog || !cfg) && <p className="hint">불러오는 중…</p>}
      {catalog && cfg && (
        <div className="avatar-editor-body">
          <div className="avatar-preview">
            <canvas ref={canvas} width={FRAME.w * SCALE} height={FRAME.h * SCALE} aria-label="캐릭터 미리보기" />
            <div className="row">
              <button type="button" className="btn-ghost" onClick={() => setTurn((t) => (t + 3) % 4)} aria-label="왼쪽으로 돌리기">↺</button>
              <button type="button" className="btn-ghost" onClick={() => setWalking((w) => !w)}>{walking ? "멈추기" : "걷기"}</button>
              <button type="button" className="btn-ghost" onClick={() => setTurn((t) => (t + 1) % 4)} aria-label="오른쪽으로 돌리기">↻</button>
            </div>
          </div>

          <div className="avatar-options">
            <div className="avatar-row">
              <span className="avatar-label">피부</span>
              <div className="swatches">
                {catalog.palette.skin.map((hex, i) => (
                  <button
                    key={hex} type="button" className="swatch" style={{ background: hex }}
                    aria-pressed={cfg.skin === i} aria-label={`피부색 ${i + 1}`} onClick={() => set({ skin: i })}
                  />
                ))}
              </div>
            </div>
            {SLOTS.map(({ slot, label, color, palette }) => (
              <div className="avatar-row" key={slot}>
                <span className="avatar-label">{label}</span>
                <div className="chips">
                  {catalog[slot].map((it) => (
                    <button
                      key={it.id} type="button" className="btn-ghost chip" aria-pressed={cfg[slot] === it.id}
                      onClick={() => set({ [slot]: it.id } as Partial<AvatarConfig>)}
                    >
                      {it.name}
                    </button>
                  ))}
                </div>
                <div className="swatches">
                  {catalog.palette[palette].map((hex, i) => (
                    <button
                      key={hex} type="button" className="swatch" style={{ background: hex }}
                      aria-pressed={cfg[color] === i} aria-label={`${label} 색 ${i + 1}`}
                      onClick={() => set({ [color]: i } as Partial<AvatarConfig>)}
                    />
                  ))}
                </div>
              </div>
            ))}
            <div className="row">
              <button type="button" onClick={save} disabled={saving}>{saving ? "저장 중…" : "저장"}</button>
              <button type="button" className="btn-ghost" onClick={randomize}>아무거나</button>
              {!inPlaza && <Link href="/plaza" className="btn-ghost">마당 가기</Link>}
            </div>
            {message && <p className="hint">{message}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
