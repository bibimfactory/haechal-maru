/**
 * 도트 아바타: 파츠 PNG(public/avatar)를 색 입혀 겹쳐서 시트 한 장으로 만들어요.
 * 규격과 겹침 순서는 public/avatar/manifest.json 과 설계 문서를 따라요.
 */

interface Layer { file: string; z: number; tint: boolean }
interface Item { id: string; slot: Slot; name: string; layers: Layer[] }
interface Manifest {
  frame: { w: number; h: number; cols: number; rows: number; footX: number; footY: number };
  palette: { skin: string[]; hair: string[]; cloth: string[] };
  items: Item[];
}

export type Slot = "body" | "face" | "hair" | "top" | "bottom" | "shoes";

/** 아바타 설정. 마당 접속자끼리 주고받으니 짧게 둬요. 색은 팔레트 번호예요. */
export interface AvatarConfig {
  hair: string; hairColor: number;
  top: string; topColor: number;
  bottom: string; bottomColor: number;
  shoes: string; shoesColor: number;
  skin: number;
}

export const FRAME = { w: 64, h: 96, footX: 32, footY: 90 };
/** 행 번호: 앞(아래), 왼쪽, 오른쪽, 뒤(위) */
export const DIR = { down: 0, left: 1, right: 2, up: 3 } as const;

const ITEMS_BY_SLOT: Record<Exclude<Slot, "body" | "face">, string[]> = {
  hair: ["hair-short", "hair-bob", "hair-long"],
  top: ["top-tee", "top-hood", "top-jeogori"],
  bottom: ["bottom-pants", "bottom-shorts", "bottom-skirt"],
  shoes: ["shoes-sneaker", "shoes-gomusin"],
};

function hash(s: string) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** 꾸미기 전에는 사용자마다 늘 같은 모습을 골라 줘요 */
export function defaultAvatar(userId: string): AvatarConfig {
  let h = hash(userId);
  const pick = (n: number) => {
    const v = h % n;
    h = (Math.floor(h / n) ^ hash(String(h))) >>> 0;
    return v;
  };
  return {
    hair: ITEMS_BY_SLOT.hair[pick(3)], hairColor: pick(10),
    top: ITEMS_BY_SLOT.top[pick(3)], topColor: pick(12),
    bottom: ITEMS_BY_SLOT.bottom[pick(3)], bottomColor: pick(12),
    shoes: ITEMS_BY_SLOT.shoes[pick(2)], shoesColor: pick(12),
    skin: pick(6),
  };
}

/** 받은 값이 이상하면 기본값으로 바꿔요 (다른 사람이 보낸 값이니까요) */
export function sanitizeAvatar(raw: unknown, fallback: AvatarConfig): AvatarConfig {
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;
  const item = (slot: keyof typeof ITEMS_BY_SLOT, v: unknown) =>
    typeof v === "string" && ITEMS_BY_SLOT[slot].includes(v) ? v : fallback[slot];
  const num = (v: unknown, max: number, fb: number) =>
    Number.isInteger(v) && (v as number) >= 0 && (v as number) < max ? (v as number) : fb;
  return {
    hair: item("hair", r.hair), hairColor: num(r.hairColor, 10, fallback.hairColor),
    top: item("top", r.top), topColor: num(r.topColor, 12, fallback.topColor),
    bottom: item("bottom", r.bottom), bottomColor: num(r.bottomColor, 12, fallback.bottomColor),
    shoes: item("shoes", r.shoes), shoesColor: num(r.shoesColor, 12, fallback.shoesColor),
    skin: num(r.skin, 6, fallback.skin),
  };
}

// ---------------------------------------------------------------- 불러오기
let manifest: Manifest | null = null;
let loading: Promise<void> | null = null;
const images = new Map<string, HTMLImageElement>();

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** 파츠를 한 번만 불러와요. 다 불러오면 onReady 를 불러요. */
export function loadAvatarParts(): Promise<void> {
  if (!loading) {
    loading = (async () => {
      const res = await fetch("/avatar/manifest.json");
      const m = (await res.json()) as Manifest;
      await Promise.all(
        m.items.flatMap((it) => it.layers.map(async (l) => images.set(l.file, await loadImage(`/avatar/${l.file}`)))),
      );
      manifest = m;
    })().catch((e) => {
      loading = null;
      throw e;
    });
  }
  return loading;
}

