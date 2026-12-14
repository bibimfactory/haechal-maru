"""
해찰마루 기본 아바타 파츠 생성기.

규격: 한 칸 64x96, 시트 192x384 (3열 x 4행)
  행: 0 앞(아래), 1 왼쪽, 2 오른쪽, 3 뒤(위)
  열: 0 서 있기, 1 걷기 A, 2 걷기 B
  기준점(발끝): x=32, y=90

색을 바꿀 수 있는 파츠는 회색 명암으로 그려요. (200 = 기본색, 밝을수록 하이라이트)
고정색 파츠(얼굴, 고름 등)는 원래 색으로 그려요.

실행: python3 scripts/avatar/generate.py  →  public/avatar/ 에 PNG 와 manifest.json 이 생겨요.
"""
import json
import os
from PIL import Image, ImageDraw, ImageChops

W, H = 64, 96
COLS, ROWS = 3, 4
FRONT, LEFT, RIGHT, BACK = 0, 1, 2, 3
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "public", "avatar")

OUTLINE, SHADE, BASE, LIGHT = 76, 158, 200, 234


# ---------------------------------------------------------------- 그리기 도구
class M:
    """한 칸짜리 마스크(흑백) 위에 도형을 그리는 도우미"""

    def __init__(self):
        self.img = Image.new("L", (W, H), 0)
        self.d = ImageDraw.Draw(self.img)

    def ell(self, x0, y0, x1, y1):
        self.d.ellipse([x0, y0, x1, y1], fill=255)
        return self

    def rect(self, x0, y0, x1, y1):
        self.d.rectangle([x0, y0, x1, y1], fill=255)
        return self

    def poly(self, pts):
        self.d.polygon(pts, fill=255)
        return self

    def cut(self, other):
        self.img = ImageChops.subtract(self.img, other.img)
        self.d = ImageDraw.Draw(self.img)
        return self

    def clip(self, other):
        self.img = ImageChops.multiply(self.img, other.img)
        self.d = ImageDraw.Draw(self.img)
        return self


def shade(mask, lines=()):
    """마스크 → 회색 명암 RGBA. 가장자리 1px 은 윤곽선, 위쪽은 밝게, 오른쪽 아래는 어둡게"""
    m = mask.img.load()
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    o = out.load()
    inside = lambda x, y: 0 <= x < W and 0 <= y < H and m[x, y] > 127
    for y in range(H):
        for x in range(W):
            if not inside(x, y):
                continue
            if not (inside(x - 1, y) and inside(x + 1, y) and inside(x, y - 1) and inside(x, y + 1)):
                g = OUTLINE
            elif not inside(x, y - 2) or not inside(x - 2, y - 1):
                g = LIGHT
            elif not inside(x + 2, y) or not inside(x, y + 2):
                g = SHADE
            else:
                g = BASE
            o[x, y] = (g, g, g, 255)
    d = ImageDraw.Draw(out)
    for ln in lines:  # 주름, 이음선 같은 안쪽 선
        d.line(ln, fill=(SHADE - 20, SHADE - 20, SHADE - 20, 255))
    # 선은 마스크 안쪽만
    alpha = mask.img.point(lambda v: 255 if v > 127 else 0)
    out.putalpha(ImageChops.multiply(out.getchannel("A"), alpha))
    return out


def stack(*layers):
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for l in layers:
        if l is not None:
            out.alpha_composite(l)
    return out


def mirror(img):
    return img.transpose(Image.FLIP_LEFT_RIGHT)


def sheet(fn):
    """fn(dir, frame) -> 64x96 RGBA. 오른쪽은 왼쪽을 뒤집어서 만들어요."""
    s = Image.new("RGBA", (W * COLS, H * ROWS), (0, 0, 0, 0))
    for r in range(ROWS):
        for c in range(COLS):
            if r == RIGHT:
                left = fn(LEFT, c)
                cell = mirror(left) if left is not None else None
            else:
                cell = fn(r, c)
            if cell is not None:
                s.alpha_composite(cell, (c * W, r * H))
    return s


