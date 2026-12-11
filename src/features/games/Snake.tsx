"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useScoreSubmit } from "@/lib/ranking";
import ScoreNote from "@/components/social/ScoreNote";

const SIZE = 20; // 칸 수
const CELL = 20; // 칸 크기(px)
const TICK_MS = 120;
const BEST_KEY = "haechal-maru:snake:best";

type Point = { x: number; y: number };
type Dir = Point;
type Status = "ready" | "playing" | "paused" | "over";

const DIRS: Record<string, Dir> = {
  ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 },
};

function randomFood(snake: Point[]): Point {
  while (true) {
    const p = { x: Math.floor(Math.random() * SIZE), y: Math.floor(Math.random() * SIZE) };
    if (!snake.some((s) => s.x === p.x && s.y === p.y)) return p;
  }
}

function initial() {
  const snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
  return { snake, dir: { x: 1, y: 0 }, food: randomFood(snake) };
}

export default function Snake() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useRef(initial());
  const queued = useRef<Dir[]>([]);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [status, setStatus] = useState<Status>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const ranking = useScoreSubmit("snake");
  const { start: startSession, finish } = ranking;

  useEffect(() => {
    setBest(Number(localStorage.getItem(BEST_KEY) ?? 0));
  }, []);

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { snake, food } = game.current;
    ctx.fillStyle = "#fbf7ef";
    ctx.fillRect(0, 0, SIZE * CELL, SIZE * CELL);
    ctx.fillStyle = "#e4572e";
    ctx.beginPath();
    ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 2 - 3, 0, Math.PI * 2);
    ctx.fill();
    snake.forEach((p, i) => {
      ctx.fillStyle = i === 0 ? "#8a4b2a" : "#c27a4e";
      ctx.beginPath();
      ctx.roundRect(p.x * CELL + 1, p.y * CELL + 1, CELL - 2, CELL - 2, 6);
      ctx.fill();
    });
  }, []);

  const start = useCallback(() => {
    game.current = initial();
    queued.current = [];
    setScore(0);
    setStatus("playing");
    startSession();
  }, [startSession]);

  const turn = useCallback((d: Dir) => {
    const last = queued.current.at(-1) ?? game.current.dir;
    if (last.x + d.x === 0 && last.y + d.y === 0) return; // 반대 방향 금지
    if (last.x === d.x && last.y === d.y) return;
    if (queued.current.length < 3) queued.current.push(d);
  }, []);

  // 게임 루프
  useEffect(() => {
    draw();
    if (status !== "playing") return;
    const id = setInterval(() => {
      const g = game.current;
      const next = queued.current.shift();
      if (next) g.dir = next;
      const head = { x: g.snake[0].x + g.dir.x, y: g.snake[0].y + g.dir.y };
      const eats = head.x === g.food.x && head.y === g.food.y;
      const body = eats ? g.snake : g.snake.slice(0, -1);
      const hit =
        head.x < 0 || head.y < 0 || head.x >= SIZE || head.y >= SIZE ||
        body.some((p) => p.x === head.x && p.y === head.y);
      if (hit) {
        setStatus("over");
        return;
      }
      g.snake = [head, ...body];
      if (eats) {
        g.food = randomFood(g.snake);
        setScore((s) => s + 1);
      }
      draw();
    }, TICK_MS);
    return () => clearInterval(id);
  }, [status, draw]);

  // 게임이 끝나면 최고 점수 저장 + 랭킹 제출
  useEffect(() => {
    if (status !== "over") return;
    finish(score);
    const prev = Number(localStorage.getItem(BEST_KEY) ?? 0);
    if (score > prev) {
      setBest(score);
      localStorage.setItem(BEST_KEY, String(score));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // 키보드
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === " " || key === "Enter") {
        e.preventDefault();
        if (status === "playing") setStatus("paused");
        else if (status === "paused") setStatus("playing");
        else start();
        return;
      }
      const d = DIRS[key];
      if (d && status === "playing") {
        e.preventDefault();
        turn(d);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, start, turn]);

  const message =
    status === "ready" ? "시작 버튼을 눌러요" :
    status === "paused" ? "잠깐 멈춤" :
    status === "over" ? `끝! ${score}점` : null;

  return (
    <div className="snake">
      <div className="snake-score">
        <span>점수 <b>{score}</b></span>
        <span>최고 <b>{best}</b></span>
      </div>
      <div
        className="snake-board"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStart.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          // 판 위에서 밀면 바로 방향을 바꾸고, 다음 밀기를 위해 기준점을 옮겨요
          const s0 = touchStart.current;
          if (!s0 || status !== "playing") return;
          const t = e.touches[0];
          const dx = t.clientX - s0.x;
          const dy = t.clientY - s0.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          turn(Math.abs(dx) > Math.abs(dy) ? DIRS[dx > 0 ? "ArrowRight" : "ArrowLeft"] : DIRS[dy > 0 ? "ArrowDown" : "ArrowUp"]);
          touchStart.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={() => (touchStart.current = null)}
      >
        <canvas ref={canvasRef} width={SIZE * CELL} height={SIZE * CELL} />
        {message && (
          <div className="snake-overlay">
            <p>{message}</p>
            <button onClick={() => (status === "paused" ? setStatus("playing") : start())}>
              {status === "paused" ? "계속하기" : status === "over" ? "다시 하기" : "시작"}
            </button>
          </div>
        )}
      </div>
      <div className="snake-pad" aria-label="방향 버튼">
        <button onClick={() => turn(DIRS.ArrowUp)} className="up">▲</button>
        <button onClick={() => turn(DIRS.ArrowLeft)} className="left">◀</button>
        <button onClick={() => turn(DIRS.ArrowDown)} className="down">▼</button>
        <button onClick={() => turn(DIRS.ArrowRight)} className="right">▶</button>
      </div>
      {status === "over" && <ScoreNote result={ranking.last} />}
      <p className="hint only-mouse">방향키나 WASD로 움직이고, 스페이스바로 멈춰요.</p>
      <p className="hint only-touch">게임판을 밀거나 아래 버튼으로 움직여요.</p>
    </div>
  );
}
