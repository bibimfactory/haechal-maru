"""
어우러마당 배경 생성기: 3/4 시점 도트 (32px 타일, 빛은 왼쪽 위).

만드는 것
  public/plaza/ground.png      바닥 한 장 (풀, 흙길, 마루, 연못, 그림자, 울타리)
  public/plaza/obj-*.png       키 큰 사물 (나무, 평상, 장독대, 바위) - 캐릭터와 발 위치 순서로 겹쳐 그려요
  src/features/plaza/map.json  사물 위치, 부딪히는 영역, 시작 위치

실행: python3 scripts/plaza/generate.py
"""
import json
import math
import os
import random
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
OUT = os.path.join(ROOT, "public", "plaza")
MAP_JSON = os.path.join(ROOT, "src", "features", "plaza", "map.json")

T = 32
COLS, ROWS = 50, 34
WW, WH = COLS * T, ROWS * T  # 1600 x 1088

rng = random.Random(7)


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


GRASS = rgb("#8cc25a")
GRASS_D = rgb("#76ab4a")
GRASS_L = rgb("#a6d672")
GRASS_SH = rgb("#6c9a44")  # 그림자 진 풀
DIRT = rgb("#dcbb80")
DIRT_D = rgb("#c29a5e")
DIRT_L = rgb("#ecd3a0")
DIRT_EDGE = rgb("#b98f57")
WOOD = rgb("#c9935c")
WOOD_D = rgb("#9c6b3c")
WOOD_L = rgb("#ddb07c")
WOOD_DD = rgb("#6e4826")
WATER = rgb("#6fb3d9")
WATER_D = rgb("#4f8fb8")
WATER_L = rgb("#bfe3f5")
BANK = rgb("#8a6a45")
OUTLINE = rgb("#3e2c1e")


# ---------------------------------------------------------------- 공통
def shaded(mask_fn, w, h, pal, texture=0.0, seed=0):
    """mask_fn(x,y)->bool 인 모양을 윤곽선/하이라이트/그림자로 칠해요.
    pal = (윤곽, 어두움, 기본, 밝음)"""
    r = random.Random(seed)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    inside = lambda x, y: 0 <= x < w and 0 <= y < h and mask_fn(x, y)
    for y in range(h):
        for x in range(w):
            if not inside(x, y):
                continue
            if not (inside(x - 1, y) and inside(x + 1, y) and inside(x, y - 1) and inside(x, y + 1)):
                c = pal[0]
            elif not inside(x, y - 3) or not inside(x - 3, y - 1):
                c = pal[3]
            elif not inside(x + 3, y) or not inside(x, y + 3):
                c = pal[1]
            else:
                c = pal[2]
                if texture and r.random() < texture:
                    c = pal[1] if r.random() < 0.6 else pal[3]
            px[x, y] = c
    return img


def in_ellipse(cx, cy, rx, ry):
    return lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1


def union(*fns):
    return lambda x, y: any(f(x, y) for f in fns)


# ---------------------------------------------------------------- 지도 설계 (타일 좌표)
MARU = (19, 9, 31, 15)        # 마루 윗면: x0, y0, x1, y1 (끝 포함하지 않음)
MARU_FACE = 12                # 앞면 높이(px)
STEPS = (24, 26)              # 계단 칸 (x0, x1)
POND = (1190, 760, 150, 82)   # 연못 중심, 반지름
FLOWERS = [(6, 24), (12, 5), (38, 26), (44, 12), (16, 29), (33, 4)]


def is_path(tx, ty):
    # 가로 흙길 (살짝 굽이침) + 마루 앞에서 아래로 내려가는 길 + 왼쪽 위로 가는 샛길
    if 16 <= ty <= 17:
        return True
    if STEPS[0] - 1 <= tx <= STEPS[1] and ty >= MARU[3]:
        return True
    if 6 <= tx <= 7 and 4 <= ty <= 17:
        return True
    return False


