"use client";

import { useMemo, useState } from "react";

/** 자기소개서 사이트들이 흔히 쓰는 방식: 한글 등 2바이트, 영문·숫자·공백 1바이트 */
function legacyBytes(text: string) {
  let n = 0;
  for (const ch of text) n += ch.charCodeAt(0) > 127 ? 2 : 1;
  return n;
}

export default function CharCount() {
  const [text, setText] = useState("");

  const stats = useMemo(() => {
    const chars = [...text];
    return {
      withSpaces: chars.length,
      withoutSpaces: chars.filter((c) => !/\s/.test(c)).length,
      words: text.trim() ? text.trim().split(/\s+/).length : 0,
      lines: text ? text.split("\n").length : 0,
      utf8: new TextEncoder().encode(text).length,
      legacy: legacyBytes(text),
    };
  }, [text]);

  return (
    <div className="stack wide">
      <textarea className="textarea" rows={10} value={text} placeholder="여기에 글을 붙여 넣으세요" onChange={(e) => setText(e.target.value)} />
      <dl className="results">
        <div><dt>공백 포함</dt><dd>{stats.withSpaces.toLocaleString("ko-KR")}자</dd></div>
        <div><dt>공백 제외</dt><dd>{stats.withoutSpaces.toLocaleString("ko-KR")}자</dd></div>
        <div><dt>단어</dt><dd>{stats.words.toLocaleString("ko-KR")}개</dd></div>
        <div><dt>줄</dt><dd>{stats.lines.toLocaleString("ko-KR")}줄</dd></div>
        <div><dt>바이트 (한글 2)</dt><dd>{stats.legacy.toLocaleString("ko-KR")}</dd></div>
        <div><dt>바이트 (UTF-8)</dt><dd>{stats.utf8.toLocaleString("ko-KR")}</dd></div>
      </dl>
      <div className="row">
        <button className="btn-ghost" onClick={() => setText("")} disabled={!text}>지우기</button>
      </div>
    </div>
  );
}
