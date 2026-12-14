"use client";

import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import Joystick from "./Joystick";
import {
  colorFor, drawAvatar, drawBubble, drawEmote, drawGround, EMOTE_MS, headTop, moveWithin, sceneObjects, SPEED, spawnPoint, WORLD,
} from "./world";
import AvatarEditor from "./AvatarEditor";
import { avatarSheet, defaultAvatar, loadAvatarParts, sanitizeAvatar, walkFrame, type AvatarConfig } from "./avatar";

interface Avatar {
  nick: string; color: string; x: number; y: number; tx: number; ty: number; dir: number;
  av: AvatarConfig; walk: number; moving: boolean;
}
interface Meta { nick: string; color: string; x: number; y: number; av?: AvatarConfig }
interface ChatLine { id: number; nick: string; text: string; sys?: boolean; at: number }

const CHANNEL = "plaza:main";
const SEND_EVERY = 110; // 위치 전송 간격(ms)
const CHAT_MAX = 100;
const FADE_AFTER = 12_000;
const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
};

/** 이모티콘. PC는 숫자키 1~6 으로도 보내요 */
export const EMOTES = ["👋", "😂", "❤️", "👍", "😮", "😢"];
const BUBBLE_MS = 5000;
const BUBBLE_PREF = "plaza-bubbles";

let lineId = 0;