def draw_ground():
    img = Image.new("RGBA", (WW, WH), GRASS)
    px = img.load()
    d = ImageDraw.Draw(img)
    # 풀 무늬
    for _ in range(4200):
        x, y = rng.randrange(WW), rng.randrange(WH)
        c = GRASS_D if rng.random() < 0.65 else GRASS_L
        px[x, y] = c
        if y + 1 < WH:
            px[x, y + 1] = c
        if rng.random() < 0.5 and x + 1 < WW and y > 0:
            px[x + 1, y - 1] = c
    # 꽃밭
    petals = [rgb("#ffffff"), rgb("#f6d65a"), rgb("#f09ab8"), rgb("#c9a2f0")]
    for fx, fy in FLOWERS:
        cx, cy = fx * T, fy * T
        for _ in range(26):
            x, y = cx + rng.randrange(-40, 40), cy + rng.randrange(-22, 22)
            c = rng.choice(petals)
            for dx, dy in ((0, 0), (1, 0), (0, 1), (-1, 0), (0, -1)):
                if 0 <= x + dx < WW and 0 <= y + dy < WH:
                    px[x + dx, y + dy] = c if (dx, dy) != (0, 0) else rgb("#f2b84a")
    # 흙길: 타일마다 칠하고, 풀과 맞닿은 가장자리는 들쭉날쭉하게
    for ty in range(ROWS):
        for tx in range(COLS):
            if not is_path(tx, ty):
                continue
            for y in range(ty * T, ty * T + T):
                for x in range(tx * T, tx * T + T):
                    lx, ly = x - tx * T, y - ty * T
                    edge = None
                    if not is_path(tx, ty - 1) and ly < 3:
                        edge = "top"
                    if not is_path(tx, ty + 1) and ly > T - 4:
                        edge = "bottom"
                    if not is_path(tx - 1, ty) and lx < 3:
                        edge = "left"
                    if not is_path(tx + 1, ty) and lx > T - 4:
                        edge = "right"
                    if edge and rng.random() < 0.45:
                        continue  # 풀이 조금 덮은 자리
                    px[x, y] = DIRT_EDGE if edge else DIRT
            for _ in range(10):  # 자갈
                x, y = tx * T + rng.randrange(3, T - 3), ty * T + rng.randrange(3, T - 3)
                px[x, y] = DIRT_D
                px[x + 1, y] = DIRT_D
                px[x, y - 1] = DIRT_L
    # 연못: 둑, 물, 먼 쪽 안쪽 벽(깊이감), 반짝임, 연잎
    cx, cy, rx, ry = POND
    for y in range(cy - ry - 6, cy + ry + 6):
        for x in range(cx - rx - 6, cx + rx + 6):
            e = ((x - cx) / (rx + 4)) ** 2 + ((y - cy) / (ry + 4)) ** 2
            if e > 1:
                continue
            ei = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if ei > 1:
                px[x, y] = BANK
                continue
            # 먼 쪽(위) 안쪽 벽: 위쪽 가장자리 근처를 어둡게
            ew = ((x - cx) / rx) ** 2 + ((y - cy - 16) / ry) ** 2
            px[x, y] = WATER_D if ew > 1 else WATER
    for _ in range(14):
        a = rng.uniform(0, math.tau)
        r = rng.uniform(0.2, 0.75)
        x, y = int(cx + math.cos(a) * rx * r), int(cy + 10 + math.sin(a) * ry * r * 0.8)
        d.line([(x, y), (x + rng.randrange(4, 10), y)], fill=WATER_L)
    for lx, ly in ((cx - 70, cy + 20), (cx + 40, cy + 34), (cx + 85, cy - 5), (cx - 20, cy - 18)):
        d.ellipse([lx - 11, ly - 7, lx + 11, ly + 7], fill=rgb("#5f9e4a"), outline=rgb("#3f7a32"))
        d.line([(lx, ly), (lx + 10, ly - 3)], fill=WATER)
    # 마루: 윗면 + 앞면(높이) + 가운데 계단
    x0, y0, x1, y1 = MARU[0] * T, MARU[1] * T, MARU[2] * T, MARU[3] * T
    d.rectangle([x0 + 6, y1, x1 + 6, y1 + MARU_FACE + 6], fill=GRASS_SH)  # 그림자
    d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=WOOD)
    for x in range(x0, x1, 16):  # 널판
        d.line([(x, y0), (x, y1 - 1)], fill=WOOD_D)
        d.line([(x + 1, y0), (x + 1, y1 - 1)], fill=WOOD_L)
    for i, y in enumerate(range(y0 + 24, y1, 48)):
        for x in range(x0 + (i % 2) * 8, x1, 32):
            d.line([(x, y), (x + 7, y)], fill=WOOD_D)
    d.rectangle([x0, y0, x1 - 1, y1 - 1], outline=WOOD_DD)
    d.line([(x0 + 1, y0 + 1), (x1 - 2, y0 + 1)], fill=WOOD_L)
    d.rectangle([x0, y1, x1 - 1, y1 + MARU_FACE], fill=WOOD_D, outline=WOOD_DD)
    for x in range(x0, x1, 64):  # 기둥
        d.rectangle([x, y1, x + 6, y1 + MARU_FACE], fill=WOOD_DD)
    sx0, sx1 = STEPS[0] * T, STEPS[1] * T
    for i in range(3):  # 계단 3칸
        yy = y1 + i * 4
        d.rectangle([sx0 + 4, yy, sx1 - 5, yy + 4], fill=WOOD_L if i % 2 == 0 else WOOD, outline=WOOD_DD)
    d.rectangle([sx0 + 4, y1 + 12, sx1 - 5, y1 + 13], fill=WOOD_DD)
    # 울타리 (가장자리)
    for x in range(0, WW, 16):
        d.rectangle([x + 2, 0, x + 7, 26], fill=WOOD, outline=WOOD_DD)
    d.rectangle([0, 8, WW, 12], fill=WOOD_D)
    d.rectangle([0, 18, WW, 21], fill=WOOD_D)
    d.rectangle([0, WH - 8, WW, WH], fill=WOOD_D)
    d.rectangle([0, 0, 5, WH], fill=WOOD_D)
    d.rectangle([WW - 6, 0, WW, WH], fill=WOOD_D)
    return img


