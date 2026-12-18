"""Draw the Questbound logo as PNGs (PWA + Android launcher densities).

Matches public/icons/icon.svg: dark forest-green rounded square, contour
lines, lime Q with a quest-path tail ending in an amber flag.
Run: python3 scripts/make-icons.py [android-res-dir]
"""
import math
import os
import sys

from PIL import Image, ImageDraw

GREEN = (18, 53, 36, 255)
CONTOUR = (29, 74, 52, 255)
LIME = (183, 227, 50, 255)
CREAM = (246, 241, 231, 255)
AMBER = (242, 193, 78, 255)
SS = 4  # supersample factor


def draw(size, rounded=True, foreground_only=False):
    s = size * SS
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    u = s / 512.0
    if not foreground_only:
        if rounded:
            d.rounded_rectangle([0, 0, s - 1, s - 1], radius=112 * u, fill=GREEN)
        else:
            d.rectangle([0, 0, s, s], fill=GREEN)
        for base in (120, 190, 400, 465):
            pts = []
            for x in range(-40, 561, 8):
                y = base + 34 * math.sin((x + base) / 95.0)
                pts.append((x * u, y * u))
            d.line(pts, fill=CONTOUR, width=max(1, int(10 * u)))
    cx, cy, r, w = 238 * u, 246 * u, 118 * u, 46 * u
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=LIME, width=int(w))
    d.line([(300 * u, 322 * u), (398 * u, 420 * u)], fill=LIME, width=int(w))
    d.ellipse([398 * u - w / 2, 420 * u - w / 2, 398 * u + w / 2, 420 * u + w / 2], fill=LIME)
    d.ellipse([cx - 30 * u, cy - 30 * u, cx + 30 * u, cy + 30 * u], fill=CREAM)
    d.polygon([(398 * u, 420 * u), (398 * u, 346 * u), (456 * u, 372 * u), (398 * u, 398 * u)], fill=AMBER)
    return img.resize((size, size), Image.LANCZOS)


def main():
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    icons = os.path.join(here, "public", "icons")
    os.makedirs(icons, exist_ok=True)
    draw(512).save(os.path.join(icons, "icon-512.png"))
    draw(192).save(os.path.join(icons, "icon-192.png"))
    draw(512, rounded=False).save(os.path.join(icons, "icon-maskable-512.png"))
    print("PWA icons written to public/icons")
    if len(sys.argv) > 1:
        res = sys.argv[1]
        for density, px in [("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)]:
            folder = os.path.join(res, f"mipmap-{density}")
            os.makedirs(folder, exist_ok=True)
            draw(px).save(os.path.join(folder, "ic_launcher.png"))
            # round variant: circular crop of the square icon
            icon = draw(px * 2)
            mask = Image.new("L", icon.size, 0)
            ImageDraw.Draw(mask).ellipse([0, 0, icon.size[0], icon.size[1]], fill=255)
            icon.putalpha(mask)
            icon.resize((px, px), Image.LANCZOS).save(os.path.join(folder, "ic_launcher_round.png"))
            # adaptive foreground: logo on transparent, padded into safe zone
            fg = Image.new("RGBA", (px * 2, px * 2), (0, 0, 0, 0))
            inner = draw(int(px * 2 * 0.72), foreground_only=True)
            off = (px * 2 - inner.size[0]) // 2
            fg.paste(inner, (off, off), inner)
            fg.resize((px, px), Image.LANCZOS).save(os.path.join(folder, "ic_launcher_foreground.png"))
        print(f"Android launcher icons written to {res}")


if __name__ == "__main__":
    main()
