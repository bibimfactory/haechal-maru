"use client";

import { useEffect, useState } from "react";
import { useScoreSubmit } from "@/lib/ranking";
import ScoreNote from "@/components/social/ScoreNote";

const N = 4;
const SOLVED = [...Array.from({ length: N * N - 1 }, (_, i) => i + 1), 0];

/** 맞춘 상태에서 빈칸을 무작위로 움직여 섞어요. 그래서 항상 풀 수 있어요. */
function shuffled(): number[] {
  const a = [...SOLVED];
  let blank = a.length - 1;
  let prev = -1;
  for (let k = 0; k < 300; k++) {
    const opts = movable(blank).filter((i) => i !== prev);
    const pick = opts[Math.floor(Math.random() * opts.length)];
    [a[blank], a[pick]] = [a[pick], a[blank]];
    prev = blank;
    blank = pick;
  }
  return isSolved(a) ? shuffled() : a;
}

function movable(blank: number) {
  const x = blank % N;
  const y = Math.floor(blank / N);
  const out: number[] = [];
  if (x > 0) out.push(blank - 1);
  if (x < N - 1) out.push(blank + 1);
  if (y > 0) out.push(blank - N);
  if (y < N - 1) out.push(blank + N);
  return out;
}

const isSolved = (a: number[]) => a.every((v, i) => v === SOLVED[i]);

type Status = "ready" | "playing" | "won";

export default function SlidePuzzle() {
  const [tiles, setTiles] = useState<number[]>(SOLVED);
  const [status, setStatus] = useState<Status>("ready");
  const [moves, setMoves] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const ranking = useScoreSubmit("slide");
  const { start: startSession, finish } = ranking;

  useEffect(() => {
    if (status !== "playing" || !startedAt) return;
    const id = setInterval(() => setElapsed(Date.now() - startedAt), 100);
    return () => clearInterval(id);
  }, [status, startedAt]);

  const newGame = () => {
    setTiles(shuffled());
    setMoves(0);
    setElapsed(0);
    setStartedAt(0);
    setStatus("playing");
  };

  const move = (i: number) => {
    if (status !== "playing") return;
    const blank = tiles.indexOf(0);
    if (!movable(blank).includes(i)) return;
    // 첫 이동부터 시간을 재요
    let t0 = startedAt;
    if (!t0) {
      t0 = Date.now();
      setStartedAt(t0);
      startSession();
    }
    const next = [...tiles];
    [next[blank], next[i]] = [next[i], next[blank]];
    setTiles(next);
    setMoves((m) => m + 1);
    if (isSolved(next)) {
      const time = Date.now() - t0;
      setElapsed(time);
      setStatus("won");
      finish(time, { moves: moves + 1 });
    }
  };

  return (
    <div className="slide">
      <div className="mines-bar">
        <span>이동 {moves}</span>
        <button className="btn-ghost" onClick={newGame}>{status === "ready" ? "시작" : "새로 섞기"}</button>
        <span>⏱ {(elapsed / 1000).toFixed(1)}</span>
      </div>
      <div className="slide-grid" style={{ gridTemplateColumns: `repeat(${N}, 64px)` }}>
        {tiles.map((v, i) => (
          <button key={i} className={`slide-tile${v === 0 ? " blank" : ""}`} onClick={() => move(i)} disabled={v === 0}>
            {v || ""}
          </button>
        ))}
      </div>
      {status === "won" && <p className="big">완성! {(elapsed / 1000).toFixed(1)}초, {moves}번 이동</p>}
      {status === "won" && <ScoreNote result={ranking.last} />}
      <p className="hint">빈칸 옆 숫자를 눌러 밀어요. 1부터 15까지 차례대로 맞추면 끝!</p>
    </div>
  );
}