# ---------------------------------------------------------------- 공통 몸 치수
HEAD = (14, 12, 49, 48)  # 머리 타원 (앞, 뒤)
HEAD_SIDE = (15, 12, 49, 48)


def legs_front(frame):
    """(왼다리 끝 y, 오른다리 끝 y)"""
    return {0: (88, 88), 1: (85, 88), 2: (88, 85)}[frame]


def legs_side(frame):
    """옆모습 다리 두 개의 x 이동 (앞다리, 뒷다리)"""
    return {0: (0, 0), 1: (-5, 5), 2: (5, -5)}[frame]


def arm_swing(frame):
    return {0: 0, 1: 2, 2: -2}[frame]


# ---------------------------------------------------------------- 몸 (피부색)
def body(dr, f):
    if dr in (FRONT, BACK):
        ly, ry = legs_front(f)
        sw = arm_swing(f)
        legs = shade(M().rect(23, 68, 30, ly)), shade(M().rect(33, 68, 40, ry))
        torso = shade(M().poly([(22, 49), (41, 49), (43, 70), (20, 70)]))
        arm_l = shade(M().rect(17, 51, 21, 64 + sw).ell(16, 61 + sw, 22, 68 + sw))
        arm_r = shade(M().rect(42, 51, 46, 64 - sw).ell(41, 61 - sw, 47, 68 - sw))
        neck = shade(M().rect(28, 44, 35, 51))
        ears = None
        if dr == FRONT:
            ears = stack(shade(M().ell(11, 28, 17, 38)), shade(M().ell(46, 28, 52, 38)))
        head = shade(M().ell(*HEAD))
        return stack(*legs, torso, arm_l, arm_r, neck, ears, head)
    # 왼쪽 보기
    a, b = legs_side(f)
    back_leg = shade(M().poly([(29, 68), (35, 68), (35 + b, 88), (29 + b, 88)]))
    front_leg = shade(M().poly([(27, 68), (33, 68), (33 + a, 88), (27 + a, 88)]))
    torso = shade(M().poly([(25, 49), (39, 49), (40, 70), (24, 70)]))
    sw = arm_swing(f) * 2
    arm = shade(M().poly([(29, 51), (35, 51), (35 - sw, 64), (29 - sw, 64)]).ell(28 - sw, 61, 35 - sw, 68))
    neck = shade(M().rect(29, 44, 36, 51))
    head = shade(M().ell(*HEAD_SIDE))
    ear = shade(M().ell(34, 28, 40, 38))
    return stack(back_leg, front_leg, torso, neck, head, ear, arm)


# ---------------------------------------------------------------- 얼굴 (고정색)
EYE = (52, 36, 34, 255)
SHINE = (255, 255, 255, 255)
MOUTH = (176, 78, 74, 255)
BLUSH = (244, 168, 160, 255)


def face(dr, f):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if dr == FRONT:
        for ex in (21, 39):
            d.rectangle([ex, 30, ex + 3, 35], fill=EYE)
            d.point((ex + 1, 31), fill=SHINE)
        d.rectangle([17, 37, 19, 38], fill=BLUSH)
        d.rectangle([44, 37, 46, 38], fill=BLUSH)
        d.line([(30, 41), (33, 41)], fill=MOUTH)
        d.point((29, 40), fill=MOUTH)
        d.point((34, 40), fill=MOUTH)
        return img
    if dr == LEFT:
        d.rectangle([19, 30, 21, 35], fill=EYE)
        d.point((19, 31), fill=SHINE)
        d.rectangle([22, 37, 24, 38], fill=BLUSH)
        d.line([(17, 41), (19, 41)], fill=MOUTH)
        return img
    return None