# ---------------------------------------------------------------- 사물 그림
LEAF = (rgb("#2f5d2a"), rgb("#4a8a3a"), rgb("#62a84a"), rgb("#8cc964"))
PINE = (rgb("#1f4a33"), rgb("#2f6a45"), rgb("#3f8657"), rgb("#62a874"))
BARK = (rgb("#3e2a1a"), rgb("#6b4428"), rgb("#87593a"), rgb("#a8774f"))


def tree_round(seed):
    w, h = 104, 136
    trunk = shaded(lambda x, y: 45 <= x <= 58 and 78 <= y <= 128 or (40 <= x <= 63 and 122 <= y <= 130), w, h, BARK)
    r = random.Random(seed)
    blobs = [(52, 58, 38, 34), (30, 66, 22, 20), (74, 66, 22, 20), (52, 34, 26, 22)]
    blobs = [(bx + r.randint(-3, 3), by + r.randint(-3, 3), bw, bh) for bx, by, bw, bh in blobs]
    canopy = shaded(union(*[in_ellipse(*b) for b in blobs]), w, h, LEAF, texture=0.12, seed=seed)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    img.alpha_composite(trunk)
    img.alpha_composite(canopy)
    # 작은 열매나 꽃 몇 개
    d = ImageDraw.Draw(img)
    if seed % 2:
        for _ in range(6):
            x, y = r.randint(26, 78), r.randint(30, 80)
            if canopy.getpixel((x, y))[3]:
                d.rectangle([x, y, x + 1, y + 1], fill=rgb("#f09ab8"))
    return img, (52, 128)


def tree_pine(seed):
    w, h = 88, 144
    trunk = shaded(lambda x, y: 38 <= x <= 49 and 104 <= y <= 136, w, h, BARK)
    tiers = [(44, 12, 18, 40), (44, 36, 30, 72), (44, 62, 40, 108)]

    def tri(x, y):
        for cx, top, half, bot in tiers:
            if top <= y <= bot:
                t = (y - top) / (bot - top)
                if abs(x - cx) <= half * t + 2:
                    return True
        return False
    canopy = shaded(tri, w, h, PINE, texture=0.1, seed=seed)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    img.alpha_composite(trunk)
    img.alpha_composite(canopy)
    return img, (44, 136)


def bench():
    """평상: 윗면 + 앞면 + 다리"""
    w, h = 120, 64
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for lx in (10, w - 18):  # 다리
        d.rectangle([lx, 40, lx + 7, 60], fill=WOOD_D, outline=WOOD_DD)
    d.rectangle([4, 8, w - 5, 38], fill=WOOD, outline=WOOD_DD)
    for y in range(14, 38, 6):
        d.line([(5, y), (w - 6, y)], fill=WOOD_D)
    d.line([(5, 9), (w - 6, 9)], fill=WOOD_L)
    d.rectangle([4, 38, w - 5, 46], fill=WOOD_D, outline=WOOD_DD)  # 앞면
    return img, (60, 60)


def jars():
    """장독대: 돌 단 위에 옹기 네 개"""
    w, h = 132, 96
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    stone, stone_d, stone_l = rgb("#b8b2a6"), rgb("#8a857b"), rgb("#d6d0c4")
    d.rectangle([4, 60, w - 5, 80], fill=stone, outline=rgb("#5e5a52"))
    d.rectangle([4, 80, w - 5, 90], fill=stone_d, outline=rgb("#5e5a52"))
    for x in range(10, w - 10, 22):
        d.line([(x, 80), (x, 90)], fill=rgb("#5e5a52"))
    d.line([(5, 61), (w - 6, 61)], fill=stone_l)
    onggi = (rgb("#2e1a10"), rgb("#4f2e1c"), rgb("#6b3e26"), rgb("#94603e"))
    for cx, cy, rx, ry in ((36, 50, 22, 22), (92, 50, 22, 22), (64, 62, 18, 16), (20, 68, 12, 11)):
        jar = shaded(in_ellipse(cx, cy, rx, ry), w, h, onggi)
        img.alpha_composite(jar)
        d.ellipse([cx - rx * 0.55, cy - ry - 3, cx + rx * 0.55, cy - ry + 5], fill=onggi[3], outline=onggi[0])  # 뚜껑
        d.line([(cx - rx * 0.5, cy - ry * 0.3), (cx - rx * 0.2, cy - ry * 0.6)], fill=rgb("#c9946a"))  # 반짝
    return img, (66, 90)


