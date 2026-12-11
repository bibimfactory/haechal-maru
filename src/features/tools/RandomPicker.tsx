"use client";

import { useState } from "react";

function randomInt(max: number) {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

function shuffle<T>(list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Mode = "pick" | "order" | "teams";

export default function RandomPicker() {
  const [input, setInput] = useState("짜장면\n짬뽕\n볶음밥\n비빔면");
  const [mode, setMode] = useState<Mode>("pick");
  const [count, setCount] = useState("1");
  const [result, setResult] = useState<string[][] | null>(null);

  const items = input.split("\n").map((s) => s.trim()).filter(Boolean);
  const n = Math.max(1, Number(count) || 1);

  const run = () => {
    if (items.length === 0) return setResult(null);
    const mixed = shuffle(items);
    if (mode === "pick") setResult([mixed.slice(0, Math.min(n, items.length))]);
    else if (mode === "order") setResult([mixed]);
    else {
      const teams: string[][] = Array.from({ length: Math.min(n, items.length) }, () => []);
      mixed.forEach((item, i) => teams[i % teams.length].push(item));
      setResult(teams);
    }
  };

  return (
    <div className="stack">
      <label className="field">
        <span>후보 (한 줄에 하나씩, {items.length}개)</span>
        <textarea className="textarea" rows={6} value={input} onChange={(e) => setInput(e.target.value)} />
      </label>
      <div className="row">
        {([["pick", "뽑기"], ["order", "순서 정하기"], ["teams", "팀 나누기"]] as const).map(([m, label]) => (
          <label key={m} className="radio">
            <input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} /> {label}
          </label>
        ))}
      </div>
      {mode !== "order" && (
        <label className="field">
          <span>{mode === "pick" ? "몇 개 뽑을까요?" : "몇 팀으로 나눌까요?"}</span>
          <input inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
        </label>
      )}
      <div className="row"><button onClick={run} disabled={items.length === 0}>돌리기 🎲</button></div>
      {result && (
        <div className="results-list">
          {result.map((group, i) => (
            <div key={i} className="result-group">
              {mode === "teams" && <b>{i + 1}팀</b>}
              {mode === "order" ? (
                <ol>{group.map((g) => <li key={g}>{g}</li>)}</ol>
              ) : (
                <p className="big">{group.join(", ")}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