# ---------------------------------------------------------------- 머리카락 (색 변경)
def bang_line(x, style):
    """앞머리 아래 끝 y"""
    if style == "short":
        return 25 + (2 if (x // 4) % 2 else 0)
    if style == "bob":
        return 26 + (3 if (x // 6) % 2 else 0)
    # long: 옆으로 넘긴 앞머리
    return 22 + max(0, (40 - x) // 4)


def hair_front(style):
    def fn(dr, f):
        if dr == BACK:
            m = M().ell(12, 9, 51, 46)
            if style == "short":
                m.clip(M().rect(0, 0, W, 44))
            elif style == "bob":
                m.rect(12, 28, 51, 50).cut(M().rect(0, 51, W, H))
            else:
                m.rect(11, 26, 52, 70).ell(11, 60, 52, 76).cut(M().rect(0, 74, W, H))
            lines = [((31, 12), (31, 30))] if style != "short" else []
            return shade(m, lines)
        if dr == FRONT:
            cap = M().ell(12, 9, 51, 44)
            under = M()
            for x in range(W):
                under.d.line([(x, bang_line(x, style)), (x, H)], fill=255)
            cap.cut(under)
            sides = M()
            if style == "short":
                sides.rect(12, 22, 16, 33).rect(47, 22, 51, 33)
            elif style == "bob":
                sides.rect(11, 22, 17, 47).rect(46, 22, 52, 47)
            else:
                sides.rect(11, 22, 16, 52).rect(47, 22, 52, 52)
            cap.img = ImageChops.lighter(cap.img, sides.img)
            cap.d = ImageDraw.Draw(cap.img)
            return shade(cap, [((24, 14), (21, 22)), ((38, 13), (41, 22))])
        # 왼쪽 보기: 뒤통수와 위를 덮고 이마 앞에 앞머리
        cap = M().ell(13, 9, 51, 44)
        cut = M().poly([(0, 24), (30, 24), (34, 40), (34, H), (0, H)])
        if style == "long":
            cut = M().poly([(0, 21), (26, 21), (32, 40), (32, H), (0, H)])
        cap.cut(cut)
        bang = M().poly([(14, 14), (30, 12), (28, 26), (22, 24), (17, 28), (14, 22)])
        cap.img = ImageChops.lighter(cap.img, bang.img)
        cap.d = ImageDraw.Draw(cap.img)
        if style == "bob":
            cap.rect(36, 24, 51, 47).cut(M().rect(0, 48, W, H))
        elif style == "long":
            cap.rect(37, 24, 51, 66).ell(37, 58, 51, 72).cut(M().rect(0, 70, W, H))
        return shade(cap, [((22, 13), (19, 22))])
    return fn


def hair_back(style):
    def fn(dr, f):
        if dr == BACK:
            return None
        if style == "short":
            return None
        if dr == FRONT:
            if style == "bob":
                return shade(M().rect(12, 26, 51, 48).ell(12, 40, 51, 52).cut(M().rect(0, 50, W, H)))
            return shade(M().rect(11, 24, 52, 68).ell(11, 60, 52, 74).cut(M().rect(0, 72, W, H)))
        return None
    return fn


# ---------------------------------------------------------------- 상의 (색 변경)
def top(kind):
    def fn(dr, f):
        sw = arm_swing(f)
        if dr in (FRONT, BACK):
            hem = 64 if kind == "jeogori" else 71
            torso = M().poly([(21, 48), (42, 48), (44, hem), (19, hem)])
            neck_cut = M().ell(27, 43, 36, 52) if dr == FRONT and kind != "hood" else None
            if neck_cut:
                torso.cut(neck_cut)
            if kind == "tee":
                sl = 58
                ls = M().rect(16, 50, 22, sl + sw)
                rs = M().rect(41, 50, 47, sl - sw)
            elif kind == "hood":
                ls = M().rect(16, 50, 22, 64 + sw)
                rs = M().rect(41, 50, 47, 64 - sw)
            else:  # 저고리: 넓은 소매
                ls = M().poly([(17, 50), (23, 50), (23, 60 + sw), (14, 63 + sw), (14, 56)])
                rs = M().poly([(40, 50), (46, 50), (49, 56), (49, 63 - sw), (40, 60 - sw)])
            lines = []
            if dr == FRONT and kind == "hood":
                lines = [((31, 52), (31, 70)), ((25, 62), (38, 62))]
            body_ = shade(torso, lines)
            hood = None
            if kind == "hood":
                # 앞에서는 목 둘레에 모자 끝만, 뒤에서는 등에 걸친 모자 전체
                hood = shade(M().ell(20, 42, 43, 55).cut(M().ell(*HEAD))) if dr == FRONT else shade(M().ell(19, 42, 44, 62).cut(M().ell(*HEAD)))
            return stack(shade(ls), shade(rs), body_, hood)
        # 왼쪽 보기
        hem = 64 if kind == "jeogori" else 71
        torso = M().poly([(24, 48), (40, 48), (41, hem), (23, hem)])
        s2 = sw * 2
        if kind == "tee":
            sleeve = M().poly([(28, 50), (36, 50), (36 - s2, 58), (28 - s2, 58)])
        elif kind == "hood":
            sleeve = M().poly([(28, 50), (36, 50), (36 - s2, 64), (28 - s2, 64)])
        else:
            sleeve = M().poly([(28, 50), (36, 50), (38 - s2, 61), (26 - s2, 63)])
        hood = shade(M().ell(31, 41, 44, 56)) if kind == "hood" else None
        return stack(hood, shade(torso), shade(sleeve))
    return fn


GOREUM = (196, 58, 64, 255)
DONGJEONG = (250, 248, 240, 255)


def top_fixed(kind):
    def fn(dr, f):
        if kind != "jeogori":
            return None
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        if dr == FRONT:
            d.line([(27, 48), (32, 58)], fill=DONGJEONG, width=2)
            d.line([(36, 48), (32, 58)], fill=DONGJEONG, width=2)
            d.polygon([(32, 57), (36, 59), (33, 61)], fill=GOREUM)
            d.line([(33, 60), (31, 70)], fill=GOREUM, width=2)
            d.line([(34, 60), (36, 69)], fill=GOREUM, width=2)
        elif dr == LEFT:
            d.line([(25, 49), (29, 57)], fill=DONGJEONG, width=2)
            d.line([(26, 58), (25, 68)], fill=GOREUM, width=2)
        return img
    return fn


# ---------------------------------------------------------------- 하의 (색 변경)
def bottom(kind):
    def fn(dr, f):
        if dr in (FRONT, BACK):
            ly, ry = legs_front(f)
            if kind == "skirt":
                return shade(M().poly([(21, 63), (42, 63), (47, 82), (16, 82)]), [((26, 66), (24, 81)), ((37, 66), (39, 81))])
            end_l, end_r = (ly - 3, ry - 3) if kind == "pants" else (76, 76)
            hips = shade(M().poly([(21, 63), (42, 63), (43, 72), (20, 72)]))
            l = shade(M().rect(22, 68, 31, min(end_l, ly - 3)))
            r = shade(M().rect(32, 68, 41, min(end_r, ry - 3)))
            return stack(l, r, hips)
        a, b = legs_side(f)
        if kind == "skirt":
            return shade(M().poly([(24, 63), (40, 63), (44, 82), (20, 82)]))
        ln = 85 if kind == "pants" else 76
        t = (ln - 68) / 20
        back = shade(M().poly([(28, 68), (36, 68), (36 + b * t, ln), (28 + b * t, ln)]))
        front = shade(M().poly([(26, 68), (34, 68), (34 + a * t, ln), (26 + a * t, ln)]))
        hips = shade(M().poly([(24, 63), (40, 63), (40, 72), (24, 72)]))
        return stack(back, front, hips)
    return fn


# ---------------------------------------------------------------- 신발 (색 변경)
def shoes(kind):
    def fn(dr, f):
        if dr in (FRONT, BACK):
            ly, ry = legs_front(f)
            h = 6 if kind == "sneaker" else 5
            l = M().ell(21, ly - h + 2, 31, ly + 3)
            r = M().ell(32, ry - h + 2, 42, ry + 3)
            return stack(shade(l), shade(r))
        a, b = legs_side(f)
        back = M().ell(26 + b, 84, 37 + b, 91)
        front = M().ell(23 + a, 84, 34 + a, 91)
        if kind == "gomusin":  # 앞코가 살짝 들린 고무신
            front.poly([(23 + a, 86), (20 + a, 84), (24 + a, 89)])
        return stack(shade(back), shade(front))
    return fn


def shoe_fixed(kind):
    def fn(dr, f):
        if kind != "sneaker":
            return None
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        sole = (246, 244, 238, 255)
        if dr in (FRONT, BACK):
            ly, ry = legs_front(f)
            d.line([(22, ly + 2), (30, ly + 2)], fill=sole)
            d.line([(33, ry + 2), (41, ry + 2)], fill=sole)
        elif dr == LEFT:
            a, b = legs_side(f)
            d.line([(24 + a, 90), (33 + a, 90)], fill=sole)
        return img
    return fn


# ---------------------------------------------------------------- 아이템 목록
ITEMS = [
    # id, slot, 이름, [(레이어 이름, z, 색변경, 그리는 함수)]
    ("body-base", "body", "기본 몸", [("tint", 20, True, body)]),
    ("face-smile", "face", "방긋", [("fixed", 60, False, face)]),
    ("hair-short", "hair", "짧은 머리", [("back", 10, True, hair_back("short")), ("front", 70, True, hair_front("short"))]),
    ("hair-bob", "hair", "단발", [("back", 10, True, hair_back("bob")), ("front", 70, True, hair_front("bob"))]),
    ("hair-long", "hair", "긴 머리", [("back", 10, True, hair_back("long")), ("front", 70, True, hair_front("long"))]),
    ("top-tee", "top", "반팔 티", [("tint", 50, True, top("tee"))]),
    ("top-hood", "top", "후드", [("tint", 50, True, top("hood"))]),
    ("top-jeogori", "top", "저고리", [("tint", 50, True, top("jeogori")), ("fixed", 51, False, top_fixed("jeogori"))]),
    ("bottom-pants", "bottom", "긴 바지", [("tint", 40, True, bottom("pants"))]),
    ("bottom-shorts", "bottom", "반바지", [("tint", 40, True, bottom("shorts"))]),
    ("bottom-skirt", "bottom", "치마", [("tint", 40, True, bottom("skirt"))]),
    ("shoes-sneaker", "shoes", "운동화", [("tint", 30, True, shoes("sneaker")), ("fixed", 31, False, shoe_fixed("sneaker"))]),
    ("shoes-gomusin", "shoes", "고무신", [("tint", 30, True, shoes("gomusin"))]),
]

PALETTE = {
    "skin": ["#ffe3c8", "#f6cfa9", "#e8b88c", "#cf9a70", "#a87452", "#7a5238"],
    "hair": ["#2b2420", "#5a3a28", "#8a5a32", "#c08a4a", "#e6c27a", "#a8a8b0", "#c0504d", "#e58fb0", "#5a78c8", "#4f9a7a"],
    "cloth": ["#f4f1ea", "#3a3a44", "#c0504d", "#e08a4a", "#e6c25a", "#7aa85a", "#4f9a9a", "#5a78c8", "#8a66b8", "#e58fb0", "#8a5a32", "#a8a8b0"],
}


def main():
    os.makedirs(os.path.join(OUT, "parts"), exist_ok=True)
    manifest = {"frame": {"w": W, "h": H, "cols": COLS, "rows": ROWS, "footX": 32, "footY": 90},
                "palette": PALETTE, "items": []}
    for item_id, slot, name, layers in ITEMS:
        entry = {"id": item_id, "slot": slot, "name": name, "author": "해찰마루", "layers": []}
        for lname, z, tint, fn in layers:
            file = f"parts/{item_id}.{lname}.png"
            sheet(fn).save(os.path.join(OUT, file))
            entry["layers"].append({"file": file, "z": z, "tint": tint})
        manifest["items"].append(entry)
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as fp:
        json.dump(manifest, fp, ensure_ascii=False, indent=2)
    print("ok", len(ITEMS), "items")


if __name__ == "__main__":
    main()
