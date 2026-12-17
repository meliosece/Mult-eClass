"""Generate PNG app icons (web + Android mipmap + adaptive foreground) from source logo."""
import os
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "logo" / "app-icon-source.jpg"
OUT_LOGO = ROOT / "assets" / "logo"
PUBLIC = ROOT / "public"
ANDROID_RES = ROOT / "android" / "app" / "src" / "main" / "res"

ANDROID_DENSITIES = {
    "mipmap-mdpi": (48, 108),
    "mipmap-hdpi": (72, 162),
    "mipmap-xhdpi": (96, 216),
    "mipmap-xxhdpi": (144, 324),
    "mipmap-xxxhdpi": (192, 432),
}


def make_round(img: Image.Image) -> Image.Image:
    size = img.size[0]
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, size, size), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img.convert("RGBA"), (0, 0), mask)
    return out


def make_foreground(img: Image.Image, target_size: int) -> Image.Image:
    """Create adaptive icon foreground with safe-zone padding and transparent obsidian backdrop."""
    rgba = img.convert("RGBA")
    # Convert near-black obsidian background (#08080F) to alpha smoothly for clean adaptive icon layering
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            mx = max(r, g, b)
            if mx < 24:
                px[x, y] = (r, g, b, 0)
            elif mx < 45:
                alpha = int((mx - 24) / 21 * 255)
                px[x, y] = (r, g, b, alpha)
    # Place inside safe zone (~74% of adaptive canvas)
    inner = int(target_size * 0.78)
    resized = rgba.resize((inner, inner), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))
    offset = (target_size - inner) // 2
    canvas.paste(resized, (offset, offset), resized)
    return canvas


def main():
    if not SRC.exists():
        raise FileNotFoundError(f"Missing source logo: {SRC}")

    img = Image.open(SRC).convert("RGBA")
    # Center square crop if needed
    w, h = img.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    img = img.crop((left, top, left + side, top + side))

    OUT_LOGO.mkdir(parents=True, exist_ok=True)
    PUBLIC.mkdir(parents=True, exist_ok=True)

    img.resize((1024, 1024), Image.Resampling.LANCZOS).save(OUT_LOGO / "app-icon-1024.png", "PNG")
    img.resize((512, 512), Image.Resampling.LANCZOS).save(PUBLIC / "icon-512.png", "PNG")
    img.resize((192, 192), Image.Resampling.LANCZOS).save(PUBLIC / "icon-192.png", "PNG")
    print("Generated web & master icons in assets/logo/ and public/")

    if ANDROID_RES.exists():
        for folder, (launcher_px, fg_px) in ANDROID_DENSITIES.items():
            d = ANDROID_RES / folder
            d.mkdir(parents=True, exist_ok=True)
            sq = img.resize((launcher_px, launcher_px), Image.Resampling.LANCZOS)
            sq.save(d / "ic_launcher.png", "PNG")
            make_round(sq).save(d / "ic_launcher_round.png", "PNG")
            fg = make_foreground(img, fg_px)
            fg.save(d / "ic_launcher_foreground.png", "PNG")

        # Update adaptive icon background color to deep matte obsidian matching our logo
        bg_xml = ANDROID_RES / "values" / "ic_launcher_background.xml"
        bg_xml.parent.mkdir(parents=True, exist_ok=True)
        bg_xml.write_text(
            '<?xml version="1.0" encoding="utf-8"?>\n'
            '<resources>\n'
            '    <color name="ic_launcher_background">#090910</color>\n'
            '</resources>\n',
            encoding="utf-8",
        )
        # Also create crisp monochrome notification small icon
        drawable = ANDROID_RES / "drawable"
        drawable.mkdir(parents=True, exist_ok=True)
        notif = make_foreground(img, 96)
        # Convert non-transparent pixels to pure white for Android status bar icon compliance
        npx = notif.load()
        for y in range(96):
            for x in range(96):
                r, g, b, a = npx[x, y]
                npx[x, y] = (255, 255, 255, a)
        notif.save(drawable / "ic_stat_icon_config_sample.png", "PNG")
        print(f"Generated Android mipmap + adaptive + notification icons in {ANDROID_RES}")
    else:
        print("Android res folder not created yet; skipped mipmap export (re-run after `npx cap add android`).")


if __name__ == "__main__":
    main()
