"""Sinh icon PNG cho ứng dụng DuDu x UTH (cửa sổ, tray) từ hình vẽ Pillow đơn giản.

Chạy: python scripts/make-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public"
OUT.mkdir(parents=True, exist_ok=True)


def load_font(size: int):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf",
        r"C:\Windows\Fonts\arialbd.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]
    for font in candidates:
        try:
            return ImageFont.truetype(font, size=size)
        except Exception:
            continue
    return ImageFont.load_default()


def draw_icon(size: int) -> Image.Image:
    scale = 4
    side = size * scale
    img = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = int(side * 0.27)
    d.rounded_rectangle((0, 0, side - 1, side - 1), radius=r, fill="#2d4fdf")
    # Accent: mặt trời học tập màu hổ phách
    d.ellipse((side * 0.71, side * 0.12, side * 0.90, side * 0.31), fill="#ffaa2b")
    # Chữ "d" trắng, hơi nghiêng lòng
    font = load_font(int(side * 0.74))
    bbox = d.textbbox((0, 0), "d", font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    x = (side - tw) / 2 - bbox[0] - side * 0.035
    y = (side - th) / 2 - bbox[1] - side * 0.02
    d.text((x, y), "d", font=font, fill="#ffffff")
    return img.resize((size, size), Image.Resampling.LANCZOS)


for s in (32, 128):
    draw_icon(s).save(OUT / f"icon{s}.png")
    print("wrote", OUT / f"icon{s}.png")
