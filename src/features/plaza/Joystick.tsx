"use client";

import { useRef, useState, type MutableRefObject } from "react";

const MAX = 44; // 손잡이가 움직이는 최대 거리(px)

/** 모바일용 가상 조이스틱. 누른 채로 끌면 vec 에 -1~1 방향 값을 넣어요. */
export default function Joystick({ vec }: { vec: MutableRefObject<{ x: number; y: number }> }) {
  const base = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  function update(clientX: number, clientY: number) {
    const r = base.current!.getBoundingClientRect();
    let dx = clientX - (r.left + r.width / 2);
    let dy = clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > MAX) {
      dx = (dx / len) * MAX;
      dy = (dy / len) * MAX;
    }
    setKnob({ x: dx, y: dy });
    // 가운데 살짝은 무시해서 손가락 떨림에 움직이지 않게
    vec.current = len < 8 ? { x: 0, y: 0 } : { x: dx / MAX, y: dy / MAX };
  }

  function end(e: React.PointerEvent) {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    vec.current = { x: 0, y: 0 };
  }

  return (
    <div
      ref={base}
      className="plaza-stick"
      onPointerDown={(e) => {
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => e.pointerId === pointer.current && update(e.clientX, e.clientY)}
      onPointerUp={end}
      onPointerCancel={end}
      aria-label="이동 조이스틱"
    >
      <div className="plaza-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}