/** 꾸미기 화면용 목록: 부위별 아이템 이름과 팔레트. 파츠를 아직 못 불러왔으면 null */
export function avatarCatalog() {
  if (!manifest) return null;
  const bySlot = (slot: keyof typeof ITEMS_BY_SLOT) =>
    ITEMS_BY_SLOT[slot].map((id) => ({ id, name: manifest!.items.find((it) => it.id === id)?.name ?? id }));
  return {
    hair: bySlot("hair"), top: bySlot("top"), bottom: bySlot("bottom"), shoes: bySlot("shoes"),
    palette: manifest.palette,
  };
}

// ---------------------------------------------------------------- 색 입히기와 합성
function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** 회색 명암 그림에 색을 입혀요: 회색 200 = 고른 색 그대로, 더 밝으면 하이라이트 */
function tinted(img: HTMLImageElement, hex: string) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height);
  const [r, gg, b] = hexToRgb(hex);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const k = px[i] / 200;
    px[i] = Math.min(255, r * k);
    px[i + 1] = Math.min(255, gg * k);
    px[i + 2] = Math.min(255, b * k);
  }
  g.putImageData(data, 0, 0);
  return c;
}

const sheets = new Map<string, HTMLCanvasElement>();

/** 설정에 맞는 시트(192x384)를 만들어요. 파츠를 아직 못 불러왔으면 null */
export function avatarSheet(cfg: AvatarConfig): HTMLCanvasElement | null {
  if (!manifest) return null;
  const key = JSON.stringify(cfg);
  const cached = sheets.get(key);
  if (cached) return cached;

  const { palette } = manifest;
  const equip: [string, string | null][] = [
    ["body-base", palette.skin[cfg.skin]],
    ["face-smile", null],
    [cfg.hair, palette.hair[cfg.hairColor]],
    [cfg.top, palette.cloth[cfg.topColor]],
    [cfg.bottom, palette.cloth[cfg.bottomColor]],
    [cfg.shoes, palette.cloth[cfg.shoesColor]],
  ];
  const layers: { z: number; img: CanvasImageSource }[] = [];
  for (const [id, color] of equip) {
    const item = manifest.items.find((it) => it.id === id);
    if (!item) continue;
    for (const l of item.layers) {
      const img = images.get(l.file);
      if (!img) continue;
      layers.push({ z: l.z, img: l.tint && color ? tinted(img, color) : img });
    }
  }
  layers.sort((a, b) => a.z - b.z);

  const { w, h, cols, rows } = manifest.frame;
  const c = document.createElement("canvas");
  c.width = w * cols;
  c.height = h * rows;
  const g = c.getContext("2d")!;
  for (const l of layers) g.drawImage(l.img, 0, 0);
  sheets.set(key, c);
  if (sheets.size > 64) sheets.delete(sheets.keys().next().value!);
  return c;
}

/** 각도(라디안) → 행 번호 */
export function dirRow(angle: number) {
  const deg = (angle * 180) / Math.PI;
  if (deg > -45 && deg <= 45) return DIR.right;
  if (deg > 45 && deg <= 135) return DIR.down;
  if (deg > -135 && deg <= -45) return DIR.up;
  return DIR.left;
}

/** 걷는 중이면 서기 → A → 서기 → B 를 반복해요 */
export function walkFrame(walkTime: number, moving: boolean) {
  if (!moving) return 0;
  return [0, 1, 0, 2][Math.floor(walkTime * 8) % 4];
}

/** 발끝이 (x, footY) 에 오도록 한 칸을 그려요 */
export function drawSprite(
  g: CanvasRenderingContext2D, sheet: CanvasImageSource, x: number, footY: number, row: number, frame: number,
) {
  g.drawImage(
    sheet,
    frame * FRAME.w, row * FRAME.h, FRAME.w, FRAME.h,
    Math.round(x - FRAME.footX), Math.round(footY - FRAME.footY), FRAME.w, FRAME.h,
  );
}
