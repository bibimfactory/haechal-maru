"use client";

import { useMemo, useState } from "react";

const DAY = 24 * 60 * 60 * 1000;

function toLocalDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function todayString() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

export function calcAge(birth: Date, base: Date) {
  const hadBirthday =
    base.getMonth() > birth.getMonth() ||
    (base.getMonth() === birth.getMonth() && base.getDate() >= birth.getDate());
  const yearDiff = base.getFullYear() - birth.getFullYear();
  const international = yearDiff - (hadBirthday ? 0 : 1);

  let next = new Date(base.getFullYear(), birth.getMonth(), birth.getDate());
  if (next < base) next = new Date(base.getFullYear() + 1, birth.getMonth(), birth.getDate());

  return {
    international,
    korean: yearDiff + 1,
    yearAge: yearDiff,
    daysLived: Math.round((base.getTime() - birth.getTime()) / DAY),
    daysToBirthday: Math.round((next.getTime() - base.getTime()) / DAY),
  };
}

export default function AgeCalculator() {
  const [birth, setBirth] = useState("2000-01-01");
  const [base, setBase] = useState(todayString);

  const result = useMemo(() => {
    const b = toLocalDate(birth);
    const t = toLocalDate(base);
    if (!b || !t) return { error: "날짜를 끝까지 입력해 주세요." } as const;
    if (b > t) return { error: "생일이 기준일보다 늦어요." } as const;
    return calcAge(b, t);
  }, [birth, base]);

  return (
    <div className="stack">
      <label className="field">
        <span>생일</span>
        <input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} />
      </label>
      <label className="field">
        <span>기준일</span>
        <input type="date" value={base} onChange={(e) => setBase(e.target.value)} />
      </label>

      {"error" in result ? (
        <p className="error">{result.error}</p>
      ) : (
        <dl className="results">
          <div><dt>만 나이</dt><dd>{result.international}세</dd></div>
          <div><dt>세는 나이</dt><dd>{result.korean}세</dd></div>
          <div><dt>연 나이</dt><dd>{result.yearAge}세</dd></div>
          <div><dt>살아온 날</dt><dd>{result.daysLived.toLocaleString("ko-KR")}일</dd></div>
          <div><dt>다음 생일까지</dt><dd>{result.daysToBirthday === 0 ? "오늘이에요! 🎉" : `${result.daysToBirthday}일`}</dd></div>
        </dl>
      )}
    </div>
  );
}
