"use client";

import { useMemo, useState } from "react";

const DAY = 24 * 60 * 60 * 1000;

function parse(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

function format(d: Date) {
  return d.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" });
}

function today() {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate());
}

function toInput(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function DDay() {
  const [target, setTarget] = useState(() => toInput(new Date(today().getTime() + 100 * DAY)));
  const [start, setStart] = useState(() => toInput(today()));
  const [offset, setOffset] = useState("100");

  const dday = useMemo(() => {
    const t = parse(target);
    if (!t) return null;
    const diff = Math.round((t.getTime() - today().getTime()) / DAY);
    return diff === 0 ? "D-Day" : diff > 0 ? `D-${diff}` : `D+${-diff}`;
  }, [target]);

  const after = useMemo(() => {
    const s = parse(start);
    const n = Number(offset);
    if (!s || !Number.isInteger(n)) return null;
    // 기념일 계산처럼 시작일을 1일째로 셀 때와, 단순히 N일 뒤를 둘 다 보여 줘요
    const plain = new Date(s.getFullYear(), s.getMonth(), s.getDate() + n);
    const counted = new Date(s.getFullYear(), s.getMonth(), s.getDate() + n - 1);
    return { plain, counted };
  }, [start, offset]);

  return (
    <div className="stack">
      <h3>디데이</h3>
      <label className="field">
        <span>목표 날짜</span>
        <input type="date" value={target} onChange={(e) => setTarget(e.target.value)} />
      </label>
      {dday && <p className="big">{dday}</p>}

      <h3>며칠 뒤는 언제?</h3>
      <label className="field">
        <span>시작 날짜</span>
        <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
      </label>
      <label className="field">
        <span>며칠 뒤</span>
        <input inputMode="numeric" value={offset} onChange={(e) => setOffset(e.target.value)} />
      </label>
      {after ? (
        <dl className="results">
          <div><dt>{offset}일 뒤</dt><dd className="small">{format(after.plain)}</dd></div>
          <div><dt>{offset}일째 (기념일)</dt><dd className="small">{format(after.counted)}</dd></div>
        </dl>
      ) : (
        <p className="error">날짜와 숫자를 확인해 주세요.</p>
      )}
    </div>
  );
}
