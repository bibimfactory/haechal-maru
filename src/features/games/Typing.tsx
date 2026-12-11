"use client";

import { useEffect, useRef, useState } from "react";
import { useScoreSubmit } from "@/lib/ranking";
import ScoreNote from "@/components/social/ScoreNote";

/** 옛 속담들. 한 판에 ROUND 개를 무작위로 골라요. */
const SENTENCES = [
  "가는 말이 고와야 오는 말이 곱다",
  "낮말은 새가 듣고 밤말은 쥐가 듣는다",
  "돌다리도 두들겨 보고 건너라",
  "천 리 길도 한 걸음부터",
  "콩 심은 데 콩 나고 팥 심은 데 팥 난다",
  "백지장도 맞들면 낫다",
  "등잔 밑이 어둡다",
  "티끌 모아 태산",
  "세 살 버릇 여든까지 간다",
  "원숭이도 나무에서 떨어질 때가 있다",
  "호랑이도 제 말 하면 온다",
  "빈 수레가 요란하다",
  "윗물이 맑아야 아랫물이 맑다",
  "소 잃고 외양간 고친다",
  "고래 싸움에 새우 등 터진다",
  "말 한마디로 천 냥 빚을 갚는다",
  "꿩 먹고 알 먹기",
  "우물 안 개구리",
  "작은 고추가 더 맵다",
  "하늘이 무너져도 솟아날 구멍이 있다",
];
const ROUND = 5;

function pick() {
  return [...SENTENCES].sort(() => Math.random() - 0.5).slice(0, ROUND);
}

function countCorrect(target: string, typed: string) {
  let n = 0;
  for (let i = 0; i < Math.min(target.length, typed.length); i++) if (target[i] === typed[i]) n++;
  return n;
}

type Status = "ready" | "playing" | "done";

export default function Typing() {
  const [list, setList] = useState<string[]>(() => SENTENCES.slice(0, ROUND));
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [status, setStatus] = useState<Status>("ready");
  const inputRef = useRef<HTMLInputElement>(null);
  const ranking = useScoreSubmit("typing");
  const { start: startSession, finish } = ranking;

  useEffect(() => {
    if (status !== "playing" || !startedAt) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [status, startedAt]);

  const begin = () => {
    setList(pick());
    setIndex(0);
    setTyped("");
    setCorrect(0);
    setTotal(0);
    setStartedAt(0);
    setStatus("playing");
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const onChange = (value: string) => {
    if (status !== "playing") return;
    if (!startedAt) {
      setStartedAt(Date.now());
      setNow(Date.now());
      startSession();
    }
    setTyped(value);
    // 문장을 정확히 다 치면 Enter 없이 다음 줄로 (폰 키보드 배려)
    if (value === list[index]) submitLine(value);
  };

  const submitLine = (value = typed) => {
    if (status !== "playing" || !value) return;
    const target = list[index];
    const c = correct + countCorrect(target, value);
    const t = total + Math.max(target.length, value.length);
    setCorrect(c);
    setTotal(t);
    setTyped("");
    if (index + 1 < list.length) {
      setIndex(index + 1);
    } else {
      setNow(Date.now());
      setStatus("done");
      finish(c, { accuracy: Math.round((c / t) * 100) });
    }
  };

  const minutes = startedAt ? Math.max((now - startedAt) / 60000, 1 / 600) : 0;
  const cpm = minutes ? Math.round(correct / minutes) : 0;
  const accuracy = total ? Math.round((correct / total) * 100) : 100;
  const target = list[index] ?? "";

  return (
    <div className="typing">
      <div className="mines-bar">
        <span>{Math.min(index + 1, list.length)} / {list.length}</span>
        <span>타수 <b>{cpm}</b></span>
        <span>정확도 <b>{accuracy}%</b></span>
      </div>

      {status === "ready" && <button onClick={begin}>시작</button>}

      {status === "playing" && (
        <>
          <p className="typing-target">
            {[...target].map((ch, i) => (
              <span key={i} className={i < typed.length ? (typed[i] === ch ? "ok" : "bad") : ""}>{ch}</span>
            ))}
          </p>
          <input
            ref={inputRef}
            className="typing-input"
            value={typed}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) submitLine();
            }}
            onPaste={(e) => e.preventDefault()}
            placeholder="위 문장을 따라 쳐요"
            enterKeyHint="next"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <button className="btn-ghost" onClick={() => submitLine()} disabled={!typed}>다음 줄</button>
        </>
      )}

      {status === "done" && (
        <>
          <p className="big">분당 {cpm}타 · 정확도 {accuracy}%</p>
          <ScoreNote result={ranking.last} />
          <button onClick={begin}>다시 하기</button>
        </>
      )}
      <p className="hint">문장을 똑같이 치면 자동으로 다음 줄로 넘어가요. 틀린 채로 넘기려면 Enter나 다음 줄 버튼을 눌러요. 타수는 1분 동안 맞게 친 글자 수예요.</p>
    </div>
  );
}