export default function PlazaRoom({
  userId, nick, avatar, immersive, onExit,
}: { userId: string; nick: string; avatar: AvatarConfig; immersive: boolean; onExit: () => void }) {
  const avatarKey = JSON.stringify(avatar);
  /** 내 모습. 마당 안에서 꾸미면 다시 접속하지 않고 바로 바꿔요 */
  const avRef = useRef(avatar);
  const retrack = useRef<() => void>(() => {});
  const dressingRef = useRef(false);
  const [dressing, setDressing] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const stick = useRef({ x: 0, y: 0 });
  const typingRef = useRef(false);
  const sendChat = useRef<(text: string) => void>(() => {});
  const sendEmote = useRef<(e: string) => void>(() => {});
  const bubblesOn = useRef(true);

  const [status, setStatus] = useState<"connecting" | "on" | "error">("connecting");
  const [count, setCount] = useState(1);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [history, setHistory] = useState(false);
  const historyEnd = useRef<HTMLLIElement>(null);
  const [palette, setPalette] = useState(false);
  const [bubbles, setBubbles] = useState(true);

  // 말풍선 켜기/끄기는 기기에 기억해요
  useEffect(() => {
    const on = localStorage.getItem(BUBBLE_PREF) !== "off";
    bubblesOn.current = on;
    setBubbles(on);
  }, []);
  function toggleBubbles() {
    const on = !bubblesOn.current;
    bubblesOn.current = on;
    setBubbles(on);
    localStorage.setItem(BUBBLE_PREF, on ? "on" : "off");
  }

  function changeAvatar(cfg: AvatarConfig) {
    if (JSON.stringify(cfg) === JSON.stringify(avRef.current)) return;
    avRef.current = cfg;
    retrack.current();
  }
  useEffect(() => {
    changeAvatar(JSON.parse(avatarKey));
  }, [avatarKey]);
  function setDress(on: boolean) {
    dressingRef.current = on;
    setDressing(on);
    if (on) {
      setHistory(false);
      setPalette(false);
    }
  }

  function openChat() {
    typingRef.current = true;
    setTyping(true);
  }
  function closeChat() {
    typingRef.current = false;
    setTyping(false);
    setDraft("");
    input.current?.blur();
  }
  function push(line: Omit<ChatLine, "id" | "at">) {
    setLines((ls) => [...ls.slice(-199), { ...line, id: ++lineId, at: Date.now() }]);
  }

  // 기록창을 열면 맨 아래(최신)로
  useEffect(() => {
    if (history) historyEnd.current?.scrollIntoView({ block: "end" });
  }, [history, lines]);

  // 오래된 채팅을 흐리게 하려고 1초마다 시계를 갱신
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // 실시간 연결 + 게임 루프
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    const key = `${userId}:${Math.random().toString(36).slice(2, 8)}`;
    const color = colorFor(userId);
    const me = { ...spawnPoint(), dir: Math.PI / 2, walk: 0, moving: false };
    loadAvatarParts().catch(() => {}); // 못 불러오면 동그라미로 그려요
    const others = new Map<string, Avatar>();
    const held = new Set<string>();
    let synced = false;
    let joined = false;
    let lastSent = 0;
    let movedSinceSend = false;
    let lastChat = 0;
    let lastEmote = 0;
    /** 머리 위 표시: 말풍선과 이모티콘. 내 것은 "me" 키 */
    const said = new Map<string, { text: string; until: number }>();
    const emoted = new Map<string, { e: string; at: number }>();

    const ch: RealtimeChannel = sb.channel(CHANNEL, {
      config: { broadcast: { self: false }, presence: { key } },
    });

    const sendPos = () => {
      if (!joined) return;
      ch.send({ type: "broadcast", event: "move", payload: { k: key, x: Math.round(me.x), y: Math.round(me.y), d: +me.dir.toFixed(2) } });
      lastSent = performance.now();
      movedSinceSend = false;
    };

    sendChat.current = (raw: string) => {
      const text = raw.trim().slice(0, CHAT_MAX);
      if (!text || !joined) return;
      if (Date.now() - lastChat < 600) return; // 도배 방지
      lastChat = Date.now();
      ch.send({ type: "broadcast", event: "chat", payload: { k: key, nick, text } });
      push({ nick, text });
      said.set("me", { text, until: performance.now() + BUBBLE_MS });
    };

    sendEmote.current = (e: string) => {
      if (!joined || !EMOTES.includes(e)) return;
      if (Date.now() - lastEmote < 400) return;
      lastEmote = Date.now();
      ch.send({ type: "broadcast", event: "emote", payload: { k: key, e } });
      emoted.set("me", { e, at: performance.now() });
    };

    const upsert = (k: string, m: Meta) => {
      const a = others.get(k);
      const av = sanitizeAvatar(m.av, defaultAvatar(k.split(":")[0]));
      if (a) {
        a.nick = m.nick;
        a.av = av; // 마당 안에서 옷을 바꾸면 다시 track 해서 알려 줘요
        return;
      }
      others.set(k, { nick: m.nick, color: m.color, x: m.x, y: m.y, tx: m.x, ty: m.y, dir: Math.PI / 2, av, walk: 0, moving: false });
    };

    ch.on("presence", { event: "sync" }, () => {
      const state = ch.presenceState<Meta>();
      for (const k of others.keys()) if (!state[k]) others.delete(k);
      // 다시 track 하면 잠깐 옛 정보와 새 정보가 같이 있어서, 마지막(최신) 것을 써요
      for (const [k, metas] of Object.entries(state)) if (k !== key && metas.length) upsert(k, metas[metas.length - 1]);
      setCount(Object.keys(state).length);
      synced = true;
    });
    ch.on("presence", { event: "join" }, ({ key: k, currentPresences, newPresences }) => {
      if (k === key) return;
      const m = newPresences[0] as unknown as Meta | undefined;
      if (!m) return;
      upsert(k, m);
      if (currentPresences.length) return; // 이미 있던 사람이 옷만 바꾼 것
      if (synced) {
        push({ nick: "", text: `${m.nick}님이 들어왔어요`, sys: true });
        sendPos(); // 새로 온 사람에게 내 위치를 알려 줘요
      }
    });
    ch.on("presence", { event: "leave" }, ({ key: k, currentPresences, leftPresences }) => {
      if (k === key || currentPresences.length) return; // 남은 정보가 있으면 옷만 바꾼 것
      const m = leftPresences[0] as unknown as Meta | undefined;
      others.delete(k);
      if (synced && m) push({ nick: "", text: `${m.nick}님이 나갔어요`, sys: true });
    });
    ch.on("broadcast", { event: "move" }, ({ payload }) => {
      const a = others.get(payload.k);
      if (!a) return;
      a.tx = Number(payload.x) || a.tx;
      a.ty = Number(payload.y) || a.ty;
      a.dir = Number(payload.d) || 0;
    });
    ch.on("broadcast", { event: "chat" }, ({ payload }) => {
      const text = String(payload.text ?? "").slice(0, CHAT_MAX);
      if (!text) return;
      push({ nick: String(payload.nick ?? "?").slice(0, 12), text });
      if (others.has(payload.k)) said.set(payload.k, { text, until: performance.now() + BUBBLE_MS });
    });
    ch.on("broadcast", { event: "emote" }, ({ payload }) => {
      const e = String(payload.e ?? "");
      if (EMOTES.includes(e) && others.has(payload.k)) emoted.set(payload.k, { e, at: performance.now() });
    });
    const trackMe = () =>
      ch.track({ nick, color, x: Math.round(me.x), y: Math.round(me.y), av: avRef.current } satisfies Meta);
    retrack.current = () => {
      if (joined) trackMe().catch(() => {});
    };
    ch.subscribe(async (s) => {
      if (s === "SUBSCRIBED") {
        joined = true;
        await trackMe();
        setStatus("on");
        sendPos();
      } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") {
        setStatus("error");
      }
    });

    // 키보드: 방향키 이동, 엔터 채팅
    const onKeyDown = (e: KeyboardEvent) => {
      if (dressingRef.current && e.key === "Escape") setDress(false);
      if (typingRef.current || dressingRef.current) return; // 입력창, 꾸미기 창이 직접 처리
      if (e.key === "Escape") {
        setHistory(false);
        setPalette(false);
      }
      const n = Number(e.key);
      if (n >= 1 && n <= EMOTES.length && !e.ctrlKey && !e.metaKey && !e.altKey) {
        sendEmote.current(EMOTES[n - 1]);
        return;
      }
      if (e.key in KEYS) {
        held.add(e.key);
        e.preventDefault();
      } else if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        openChat();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => held.delete(e.key);
    const onBlur = () => held.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    // 화면 크기 맞추기
    const cv = canvas.current!;
    const g = cv.getContext("2d")!;
    let vw = 0, vh = 0, dpr = 1;
    const fit = () => {
      const r = stage.current!.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = r.width;
      vh = r.height;
      cv.width = Math.round(vw * dpr);
      cv.height = Math.round(vh * dpr);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage.current!);

    let raf = 0;
    let last = performance.now();
    const frame = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;

      // 입력 → 내 캐릭터 이동
      let ix = stick.current.x, iy = stick.current.y;
      if (dressingRef.current) held.clear();
      if (!typingRef.current) for (const k of held) { ix += KEYS[k][0]; iy += KEYS[k][1]; }
      const len = Math.hypot(ix, iy);
      me.moving = false;
      if (len > 0.01) {
        const s = Math.min(len, 1) / len;
        const next = moveWithin(me.x, me.y, ix * s * SPEED * dt, iy * s * SPEED * dt);
        if (next.x !== me.x || next.y !== me.y) {
          movedSinceSend = true;
          me.moving = true;
        }
        me.x = next.x;
        me.y = next.y;
        me.dir = Math.atan2(iy, ix);
      }
      if (movedSinceSend && t - lastSent > SEND_EVERY) sendPos();

      // 다른 사람은 받은 위치까지 부드럽게
      const k = Math.min(1, dt * 12);
      for (const a of others.values()) {
        a.moving = Math.hypot(a.tx - a.x, a.ty - a.y) > 0.8;
        a.x += (a.tx - a.x) * k;
        a.y += (a.ty - a.y) * k;
        a.walk = a.moving ? a.walk + dt : 0;
      }
      me.walk = me.moving ? me.walk + dt : 0;

      // 카메라: 작은 화면은 살짝 멀리서 봐요
      const zoom = Math.max(0.7, Math.min(1, Math.min(vw, vh) / 560));
      const sw = vw / zoom, sh = vh / zoom;
      const cx = sw >= WORLD.w ? (WORLD.w - sw) / 2 : Math.max(0, Math.min(WORLD.w - sw, me.x - sw / 2));
      const cy = sh >= WORLD.h ? (WORLD.h - sh) / 2 : Math.max(0, Math.min(WORLD.h - sh, me.y - sh / 2));

      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = "#6f8f55";
      g.fillRect(0, 0, cv.width, cv.height);
      g.setTransform(dpr * zoom, 0, 0, dpr * zoom, -cx * dpr * zoom, -cy * dpr * zoom);
      g.imageSmoothingEnabled = false; // 도트가 뭉개지지 않게
      drawGround(g);
      const all = [...others.entries()].map(([k, a]) => ({ k, a, me: false }));
      all.push({ k: "me", a: { ...me, nick, color, tx: me.x, ty: me.y, av: avRef.current }, me: true });
      // 캐릭터와 사물을 발 위치 순서로: 나무 뒤로 가면 가려지고, 앞으로 오면 나무를 가려요
      const scene: { y: number; draw: () => void }[] = sceneObjects.map((o) => ({ y: o.y, draw: () => o.draw(g) }));
      for (const { a, me: mine } of all) {
        scene.push({
          y: a.y + 8, // 캐릭터 (x, y) 는 발보다 살짝 위
          draw: () => drawAvatar(g, { ...a, sheet: avatarSheet(a.av), frame: walkFrame(a.walk, a.moving) }, mine),
        });
      }
      scene.sort((p, q) => p.y - q.y);
      for (const it of scene) it.draw();
      // 말풍선과 이모티콘은 나무보다 위에
      for (const { k, a } of all) {
        const b = said.get(k);
        let top = headTop(a.y);
        if (b && t < b.until) {
          if (bubblesOn.current) top = drawBubble(g, a.x, top, b.text);
        } else if (b) said.delete(k);
        const em = emoted.get(k);
        if (em && t - em.at < EMOTE_MS) drawEmote(g, a.x, top, em.e, (t - em.at) / EMOTE_MS);
        else if (em) emoted.delete(k);
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      retrack.current = () => {};
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      sendChat.current = () => {};
      sendEmote.current = () => {};
      sb.removeChannel(ch);
    };
  }, [userId, nick]);

  return (
    <div ref={stage} className={`plaza-stage${immersive ? " immersive" : ""}`}>
      <canvas ref={canvas} className="plaza-canvas" />

      <ul className="plaza-log" aria-live="polite" hidden={history}>
        {lines.slice(-8).map((l) => (
          <li key={l.id} className={`${l.sys ? "sys" : ""}${!typing && now - l.at > FADE_AFTER ? " old" : ""}`}>
            {l.sys ? l.text : <><b>{l.nick}</b> {l.text}</>}
          </li>
        ))}
      </ul>

      <div className="plaza-top">
        <button type="button" className="plaza-pill bubble-toggle" onClick={toggleBubbles} aria-pressed={bubbles} title="캐릭터 위 말풍선 켜기/끄기">
          💭<span className="plaza-pill-label"> 말풍선</span>
        </button>
        <button type="button" className="plaza-pill" onClick={() => { setDress(false); setHistory((h) => !h); }} aria-pressed={history}>
          📜 기록
        </button>
        <button type="button" className="plaza-pill" onClick={() => setDress(!dressingRef.current)} aria-pressed={dressing} aria-label="꾸미기" title="캐릭터 꾸미기">
          👕<span className="plaza-pill-label"> 꾸미기</span>
        </button>
        <span className="plaza-count" title="지금 마당에 있는 사람">👥 {count}</span>
        <button type="button" className="plaza-exit" onClick={onExit}>나가기</button>
      </div>

      {dressing && (
        <div className="plaza-dress">
          <AvatarEditor inPlaza onClose={() => setDress(false)} onSaved={changeAvatar} />
        </div>
      )}

      {history && (
        <div className="plaza-history" role="dialog" aria-label="채팅 기록">
          <div className="plaza-history-head">
            <b>채팅 기록</b>
            <button type="button" onClick={() => setHistory(false)} aria-label="기록 닫기">✕</button>
          </div>
          <ul>
            {lines.length === 0 && <li className="sys">아직 대화가 없어요.</li>}
            {lines.map((l) => (
              <li key={l.id} className={l.sys ? "sys" : ""}>
                <time>{new Date(l.at).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}</time>
                {l.sys ? l.text : <><b>{l.nick}</b> {l.text}</>}
              </li>
            ))}
            <li ref={historyEnd} aria-hidden className="plaza-history-end" />
          </ul>
        </div>
      )}

      {status !== "on" && (
        <div className="plaza-status">
          {status === "connecting" ? "마당에 들어가는 중…" : "연결이 안 돼요. 나갔다가 다시 들어와 주세요."}
        </div>
      )}

      {typing ? (
        <form
          className="plaza-chat"
          onSubmit={(e) => {
            e.preventDefault();
            sendChat.current(draft);
            // 모바일은 키보드를 다시 띄우기 번거로우니 입력창을 열어 둬요
            if (immersive) {
              setDraft("");
              input.current?.focus();
            } else closeChat();
          }}
        >
          <input
            ref={input}
            autoFocus
            value={draft}
            maxLength={CHAT_MAX}
            placeholder="할 말을 쓰고 엔터 (Esc 취소)"
            enterKeyHint="send"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") closeChat();
            }}
            onBlur={() => !draft && closeChat()}
          />
          <button type="submit" className="only-touch">보내기</button>
          {immersive && (
            <button type="button" className="plaza-chat-close" onClick={closeChat} aria-label="채팅 닫기">✕</button>
          )}
        </form>
      ) : (
        <p className="plaza-help only-mouse">방향키로 움직이고, 엔터로 채팅, 숫자 1~6 이모티콘</p>
      )}

      {!typing && (
        <div className="plaza-emotes">
          {palette && (
            <div className="plaza-palette">
              {EMOTES.map((e, i) => (
                <button key={e} type="button" onClick={() => sendEmote.current(e)} title={`${e} (숫자 ${i + 1})`}>
                  {e}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="plaza-emote-toggle"
            onClick={() => setPalette((p) => !p)}
            aria-pressed={palette}
            aria-label="이모티콘"
          >
            {palette ? "✕" : "😊"}
          </button>
        </div>
      )}

      {immersive && (
        <>
          <Joystick vec={stick} />
          {!typing && (
            <button type="button" className="plaza-talk" onClick={openChat}>💬 말하기</button>
          )}
        </>
      )}
    </div>
  );
}
