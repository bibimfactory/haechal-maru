import { dirRow, drawSprite, FRAME } from "./avatar";

import map from "./map.json";

/** 마당 지도: 크기, 부딪히는 곳, 그리기. 좌표는 지도 기준(px)이에요.
 * 바닥과 사물 그림은 scripts/plaza/generate.py 가 만들어요. */

export const WORLD = map.world;
export const SPEED = 190; // 초당 이동 거리
export const RADIUS = 12; // 발 주변 부딪힘 반지름

const { circles, rects, ellipses } = map.colliders;
const B = map.bounds;

/** 다음 위치로 갈 수 있으면 true */
function free(x: number, y: number) {
  if (x < B.left || y < B.top || x > B.right || y > B.bottom) return false;
  for (const c of circles) if (Math.hypot(x - c.x, y - c.y) < c.r + RADIUS) return false;
  for (const e of ellipses) {
    const px = (x - e.x) / (e.rx + RADIUS * 0.5), py = (y - e.y) / (e.ry + RADIUS * 0.5);
    if (px * px + py * py < 1) return false;
  }
  for (const r of rects) {
    if (x > r.x - RADIUS && x < r.x + r.w + RADIUS && y > r.y - RADIUS / 2 && y < r.y + r.h + RADIUS / 2) return false;
  }
  return true;
}

/** (dx, dy) 방향으로 움직여요. 막히면 벽을 따라 미끄러져요. */
export function moveWithin(x: number, y: number, dx: number, dy: number) {
  if (free(x + dx, y + dy)) return { x: x + dx, y: y + dy };
  if (dx && free(x + dx, y)) return { x: x + dx, y };
  if (dy && free(x, y + dy)) return { x, y: y + dy };
  return { x, y };
}

/** 마루 계단 앞의 빈 자리 */
export function spawnPoint() {
  const s = map.spawn;
  for (let i = 0; i < 50; i++) {
    const x = s.x + Math.random() * s.w;
    const y = s.y + Math.random() * s.h;
    if (free(x, y)) return { x, y };
  }
  return { x: s.x + s.w / 2, y: s.y + s.h / 2 };
}

// ---------------------------------------------------------------- 그림 불러오기
const images = new Map<string, HTMLImageElement>();
function img(src: string) {
  let im = images.get(src);
  if (!im) {
    im = new Image();
    im.src = src;
    images.set(src, im);
  }
  return im.complete && im.naturalWidth ? im : null;
}

/** 바닥 한 장. 불러오는 중에는 풀색으로 칠해요. */
export function drawGround(g: CanvasRenderingContext2D) {
  const im = img(map.ground);
  if (im) g.drawImage(im, 0, 0);
  else {
    g.fillStyle = "#8cc25a";
    g.fillRect(0, 0, WORLD.w, WORLD.h);
  }
}

export interface SceneObject { y: number; draw: (g: CanvasRenderingContext2D) => void }

/** 나무, 평상 같은 사물. 캐릭터와 함께 발 위치(y) 순서로 그려서 앞뒤가 가려지게 해요. */
export const sceneObjects: SceneObject[] = map.objects.map((o) => ({
  y: o.y,
  draw: (g) => {
    const im = img(o.sprite);
    if (im) g.drawImage(im, o.x - o.ax, o.y - o.ay);
  },
}));

const COLORS = ["#e07a5f", "#3d85c6", "#81b29a", "#f2cc8f", "#9b72cf", "#e56b9b", "#5fb3b3", "#f4a259"];

/** 사용자마다 늘 같은 색 */
export function colorFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return COLORS[Math.abs(h) % COLORS.length];
}

/** 캐릭터의 (x, y) 는 발 위치예요. 시트가 없으면(불러오는 중) 동그라미로 그려요. */
export function drawAvatar(
  g: CanvasRenderingContext2D,
  a: { x: number; y: number; color: string; nick: string; dir: number; sheet: CanvasImageSource | null; frame: number },
  me: boolean,
) {
  const foot = a.y + 8;
  g.fillStyle = "rgba(0,0,0,.2)";
  g.beginPath();
  g.ellipse(a.x, foot, 15, 5, 0, 0, Math.PI * 2);
  g.fill();
  if (a.sheet) {
    drawSprite(g, a.sheet, a.x, foot, dirRow(a.dir), a.frame);
  } else {
    g.fillStyle = a.color;
    g.beginPath();
    g.arc(a.x, a.y - 12, RADIUS, 0, Math.PI * 2);
    g.fill();
  }
  g.font = "600 13px system-ui, sans-serif";
  g.textAlign = "center";
  const w = g.measureText(a.nick).width + 10;
  g.fillStyle = me ? "rgba(138,75,42,.9)" : "rgba(255,255,255,.85)";
  g.beginPath();
  g.roundRect(a.x - w / 2, foot + 4, w, 19, 9);
  g.fill();
  g.fillStyle = me ? "#fff" : "#2b2420";
  g.fillText(a.nick, a.x, foot + 18);
}

/** 머리 꼭대기 바로 위 y (말풍선, 이모티콘 자리) */
export function headTop(y: number) {
  return y + 8 - FRAME.footY + 10;
}

export const EMOTE_MS = 2200;

/** 글자를 maxW 폭에 맞춰 줄바꿈. 최대 3줄, 넘치면 … */
function wrap(g: CanvasRenderingContext2D, text: string, maxW: number) {
  const out: string[] = [];
  let line = "";
  for (const ch of text) {
    if (g.measureText(line + ch).width > maxW) {
      out.push(line);
      line = ch.trim() ? ch : "";
      if (out.length === 3) break;
    } else line += ch;
  }
  if (out.length < 3 && line) out.push(line);
  else if (out.length === 3 && (line || out.join("").length < [...text].length)) {
    out[2] = out[2].slice(0, -1) + "…";
  }
  return out;
}

/** (x, bottom) 위에 말풍선을 그리고, 그 위쪽 y 를 돌려줘요 */
export function drawBubble(g: CanvasRenderingContext2D, x: number, bottom: number, text: string) {
  g.font = "500 13px system-ui, sans-serif";
  const lines = wrap(g, text, 170);
  const lh = 17;
  const w = Math.max(...lines.map((l) => g.measureText(l).width)) + 18;
  const h = lines.length * lh + 10;
  const top = bottom - 8 - h;
  g.fillStyle = "rgba(255,255,255,.96)";
  g.strokeStyle = "rgba(43,36,32,.25)";
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(x - w / 2, top, w, h, 10);
  g.moveTo(x - 6, top + h);
  g.lineTo(x, top + h + 7);
  g.lineTo(x + 6, top + h);
  g.fill();
  g.stroke();
  // 꼬리와 몸통 사이 선 지우기
  g.fillRect(x - 5, top + h - 2, 10, 3);
  g.fillStyle = "#2b2420";
  g.textAlign = "center";
  lines.forEach((l, i) => g.fillText(l, x, top + 5 + lh * (i + 1) - 4));
  return top - 2;
}

/** 이모티콘이 위로 떠오르며 사라져요. p 는 0~1 진행도 */
export function drawEmote(g: CanvasRenderingContext2D, x: number, bottom: number, e: string, p: number) {
  const pop = p < 0.15 ? 0.6 + (p / 0.15) * 0.5 : 1.1 - Math.min(0.1, (p - 0.15) * 0.5);
  g.save();
  g.globalAlpha = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
  g.font = `${Math.round(30 * pop)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  g.textAlign = "center";
  g.fillText(e, x, bottom - 4 - p * 26);
  g.restore();
}
