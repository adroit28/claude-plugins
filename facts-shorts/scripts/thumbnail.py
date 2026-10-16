#!/usr/bin/env python3
"""Vertical 1080x1920 thumbnail for a facts Short, built from the video's own assets (Pillow).

  thumbnail.py <slug folder | thumbnail.json> [--version N] [--out FILE]

Reads <slug>/thumbnail.json, writes <slug>/thumbnail-<slug>.jpg (version N>1: thumbnail-<slug>_vN.jpg, so
earlier files are kept). 9:16 JPEG, under 2 MB. Prints WARN lines for anything that will look wrong.
Layout: dark gradient, a short top line (white, Impact), ONE big visual in the middle, the single big word
(yellow, orange glow, black outline), an optional strip at the bottom; text 60 px+ from the edges,
nothing important in the bottom 150 px. Emoji are rendered from Apple Color Emoji at 160 px and upscaled
with LANCZOS (never cut out of video frames). Never feed it a frame with captions baked in.

thumbnail.json (paths relative to the folder holding it):
{
  "top": "KAAN MEIN EARBUD?",              # white line(s) above the picture; "\\n" for two lines
  "word": "GALTI!",                          # the one big yellow word (or short phrase)
  "strip": "WAX KA ASLI SACH",               # optional bottom strip text
  "strip_color": "yellow",                   # yellow | red
  "hero": {"emoji": "👂"}                    # a big emoji, or
         {"photo": "src/bell.jpg"}           # one framed photo card (tilted), or
         {"pair": ["src/a.jpg", "src/b.jpg"], "badge": "VS", "labels": ["AHOY!", "HELLO!"],
          "label_colors": ["red", "green"]}  # two cards with a badge, or
         {"photo": "...", "photo2": "..."}   # a photo with a small second card overlapping it
  "stamp": {"text": "RUKO!", "color": "red", "pos": "tr"},   # optional; pos tr | tl | br | bl
  "prohibit": false,                         # red prohibition sign over the hero (or over photo2)
  "bg": ["#0a0e2a", "#1b2358"],              # gradient top -> bottom
  "word_color": "#FFD400", "glow": "#FF8A00"
}
"""
import argparse, json, math, os, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
VENV_PY = pathlib.Path.home() / ".cache/facts-shorts/venv/bin/python"
try:
    from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
except ImportError:
    if VENV_PY.exists() and not os.environ.get("_THUMB_REEXEC"):
        os.environ["_THUMB_REEXEC"] = "1"
        os.execv(str(VENV_PY), [str(VENV_PY), str(HERE / "thumbnail.py"), *sys.argv[1:]])
    sys.exit("thumbnail: Pillow missing. Run scripts/setup.sh (creates ~/.cache/facts-shorts/venv with Pillow).")

W, H = 1080, 1920
MARGIN = 70
SAFE_BOTTOM = H - 150
IMPACT = "/System/Library/Fonts/Supplemental/Impact.ttf"
EMOJI_TTC = "/System/Library/Fonts/Apple Color Emoji.ttc"
COLORS = {"red": (214, 32, 40), "green": (30, 150, 70), "yellow": (255, 212, 0), "white": (255, 255, 255),
          "blue": (30, 90, 200), "black": (0, 0, 0)}
warnings = []


def warn(m):
    warnings.append(m)
    print("WARN", m)


def rgb(c, default=(255, 212, 0)):
    if c is None:
        return default
    if isinstance(c, str):
        if c in COLORS:
            return COLORS[c]
        c = c.lstrip("#")
        return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
    return tuple(c)


def font(size):
    return ImageFont.truetype(IMPACT, size)


def gradient(c1, c2):
    top, bot = rgb(c1), rgb(c2)
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
    return img


def fit(text, max_w, start, min_size=40):
    """Largest Impact size <= start where every line fits max_w."""
    size = start
    while size > min_size:
        f = font(size)
        if all(f.getbbox(l)[2] - f.getbbox(l)[0] <= max_w for l in text.split("\n")):
            return f, size
        size -= 4
    return font(min_size), min_size


