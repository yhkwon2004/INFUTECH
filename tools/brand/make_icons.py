#!/usr/bin/env python3
"""INFUTECH 로고(홈페이지 저장소 assets/brand)로 대시보드 · 환자 앱 · Android · iOS 아이콘을 만든다.

    python3 tools/brand/make_icons.py

원본: tools/brand/src/mark.png (심볼, 180px) · infutech-logo.png (심볼 + 글자).
원본 해상도가 낮아 확대한 뒤 가장자리를 다시 또렷하게 만든다. 벡터 원본이 생기면 src/ 만 바꾸고 다시 실행하면 된다.
"""
import pathlib
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = pathlib.Path(__file__).resolve().parent / "src"
WHITE = (255, 255, 255, 255)
NAVY = (15, 27, 51, 255)


def load_mark(size=1024):
    """심볼만 잘라 정사각형 투명 바탕에 가운데 맞춤, 크게 확대하고 알파 경계를 세운다."""
    im = Image.open(SRC / "mark.png").convert("RGBA")
    im = im.crop(im.getbbox())
    s = size / max(im.size)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    r, g, b, a = im.split()
    a = a.point(lambda v: max(0, min(255, int((v - 128) * 3.2 + 128))))     # 흐려진 가장자리를 또렷하게
    im = Image.merge("RGBA", (r, g, b, a))
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
    return out


MARK = load_mark()


def icon(size, scale, bg=WHITE, round_=False, radius=0.0):
    """size 정사각형 바탕(bg) 가운데에 심볼을 scale 비율로 놓는다."""
    big = 4 * size if size < 256 else size
    out = Image.new("RGBA", (big, big), bg if bg else (0, 0, 0, 0))
    m = MARK.resize((round(big * scale),) * 2, Image.LANCZOS)
    out.alpha_composite(m, ((big - m.width) // 2,) * 2)
    if round_ or radius:
        mask = Image.new("L", (big, big), 0)
        d = ImageDraw.Draw(mask)
        if round_: d.ellipse((0, 0, big - 1, big - 1), fill=255)
        else: d.rounded_rectangle((0, 0, big - 1, big - 1), radius=int(big * radius), fill=255)
        out.putalpha(Image.composite(out.split()[3], Image.new("L", (big, big), 0), mask))
    return out.resize((size, size), Image.LANCZOS)


def save(im, rel, flat=False):
    p = ROOT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    if flat:                                    # iOS · apple-touch: 투명 없이
        bg = Image.new("RGBA", im.size, WHITE); bg.alpha_composite(im); im = bg.convert("RGB")
    im.save(p, optimize=True)
    print("wrote", rel, im.size)


def main():
    # ── 웹 대시보드 (PWA) ─────────────────────────────
    w = "web/public/icons/"
    for n in (192, 512):
        save(icon(n, 0.70, radius=0.22), f"{w}icon-{n}.png")
        save(icon(n, 0.52), f"{w}maskable-{n}.png")
    save(icon(180, 0.70), w + "apple-touch-icon.png", flat=True)
    save(icon(192, 0.70, radius=0.22), w + "dashboard-192.png")
    save(icon(192, 0.70, radius=0.22), w + "medipole-192.png")      # 환자 앱 설치 페이지 (파일 이름은 주소 호환을 위해 유지)
    save(icon(64, 0.92, bg=None), w + "favicon-64.png")
    save(icon(160, 0.80, radius=0.22), w + "mark-160.png")           # 화면 안 로고 타일
    logo = Image.open(SRC / "infutech-logo.png").convert("RGBA")
    save(logo, w + "infutech-logo.png")

    # ── Android (환자 앱 · 대시보드 앱) ───────────────
    dens = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    for app, with_round in (("app", False), ("dashboard-app", True)):
        res = f"{app}/android/app/src/main/res/"
        for d, n in dens.items():
            save(icon(n, 0.66, radius=0.18), f"{res}mipmap-{d}/ic_launcher.png")
            save(icon(round(n * 108 / 48), 0.46, bg=None), f"{res}mipmap-{d}/ic_launcher_foreground.png")   # 적응형 아이콘 안전 영역 안
            if with_round: save(icon(n, 0.60, round_=True), f"{res}mipmap-{d}/ic_launcher_round.png")

    # 대시보드 앱 시작 화면: 흰 바탕 가운데 로고
    res = ROOT / "dashboard-app/android/app/src/main/res"
    for p in sorted(res.glob("drawable*/splash.png")):
        wpx, hpx = Image.open(p).size
        out = Image.new("RGBA", (wpx, hpx), WHITE)
        lw = int(min(wpx, hpx) * 0.62)
        lg = logo.resize((lw, round(lw * logo.height / logo.width)), Image.LANCZOS)
        out.alpha_composite(lg, ((wpx - lg.width) // 2, (hpx - lg.height) // 2))
        save(out.convert("RGB"), str(p.relative_to(ROOT)))

    # ── iOS · Flutter 웹 (환자 앱) ────────────────────
    ios = ROOT / "app/ios/Runner/Assets.xcassets/AppIcon.appiconset"
    for p in sorted(ios.glob("*.png")):
        n = Image.open(p).size[0]
        save(icon(n, 0.70), str(p.relative_to(ROOT)), flat=True)
    fw = "app/web/"
    for n in (192, 512):
        save(icon(n, 0.70, radius=0.22), f"{fw}icons/Icon-{n}.png")
        save(icon(n, 0.52), f"{fw}icons/Icon-maskable-{n}.png")
    save(icon(64, 0.92, bg=None), fw + "favicon.png")


if __name__ == "__main__":
    main()
