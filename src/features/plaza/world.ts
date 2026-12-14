import { dirRow, drawSprite, FRAME } from "./avatar";

/** 마당 지도: 크기, 장애물, 그리기. 모든 좌표는 지도 기준(px)이에요. */

export const WORLD = { w: 1600, h: 1100 };
export const SPEED = 190; // 초당 이동 거리
export const RADIUS = 16; // 캐릭터 반지름

interface Circle { x: number; y: number; r: number }
interface Rect { x: number; y: number; w: number; h: number }

const trees: Circle[] = [
  { x: 180, y: 170, r: 34 }, { x: 300, y: 110, r: 28 }, { x: 1420, y: 160, r: 36 },
  { x: 1300, y: 90, r: 26 }, { x: 140, y: 900, r: 32 }, { x: 1460, y: 940, r: 34 },
  { x: 1340, y: 1010, r: 26 }, { x: 640, y: 980, r: 28 }, { x: 980, y: 120, r: 30 },
];
const pond = { x: 1180, y: 700, rx: 150, ry: 95 };
/** 가운데 마루 (올라갈 수 있어요) */
const maru: Rect = { x: 640, y: 420, w: 320, h: 200 };
/** 평상 (부딪혀요) */
const benches: Rect[] = [
  { x: 300, y: 520, w: 110, h: 44 },
  { x: 380, y: 760, w: 110, h: 44 },
];

/** 다음 위치로 갈 수 있으면 true */
function free(x: number, y: number) {
  if (x < RADIUS || y < 76 || x > WORLD.w - RADIUS || y > WORLD.h - RADIUS) return false;
  for (const t of trees) if (Math.hypot(x - t.x, y - t.y) < t.r * 0.55 + RADIUS) return false;
  const px = (x - pond.x) / (pond.rx + RADIUS * 0.6), py = (y - pond.y) / (pond.ry + RADIUS * 0.6);
  if (px * px + py * py < 1) return false;
  for (const b of benches) {
    if (x > b.x - RADIUS && x < b.x + b.w + RADIUS && y > b.y - RADIUS && y < b.y + b.h + RADIUS) return false;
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

/** 마루 근처의 빈 자리 */
export function spawnPoint() {
  for (let i = 0; i < 50; i++) {
    const x = 800 + (Math.random() - 0.5) * 360;
    const y = 680 + Math.random() * 90;
    if (free(x, y)) return { x, y };
  }
  return { x: 800, y: 700 };
}

let ground: HTMLCanvasElement | null = null;

/** 바닥은 한 번만 그려 두고 재사용해요 */
function groundLayer() {
  if (ground) return ground;
  const c = document.createElement("canvas");
  c.width = WORLD.w;
  c.height = WORLD.h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#a9cf7f";
  g.fillRect(0, 0, WORLD.w, WORLD.h);
  // 풀 무늬
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#98c26d";
  for (let i = 0; i < 900; i++) g.fillRect(rnd() * WORLD.w, rnd() * WORLD.h, 3, 7);
  // 흙길
  g.strokeStyle = "#e2cc9c";
  g.lineCap = "round";
  g.lineWidth = 70;
  g.beginPath();
  g.moveTo(800, WORLD.h + 20);
  g.lineTo(800, 520);
  g.moveTo(-20, 520);
  g.quadraticCurveTo(400, 640, 800, 520);
  g.quadraticCurveTo(1200, 400, WORLD.w + 20, 520);
  g.stroke();
  // 연못
  g.fillStyle = "#7fb7d6";
  g.beginPath();
  g.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#5f97b8";
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = "#6aa04f";
  for (const [x, y] of [[1120, 680], [1240, 735], [1200, 650]]) {
    g.beginPath();
    g.ellipse(x, y, 16, 10, 0.4, 0, Math.PI * 2);
    g.fill();
  }
  // 마루
  g.fillStyle = "#c99a6b";
  g.fillRect(maru.x, maru.y, maru.w, maru.h);
  g.strokeStyle = "#a87a4d";
  g.lineWidth = 2;
  for (let x = maru.x + 32; x < maru.x + maru.w; x += 32) {
    g.beginPath();
    g.moveTo(x, maru.y);
    g.lineTo(x, maru.y + maru.h);
    g.stroke();
  }
  g.lineWidth = 6;
  g.strokeStyle = "#8a5a32";
  g.strokeRect(maru.x, maru.y, maru.w, maru.h);
  g.fillStyle = "#8a5a32";
  g.font = "bold 22px system-ui, sans-serif";
  g.textAlign = "center";
  g.fillText("해찰마루", maru.x + maru.w / 2, maru.y + maru.h / 2 + 8);
  // 평상
  for (const b of benches) {
    g.fillStyle = "#b07a48";
    g.fillRect(b.x, b.y, b.w, b.h);
    g.strokeStyle = "#7d522c";
    g.lineWidth = 4;
    g.strokeRect(b.x, b.y, b.w, b.h);
  }
  // 울타리
  g.strokeStyle = "#8a6a45";
  g.lineWidth = 8;
  g.strokeRect(4, 4, WORLD.w - 8, WORLD.h - 8);
  ground = c;
  return c;
}

/** 나무는 캐릭터 위에 그려서 뒤로 지나가는 느낌을 내요 */
export function drawGround(g: CanvasRenderingContext2D) {
  g.drawImage(groundLayer(), 0, 0);
}

export function drawTrees(g: CanvasRenderingContext2D) {
  for (const t of trees) {
    g.fillStyle = "#7a5230";
    g.fillRect(t.x - 6, t.y - 4, 12, 22);
    g.fillStyle = "rgba(40, 90, 40, .9)";
    g.beginPath();
    g.arc(t.x, t.y - t.r * 0.6, t.r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(90, 150, 70, .9)";
    g.beginPath();
    g.arc(t.x - t.r * 0.25, t.y - t.r * 0.8, t.r * 0.55, 0, Math.PI * 2);
    g.fill();
  }
}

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
