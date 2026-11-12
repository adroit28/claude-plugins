#!/usr/bin/env python3
"""Cut a person or object out of a photo in src/ so it can stand INSIDE a drawn scene (world D, references/worlds.md).

  cutout.py <story.vN.json> <photo in src/> [--as name-cut.png] [--tint "#1b2358,#ffd400"] [--rim]

Writes src/<as> (default <photo stem>-cut.png): RGBA, transparent around the subject, trimmed to the
subject's bounding box, so a component can bottom-anchor it on a drawn floor. --tint maps the photo to a
two-colour duotone (dark -> light) so an archive photo sits in the drawn palette instead of looking pasted
in; --rim adds a thin light edge that separates it from a dark drawn background. Logs the derived file in
src/sources.json with the original's licence (credits stay the original's). Prints the subject's size and
WARNs when it is small (it will look soft) or nearly the whole frame (the mask probably failed).

Background removal: rembg if installed, else Apple Vision (cutout.swift, macOS 14+, compiled once into
~/.cache/facts-shorts/cutout, about 30 s the first time). Look at the result (`commons.py strip`) before
building on it: hair, hands and low-contrast edges are where it goes wrong. Works on one person or one
object against a plain-ish background (a portrait, a product shot); a crowded room (the 1900s switchboard
photo) loses dark hair against dark walls, so keep such a photo as a short proof shot or redraw it.
"""
import argparse, json, os, pathlib, shutil, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
VENV_PY = pathlib.Path.home() / ".cache/facts-shorts/venv/bin/python"
try:
    from PIL import Image, ImageChops, ImageFilter, ImageOps
except ImportError:
    if VENV_PY.exists() and not os.environ.get("_CUTOUT_REEXEC"):
        os.environ["_CUTOUT_REEXEC"] = "1"
        os.execv(str(VENV_PY), [str(VENV_PY), str(HERE / "cutout.py"), *sys.argv[1:]])
    sys.exit("cutout: Pillow missing. Run scripts/setup.sh (creates ~/.cache/facts-shorts/venv with Pillow).")
from common import Story

CACHE = pathlib.Path.home() / ".cache/facts-shorts"


def remove_bg(src, out):
    """RGBA PNG at out, or exit with the reason."""
    try:
        from rembg import remove  # optional heavy dependency
        remove(Image.open(src)).save(out)
        return
    except ImportError:
        pass
    swiftc, script = shutil.which("swiftc"), HERE / "cutout.swift"
    if not (swiftc and script.exists() and sys.platform == "darwin"):
        sys.exit("cutout: no background remover (install rembg, or run on macOS 14+ with the Swift toolchain)")
    binary = CACHE / "cutout"
    if not binary.exists() or binary.stat().st_mtime < script.stat().st_mtime:
        binary.parent.mkdir(parents=True, exist_ok=True)
        print("compiling cutout.swift (once, about 30 s)...", file=sys.stderr)
        b = subprocess.run([swiftc, "-O", str(script), "-o", str(binary)], capture_output=True, text=True)
        if b.returncode:
            sys.exit("cutout: compile failed: " + b.stderr.strip()[-300:])
    r = subprocess.run([str(binary), str(src), str(out)], capture_output=True, text=True)
    if r.returncode or not os.path.exists(out):
        sys.exit("cutout: Vision failed: " + (r.stderr.strip()[-300:] or "no output"))


def hex_rgb(h):
    h = h.strip().lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("story"); ap.add_argument("photo", help="file name in src/ (or a path inside the edit folder)")
    ap.add_argument("--as", dest="name"); ap.add_argument("--tint", help='duotone "dark,light", e.g. "#1b2358,#ffd400"')
    ap.add_argument("--rim", action="store_true", help="thin light edge around the subject")
    a = ap.parse_args()
    st = Story(a.story)
    src = st.p(a.photo if "/" in a.photo else "src/" + a.photo)
    if not src.exists():
        sys.exit("cutout: not found: %s" % src)
    name = a.name or src.stem + "-cut.png"
    if not name.lower().endswith(".png"):
        sys.exit("cutout: --as must end in .png (it has transparency)")
    out = st.p("src/" + name)

    with tempfile.TemporaryDirectory() as tmp:
        raw = pathlib.Path(tmp) / "raw.png"
        remove_bg(src, raw)
        im = Image.open(raw).convert("RGBA")
    alpha = im.getchannel("A").point(lambda v: 255 if v > 24 else 0)
    box = alpha.getbbox()
    if not box:
        sys.exit("cutout: the mask is empty (no subject found)")
    share = sum(alpha.histogram()[255:]) / float(im.width * im.height)  # opaque pixels / whole photo
    im = im.crop(box)
    if a.tint:
        dark, light = [hex_rgb(c) for c in a.tint.split(",")]
        a_ch = im.getchannel("A")
        im = ImageOps.colorize(ImageOps.autocontrast(im.convert("L"), cutoff=1), dark, light).convert("RGBA")
        im.putalpha(a_ch)
    if a.rim:
        a_ch = im.getchannel("A")
        edge = ImageChops.subtract(a_ch.filter(ImageFilter.MaxFilter(5)), a_ch)
        pad = Image.new("RGBA", im.size, (255, 255, 255, 0)); pad.putalpha(edge.point(lambda v: int(v * 0.55)))
        im = Image.alpha_composite(pad, im)
    im.save(out)

    log = st.p("src/sources.json")
    j = json.loads(log.read_text()) if log.exists() else {}
    # commons.py writes {file: entry}; hand-made logs are [{"file": ..., ...}]
    orig = j.get(src.name, {}) if isinstance(j, dict) else next((e for e in j if e.get("file") == src.name), {})
    entry = {**{k: orig[k] for k in ("title", "page", "licence", "author", "date", "rights", "attribution", "url") if k in orig},
             "origin": "cut-out of %s" % src.name, "licence": orig.get("licence", "unknown (original not in sources.json)")}
    if isinstance(j, dict):
        j[name] = entry
    else:
        j = [e for e in j if e.get("file") != name] + [{"file": name, **entry}]
    log.write_text(json.dumps(j, indent=1, ensure_ascii=False))
    print("saved src/%s (%dx%d, kept %.0f%% of the photo) and logged it in src/sources.json" % (name, im.width, im.height, share * 100))
    if max(im.size) < 700:
        print("WARN subject is only %d px on its long side; it will look soft above ~%d px on screen" % (max(im.size), max(im.size)))
    if share > 0.85:
        print("WARN %.0f%% of the photo was kept: the mask probably kept the background; check it" % (share * 100))
    if share < 0.08:
        print("WARN only %.0f%% of the photo was kept: a small subject, or a busy low-contrast scene that lost heads and hair; check it" % (share * 100))


if __name__ == "__main__":
    main()
