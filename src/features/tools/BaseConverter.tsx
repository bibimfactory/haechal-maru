"use client";

import { useState } from "react";

type Field = "bin" | "dec";

function convert(field: Field, raw: string): { bin: string; dec: string; error?: string } {
  const value = raw.replace(/[\s_]/g, "");
  if (value === "") return { bin: "", dec: "" };
  if (field === "bin") {
    if (!/^[01]+$/.test(value)) return { bin: raw, dec: "", error: "2진수는 0과 1만 쓸 수 있어요." };
    return { bin: raw, dec: BigInt("0b" + value).toString(10) };
  }
  if (!/^\d+$/.test(value)) return { bin: "", dec: raw, error: "10진수는 0~9 숫자만 쓸 수 있어요." };
  return { bin: BigInt(value).toString(2), dec: raw };
}

export default function BaseConverter() {
  const [state, setState] = useState(() => convert("dec", "42"));

  return (
    <div className="stack">
      <label className="field">
        <span>10진수</span>
        <input inputMode="numeric" value={state.dec} onChange={(e) => setState(convert("dec", e.target.value))} placeholder="예: 42" />
      </label>
      <label className="field">
        <span>2진수</span>
        <input inputMode="numeric" value={state.bin} onChange={(e) => setState(convert("bin", e.target.value))} placeholder="예: 101010" className="mono" />
      </label>
      {state.error && <p className="error">{state.error}</p>}
      {!state.error && state.bin && <p className="hint">{state.bin.replace(/[\s_]/g, "").length}자리 2진수예요.</p>}
    </div>
  );
}