def text_block(img, text, cx, y, start, fill, stroke=8, stroke_fill=(0, 0, 0), glow=None, max_w=None, gap=1.02):
    """Draw centred (possibly multi-line) text with its top at y; returns the bottom y."""
    max_w = max_w or W - 2 * MARGIN
    f, size = fit(text, max_w, start)
    if size < start * 0.6:
        warn("text %r had to shrink to %d px: shorten it" % (text, size))
    bb = f.getbbox("H")
    top_off, ink_h = bb[1], bb[3] - bb[1]
    line_h = int(ink_h * 1.2)
    lines = text.split("\n")
    layer = Image.new("RGBA", (W, line_h * len(lines) + 120), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, l in enumerate(lines):
        w = d.textlength(l, font=f)
        d.text((cx - w / 2, 40 - top_off + i * line_h), l, font=f, fill=fill + (255,), stroke_width=stroke, stroke_fill=stroke_fill + (255,))
    if glow:
        mask = Image.new("RGBA", layer.size, (0, 0, 0, 0))
        dm = ImageDraw.Draw(mask)
        for i, l in enumerate(lines):
            w = dm.textlength(l, font=f)
            dm.text((cx - w / 2, 40 - top_off + i * line_h), l, font=f, fill=glow + (255,), stroke_width=stroke + 14, stroke_fill=glow + (255,))
        mask = mask.filter(ImageFilter.GaussianBlur(18))
        img.alpha_composite(mask, (0, y - 40)) if img.mode == "RGBA" else img.paste(mask, (0, y - 40), mask)
    # drop shadow
    sh = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).bitmap((0, 0), layer.getchannel("A"), fill=(0, 0, 0, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(5))
    img.paste(sh, (6, y - 40 + 8), sh)
    img.paste(layer, (0, y - 40), layer)
    ink_w = max(d.textlength(l, font=f) for l in lines)
    if ink_w > W - 2 * MARGIN + 1:
        warn("text %r is wider than the 60 px safe margin" % text)
    return y + line_h * (len(lines) - 1) + ink_h


def block_h(text, start, max_w=None):
    f, _ = fit(text, max_w or W - 2 * MARGIN, start)
    bb = f.getbbox("H")
    return int((bb[3] - bb[1]) * 1.2) * (len(text.split("\n")) - 1) + (bb[3] - bb[1])


def emoji_img(ch, px):
    """Apple Color Emoji rendered at its native 160 px, upscaled with LANCZOS to px."""
    f = ImageFont.truetype(EMOJI_TTC, 160)
    c = Image.new("RGBA", (200, 200), (0, 0, 0, 0))
    ImageDraw.Draw(c).text((100, 100), ch, font=f, embedded_color=True, anchor="mm")
    c = c.crop(c.getbbox())
    scale = px / max(c.size)
    return c.resize((round(c.width * scale), round(c.height * scale)), Image.LANCZOS)


def card(path, box_w, box_h, base, angle=0.0, border=14, min_ok=500):
    """A photo in a white frame with a shadow, cropped to cover box_w x box_h, rotated by angle."""
    if not (base / path).exists():
        sys.exit("thumbnail: hero image %s not found (path is relative to thumbnail.json)" % path)
    src = Image.open(base / path).convert("RGB")
    if min(src.size) < min_ok:
        warn("%s is only %dx%d: it will look soft on the thumbnail" % (path, *src.size))
    pic = ImageOps.fit(src, (box_w, box_h), Image.LANCZOS, centering=(0.5, 0.4))
    fr = Image.new("RGBA", (box_w + 2 * border, box_h + 2 * border), (255, 255, 255, 255))
    fr.paste(pic, (border, border))
    pad = 60
    out = Image.new("RGBA", (fr.width + 2 * pad, fr.height + 2 * pad), (0, 0, 0, 0))
    sh = Image.new("RGBA", fr.size, (0, 0, 0, 200)).filter(ImageFilter.GaussianBlur(14))
    out.paste(sh, (pad + 8, pad + 14), sh)
    out.paste(fr, (pad, pad), fr)
    return out.rotate(angle, resample=Image.BICUBIC, expand=True)


def put(img, layer, cx, cy):
    img.paste(layer, (round(cx - layer.width / 2), round(cy - layer.height / 2)), layer)


def label(img, text, cx, cy, color, angle=-6, size=84):
    f = font(size)
    d0 = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    tw = d0.textlength(text, font=f)
    w, h = int(tw + 70), int(size * 1.35)
    lay = Image.new("RGBA", (w + 40, h + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle((20, 20, 20 + w, 20 + h), 14, fill=rgb(color, COLORS["red"]) + (255,), outline=(255, 255, 255, 255), width=6)
    d.text((20 + w / 2, 20 + h / 2 + 4), text, font=f, fill=(255, 255, 255, 255), anchor="mm")
    lay = lay.rotate(angle, resample=Image.BICUBIC, expand=True)
    put(img, lay, cx, cy)


def prohibition(img, cx, cy, r):
    lay = Image.new("RGBA", (2 * r + 40, 2 * r + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    c = r + 20
    d.ellipse((c - r, c - r, c + r, c + r), fill=(255, 255, 255, 70), outline=(214, 32, 40, 255), width=int(r * 0.17))
    k = r * 0.71
    d.line((c - k, c - k, c + k, c + k), fill=(214, 32, 40, 255), width=int(r * 0.17))
    put(img, lay, cx, cy)


def badge(img, text, cx, cy, r=62):
    lay = Image.new("RGBA", (2 * r + 20, 2 * r + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    c = r + 10
    d.ellipse((c - r, c - r, c + r, c + r), fill=(255, 212, 0, 255), outline=(0, 0, 0, 255), width=7)
    d.text((c, c + 3), text, font=font(int(r * 0.95)), fill=(0, 0, 0, 255), anchor="mm")
    put(img, lay, cx, cy)


def strip(img, text, y, color):
    col = rgb(color, COLORS["yellow"])
    yellow = col == COLORS["yellow"]
    h = 120
    lay = Image.new("RGBA", (W - 2 * MARGIN, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle((0, 0, lay.width, h), 16, fill=col + (255,), outline=(0, 0, 0, 255), width=5)
    f, size = fit(text, lay.width - 80, 76, 36)
    d.text((lay.width / 2, h / 2 + 4), text, font=f, fill=(20, 20, 20, 255) if yellow else (255, 255, 255, 255), anchor="mm")
    img.paste(lay, (MARGIN, y), lay)
    if y + h > SAFE_BOTTOM:
        warn("strip reaches into the bottom 150 px")


def build(cfg, base, out):
    img = gradient(*(cfg.get("bg") or ["#0a0e2a", "#1b2358"])).convert("RGBA")
    word_color = rgb(cfg.get("word_color"), COLORS["yellow"])
    glow = rgb(cfg.get("glow"), (255, 138, 0))
    has_strip = bool(cfg.get("strip"))
    n_text = sum(bool(cfg.get(k)) for k in ("top", "word", "strip")) + bool(cfg.get("stamp"))
    if n_text > 4:
        warn("more than about 4 text elements")

    y = 90
    if cfg.get("top"):
        y = text_block(img, cfg["top"].replace("\\n", "\n"), W / 2, 100, 104, (255, 255, 255), stroke=9)
    top_end = y + 40

    word_h = block_h(cfg["word"], 270) if cfg.get("word") else 0
    strip_y = 1590 if has_strip else SAFE_BOTTOM
    word_y = (strip_y - 50 - word_h) if cfg.get("word") else strip_y
    area_top, area_bot = top_end + 10, word_y - 30
    cy = (area_top + area_bot) / 2
    ah = area_bot - area_top

    hero = cfg.get("hero") or {}
    anchor = (W / 2, cy, 0)  # hero centre and size for the stamp / prohibition
    if "emoji" in hero:
        px = min(int(ah * 0.95), 900)
        e = emoji_img(hero["emoji"], px)
        sh = Image.new("RGBA", (e.width + 80, e.height + 80), (0, 0, 0, 0))
        sh.paste(Image.new("RGBA", e.size, (0, 0, 0, 160)), (40, 48), e)
        sh = sh.filter(ImageFilter.GaussianBlur(14))
        put(img, sh, W / 2, cy)
        put(img, e, W / 2, cy)
        anchor = (W / 2, cy, px)
    elif "pair" in hero:
        cw = 440
        chh = min(int(ah * 0.95), 700)
        a = card(hero["pair"][0], cw, chh, base, 5)
        b = card(hero["pair"][1], cw, chh, base, -5)
        put(img, a, W / 2 - cw / 2 + 10, cy)
        put(img, b, W / 2 + cw / 2 - 10, cy)
        if hero.get("badge"):
            badge(img, hero["badge"], W / 2, cy)
        for i, t in enumerate(hero.get("labels", [])):
            cols = hero.get("label_colors", ["red", "green"])
            label(img, t, W / 2 + (-1 if i == 0 else 1) * (cw / 2 - 20) + (-10 if i == 0 else 10), cy + chh / 2 - 40, cols[i % len(cols)], 6 if i == 0 else -6, 70)
        anchor = (W / 2, cy, cw * 2)
    elif "photo" in hero:
        cw = min(900, W - 2 * MARGIN - 20)
        chh = min(int(ah * 0.95) if "photo2" not in hero else int(ah * 0.85), 860)
        p = card(hero["photo"], cw, chh, base, -3)
        put(img, p, W / 2, cy - (30 if "photo2" in hero else 0))
        anchor = (W / 2, cy, cw)
        if "photo2" in hero:
            p2 = card(hero["photo2"], 440, 270, base, 5, 12)
            put(img, p2, W / 2 + 190, cy + chh / 2 - 20)
            anchor = (W / 2 + 190, cy + chh / 2 - 20, 320)
    else:
        warn("no hero given (emoji, photo, pair)")

    if cfg.get("prohibit"):
        prohibition(img, anchor[0], anchor[1], int(max(anchor[2], 300) * 0.32))

    st = cfg.get("stamp")
    if st:
        pos = st.get("pos", "tr")
        sx = W - 300 if "r" in pos else 300
        sy = top_end + 100 if pos[0] == "t" else area_bot - 90
        label(img, st["text"], sx, sy, st.get("color", "red"), 8 if "r" in pos else -8, 96)

    if cfg.get("word"):
        text_block(img, cfg["word"], W / 2, word_y, 270, word_color, stroke=12, glow=glow)
    if has_strip:
        strip(img, cfg["strip"], strip_y, cfg.get("strip_color", "yellow"))

    rgbimg = img.convert("RGB")
    for q in (92, 85, 78, 70):
        rgbimg.save(out, "JPEG", quality=q, optimize=True)
        if os.path.getsize(out) < 2_000_000:
            break
    return rgbimg


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("target")
    ap.add_argument("--version", type=int, default=1)
    ap.add_argument("--out")
    a = ap.parse_args()
    t = pathlib.Path(a.target).expanduser().resolve()
    cfgp = t / "thumbnail.json" if t.is_dir() else t
    if not cfgp.exists():
        sys.exit("thumbnail: %s not found (write it first, see --help in the docstring)" % cfgp)
    base = cfgp.parent
    cfg = json.loads(cfgp.read_text())
    slug = base.name
    name = "thumbnail-%s.jpg" % slug if a.version <= 1 else "thumbnail-%s_v%d.jpg" % (slug, a.version)
    out = pathlib.Path(a.out).expanduser() if a.out else base / name
    for k in ("top", "word"):
        if cfg.get(k) and len(cfg[k]) > 38:
            warn("%s is long (%d chars): a thumbnail line reads best under about 24" % (k, len(cfg[k])))
    build(cfg, base, out)
    size = os.path.getsize(out)
    im = Image.open(out)
    print("thumbnail: %s  %dx%d  %.0f KB%s" % (out, im.width, im.height, size / 1024, "  (OVER 2 MB)" if size >= 2_000_000 else ""))


if __name__ == "__main__":
    main()
