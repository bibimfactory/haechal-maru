"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useScoreSubmit } from "@/lib/ranking";
import ScoreNote from "@/components/social/ScoreNote";

const W = 9;
const H = 9;
const MINES = 10;

interface Cell {
  mine: boolean;
  open: boolean;
  flag: boolean;
  near: number;
}
type Status = "ready" | "playing" | "won" | "lost";

const emptyBoard = (): Cell[] => Array.from({ length: W * H }, () => ({ mine: false, open: false, flag: false, near: 0 }));

function neighbors(i: number) {
  const x = i % W;
  const y = Math.floor(i / W);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < W && ny < H) out.push(ny * W + nx);
    }
  return out;
}

/** 첫 칸과 그 주변에는 지뢰를 두지 않아요 */
function plantMines(board: Cell[], safe: number) {
  const banned = new Set([safe, ...neighbors(safe)]);
  let placed = 0;
  while (placed < MINES) {
    const i = Math.floor(Math.random() * W * H);
    if (banned.has(i) || board[i].mine) continue;
    board[i].mine = true;
    placed++;
  }
  board.forEach((c, i) => (c.near = neighbors(i).filter((n) => board[n].mine).length));
}

function flood(board: Cell[], start: number) {
  const stack = [start];
  while (stack.length) {
    const i = stack.pop()!;
    const c = board[i];
    if (c.open || c.flag) continue;
    c.open = true;
    if (c.near === 0 && !c.mine) stack.push(...neighbors(i));
  }
}

const NUM_COLORS = ["", "#2563eb", "#16a34a", "#dc2626", "#7c3aed", "#b45309", "#0891b2", "#111", "#666"];

export default function Minesweeper() {
  const [board, setBoard] = useState<Cell[]>(emptyBoard);
  const [status, setStatus] = useState<Status>("ready");
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [flagMode, setFlagMode] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const ranking = useScoreSubmit("minesweeper");
  const { start: startSession, finish } = ranking;

  useEffect(() => {
    if (status !== "playing") return;
    const id = setInterval(() => setElapsed(Date.now() - startedAt), 100);
    return () => clearInterval(id);
  }, [status, startedAt]);

  const reset = useCallback(() => {
    setBoard(emptyBoard());
    setStatus("ready");
    setElapsed(0);
  }, []);

  const open = (i: number) => {
    if (status === "won" || status === "lost") return;
    const next = board.map((c) => ({ ...c }));
    let t0 = startedAt;
    if (status === "ready") {
      plantMines(next, i);
      t0 = Date.now();
      setStartedAt(t0);
      setStatus("playing");
      startSession();
    }
    const cell = next[i];
    if (cell.flag) return;

    // 이미 열린 숫자 칸을 누르면, 주변 깃발 수가 맞을 때 나머지를 한 번에 열어요
    const targets = cell.open && cell.near > 0 && neighbors(i).filter((n) => next[n].flag).length === cell.near
      ? neighbors(i).filter((n) => !next[n].open && !next[n].flag)
      : cell.open ? [] : [i];

    for (const t of targets) {
      if (next[t].mine) {
        next.forEach((c) => c.mine && (c.open = true));
        setBoard(next);
        setStatus("lost");
        return;
      }
      flood(next, t);
    }
    setBoard(next);
    if (next.every((c) => c.mine || c.open)) {
      const time = Date.now() - t0;
      setElapsed(time);
      setStatus("won");
      finish(time);
    }
  };

  const toggleFlag = (i: number) => {
    if (status !== "playing" || board[i].open) return;
    setBoard((b) => b.map((c, j) => (j === i ? { ...c, flag: !c.flag } : c)));
  };

  const flag = (e: React.MouseEvent, i: number) => {
    e.preventDefault();
    // 터치에서 길게 누르면 contextmenu 도 함께 오므로, 이미 꽂았으면 무시
    if (longPressed.current) return;
    toggleFlag(i);
  };

  // 폰: 0.4초 길게 누르면 깃발
  const pressStart = (i: number) => {
    longPressed.current = false;
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      toggleFlag(i);
      navigator.vibrate?.(30);
    }, 400);
  };
  const pressEnd = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };

  const tap = (i: number) => {
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    if (flagMode && status === "playing" && !board[i].open) return toggleFlag(i);
    open(i);
  };

  const flags = board.filter((c) => c.flag).length;

  return (
    <div className="mines">
      <div className="mines-bar">
        <span>💣 {MINES - flags}</span>
        <button className="btn-ghost" onClick={reset}>{status === "lost" ? "😵" : status === "won" ? "😎" : "🙂"} 새 판</button>
        <span>⏱ {(elapsed / 1000).toFixed(1)}</span>
      </div>
      <div className="mines-grid" style={{ gridTemplateColumns: `repeat(${W}, 32px)` }}>
        {board.map((c, i) => (
          <button
            key={i}
            className={`mine-cell${c.open ? " open" : ""}${c.open && c.mine ? " boom" : ""}`}
            onClick={() => tap(i)}
            onContextMenu={(e) => flag(e, i)}
            onTouchStart={() => pressStart(i)}
            onTouchEnd={pressEnd}
            onTouchMove={pressEnd}
            style={c.open && c.near ? { color: NUM_COLORS[c.near] } : undefined}
          >
            {c.open ? (c.mine ? "💣" : c.near || "") : c.flag ? "🚩" : ""}
          </button>
        ))}
      </div>
      <button className={`btn-ghost only-touch${flagMode ? " active" : ""}`} onClick={() => setFlagMode((m) => !m)}>
        {flagMode ? "🚩 깃발 모드 켜짐" : "🚩 깃발 모드"}
      </button>
      {status === "won" && <p className="big">성공! {(elapsed / 1000).toFixed(1)}초</p>}
      {status === "lost" && <p className="big">펑! 다시 해 볼까요?</p>}
      {status === "won" && <ScoreNote result={ranking.last} />}
      <p className="hint only-mouse">왼쪽 클릭으로 열고, 오른쪽 클릭으로 깃발을 꽂아요. 숫자 칸을 누르면 주변을 한 번에 열어요.</p>
      <p className="hint only-touch">탭해서 열고, 길게 누르거나 깃발 모드에서 탭하면 깃발을 꽂아요.</p>
    </div>
  );
}