def rock(seed):
    w, h = 44, 32
    pal = (rgb("#4e4a44"), rgb("#7c766c"), rgb("#9e978b"), rgb("#c4beb2"))
    r = random.Random(seed)
    img = shaded(union(in_ellipse(22, 20, 18, 10), in_ellipse(16 + r.randint(-2, 2), 15, 10, 8)), w, h, pal, texture=0.05, seed=seed)
    return img, (22, 29)


def shadow_on(ground, x, y, rx, ry):
    """사물 오른쪽 아래로 떨어지는 그림자를 바닥에 칠해요"""
    px = ground.load()
    cx, cy = x + rx * 0.25, y - ry * 0.2
    for yy in range(int(cy - ry), int(cy + ry) + 1):
        for xx in range(int(cx - rx), int(cx + rx) + 1):
            if 0 <= xx < WW and 0 <= yy < WH and ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1:
                r, g, b, a = px[xx, yy]
                px[xx, yy] = (int(r * 0.78), int(g * 0.8), int(b * 0.78), 255)


def main():
    os.makedirs(OUT, exist_ok=True)
    ground = draw_ground()
    sprites = {
        "tree-a": tree_round(1), "tree-b": tree_round(2), "pine": tree_pine(3),
        "bench": bench(), "jars": jars(), "rock-a": rock(4), "rock-b": rock(5),
    }
    for name, (img, _) in sprites.items():
        img.save(os.path.join(OUT, f"obj-{name}.png"))

    # 사물 배치: (그림, 발 x, 발 y)
    place = [
        ("tree-a", 150, 230), ("pine", 300, 180), ("tree-b", 1040, 200), ("pine", 1330, 150), ("tree-a", 1470, 260),
        ("tree-b", 120, 640), ("pine", 90, 980), ("tree-a", 560, 1010), ("tree-b", 1490, 640),
        ("pine", 1500, 1010), ("tree-a", 980, 1030), ("tree-b", 1300, 1040),
        ("bench", 360, 470), ("bench", 420, 800), ("jars", 1180, 400), ("rock-a", 1040, 780), ("rock-b", 1380, 760),
        ("rock-a", 230, 930),
    ]
    objects, circles, rects = [], [], []
    for name, x, y in place:
        img, (ax, ay) = sprites[name]
        objects.append({"sprite": f"/plaza/obj-{name}.png", "x": x, "y": y, "ax": ax, "ay": ay, "w": img.width, "h": img.height})
        if name.startswith(("tree", "pine")):
            shadow_on(ground, x, y, 34, 12)
            circles.append({"x": x, "y": y - 4, "r": 12})
        elif name == "bench":
            shadow_on(ground, x, y, 60, 12)
            rects.append({"x": x - 56, "y": y - 52, "w": 112, "h": 52})
        elif name == "jars":
            shadow_on(ground, x, y, 64, 12)
            rects.append({"x": x - 62, "y": y - 32, "w": 124, "h": 32})
        else:
            circles.append({"x": x, "y": y - 6, "r": 14})
    ground.save(os.path.join(OUT, "ground.png"), optimize=True)

    # 마루 앞면은 계단만 빼고 막아요 (위에서 아래로 뛰어내릴 수 없게)
    x0, x1, y1 = MARU[0] * T, MARU[2] * T, MARU[3] * T
    sx0, sx1 = STEPS[0] * T, STEPS[1] * T
    rects.append({"x": x0, "y": y1 - 2, "w": sx0 - x0, "h": MARU_FACE + 6})
    rects.append({"x": sx1, "y": y1 - 2, "w": x1 - sx1, "h": MARU_FACE + 6})
    cx, cy, rx, ry = POND
    data = {
        "world": {"w": WW, "h": WH},
        "ground": "/plaza/ground.png",
        "objects": objects,
        "colliders": {"circles": circles, "rects": rects, "ellipses": [{"x": cx, "y": cy, "rx": rx + 6, "ry": ry + 4}]},
        "spawn": {"x": sx0 - 40, "y": y1 + 40, "w": (sx1 - sx0) + 80, "h": 120},
        "bounds": {"left": 20, "top": 64, "right": WW - 20, "bottom": WH - 16},
    }
    with open(MAP_JSON, "w", encoding="utf-8") as fp:
        json.dump(data, fp, ensure_ascii=False, indent=1)
    print("ok", len(objects), "objects")


if __name__ == "__main__":
    main()
