"""Resolve, parse and validate one finished Short for /yt-insights:upload. Read-only: never touches YouTube.

Given a Short folder (or an mp4 inside one) and a publish time, it finds the newest <slug>_v<N>.mp4, the matching
metadata[.vN].md and thumbnail-<slug>[_vN].jpg|png, picks the channel from the path, parses the metadata into title,
description, tags, pinned comment and upload settings, checks YouTube's limits, turns the time into an IST Studio
slot (15-minute steps), and prints JSON (default) or a confirmation card (--card).

Metadata formats understood:
  facts      facts-shorts metadata skill, step 10: "## Title (copy exactly)", "## Description (copy exactly)",
             "## Tags (Studio "Tags" box)", "## Pinned comment", "## Upload settings", "## Thumbnail", ...
  facts-old  early facts files: "## Titles" numbered list, description in a code fence, "## Tags (Studio)", "## Slot"
  draft      /yt-insights:metadata drafts (what football-shorts / football-stories point to), saved as
             <project>/yt-insights/drafts/<slug>-<date>.md: 5 numbered titles with "<- pick", description with
             hashtags, no Tags or Upload settings section (channel defaults are used and flagged)
football-shorts and football-stories write no metadata file of their own; without a draft the parser says so.

Usage:
  meta_parse.py <folder|mp4> [--when "4:30 PM" | "tomorrow 6 pm" | "13 Dec 18:00" | now | private]
                [--meta FILE] [--thumb FILE] [--title-index N] [--channel <key from channels.json>]
                [--card] [--json OUT.json] [--now "2026-12-12 10:00"]   (--now: test clock, IST)
Channels come from <project>/yt-insights/channels.json (name, handle, id, project_dir, path "match" substrings,
default language/category/synthetic); the script prints an example if it is missing.
Exit code 0 = ok, 2 = validation errors (listed in "errors").
"""
import argparse, json, os, re, subprocess, sys
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")
ROOT = Path(os.environ.get("CLAUDE_PROJECT_DIR") or Path(__file__).resolve().parents[4])

CHANNELS_FILE = ROOT / "yt-insights" / "channels.json"
CHANNELS_EXAMPLE = """{
  "channels": {
    "facts":    {"name": "My Facts Channel", "handle": "@myfacts", "id": "UC...", "project_dir": "factsproject",
                 "match": ["/facts-channel/"], "language": "Hindi", "category": "Education", "synthetic": true},
    "football": {"name": "My Football Channel", "handle": "@myfootball", "id": "UC...", "project_dir": ".",
                 "match": ["/shorts/", "football"], "language": "English", "category": "Sports", "synthetic": false}
  }
}"""


def load_channels():
    if not CHANNELS_FILE.exists():
        sys.exit(f"no channel map at {CHANNELS_FILE}. Create it (keys are your own labels; project_dir is relative "
                 f"to the project root and holds that channel's yt-insights/ folder):\n{CHANNELS_EXAMPLE}")
    return json.loads(CHANNELS_FILE.read_text())["channels"]


CHANNELS = {}
CATEGORY_IDS = {"film & animation": 1, "autos & vehicles": 2, "music": 10, "pets & animals": 15, "sports": 17,
                "travel & events": 19, "gaming": 20, "people & blogs": 22, "comedy": 23, "entertainment": 24,
                "news & politics": 25, "howto & style": 26, "education": 27, "science & technology": 28,
                "nonprofits & activism": 29}
MAX_THUMB = 2 * 1024 * 1024
SPACING_H = 2  # a second Short within 2 h of a strong one underperforms (user rule, 2026-12-12)


# ---------- file discovery ----------

def channel_for(path: Path, forced=None):
    if forced:
        return forced
    s = str(path.resolve()).lower() + "/"
    for key, c in CHANNELS.items():
        if any(m.lower() in s for m in c.get("match", [])):
            return key
    return None


def newest_mp4(folder: Path, folder_slug: str):
    found = []
    for p in folder.glob("*_v*.mp4"):
        m = re.fullmatch(r"(.+)_v(\d+)\.mp4", p.name)
        if m:
            found.append((m.group(1), int(m.group(2)), p))
    if not found:
        return None
    pref = [f for f in found if f[0] == folder_slug] or found
    return max(pref, key=lambda f: (f[1], f[2].stat().st_mtime))


def find_meta(folder: Path, slug: str, n: int, chan: str, warn):
    v = folder / f"metadata.v{n}.md"
    if v.exists():
        return v
    plain = folder / "metadata.md"
    higher = sorted(folder.glob("metadata.v*.md"))
    if plain.exists():
        if n > 1:
            head = plain.read_text().splitlines()[:1]
            if head and f"_v{n}.mp4" not in head[0]:
                warn(f"metadata.md does not name {slug}_v{n}.mp4 in its header; it may describe an older cut")
        return plain
    if higher:
        warn(f"no metadata for v{n}; using {higher[-1].name}")
        return higher[-1]
    drafts = sorted((ROOT / "yt-insights" / "drafts").glob(f"{slug}-*.md"), key=lambda p: p.stat().st_mtime)
    if drafts:
        warn(f"using the shared /yt-insights:metadata draft {drafts[-1].relative_to(ROOT)}")
        return drafts[-1]
    return None


def find_thumb(folder: Path, slug: str, n: int, warn):
    for name in (f"thumbnail-{slug}_v{n}", f"thumbnail-{slug}"):
        for ext in (".jpg", ".jpeg", ".png"):
            if (folder / (name + ext)).exists():
                if name == f"thumbnail-{slug}" and n > 1 and list(folder.glob(f"thumbnail-{slug}_v*")):
                    warn(f"no thumbnail for v{n}; using the unversioned one")
                return folder / (name + ext)
    shared = [p for p in (ROOT / "yt-insights" / "thumbnails").glob(f"{slug}*.png") if not p.stem.endswith("-grid")]
    if shared:
        p = max(shared, key=lambda p: p.stat().st_mtime)
        warn(f"using the shared thumbnail {p.relative_to(ROOT)}")
        return p
    return None


# ---------- metadata parsing ----------

def sections(text: str):
    out, cur = {}, None
    for line in text.splitlines():
        m = re.match(r"^##\s+(.*)$", line)
        if m:
            cur = m.group(1).strip()
            out[cur] = []
        elif cur is not None:
            out[cur].append(line)
    return out


def body(lines):
    lines = [l for l in lines if not l.strip().startswith("```")]
    txt = "\n".join(lines).strip("\n")
    return txt.strip()


def pick(secs, *prefixes):
    for k, v in secs.items():
        if any(k.lower().startswith(p) for p in prefixes):
            return k, v
    return None, None


def clean_title(s):
    s = s.replace("**", "").replace("`", "")
    s = re.sub(r"\s*(←|<-)\s*pick.*$", "", s, flags=re.I)
    return s.strip()


def parse_meta(text: str, title_index, warn, err):
    secs = sections(text)
    fmt = "facts" if any(k.lower().startswith("title (copy") for k in secs) else (
        "draft" if "metadata draft" in text.splitlines()[0].lower() else "facts-old")
    out = {"format": fmt}

    k, v = pick(secs, "title")
    titles = []
    if v:
        lines = [l for l in body(v).splitlines() if l.strip()]
        numbered = [l for l in lines if re.match(r"^\s*\d+\.\s", l)]
        if numbered:
            titles = [(clean_title(re.sub(r"^\s*\d+\.\s*", "", l)), bool(re.search(r"(←|<-)\s*pick", l, re.I))) for l in numbered]
        elif lines:
            titles = [(clean_title(lines[0]), True)]
    out["title_options"] = [t for t, _ in titles]
    if not titles:
        err("no title found in the metadata")
        out["title"] = ""
    elif title_index:
        if not 1 <= title_index <= len(titles):
            err(f"--title-index {title_index} out of range 1..{len(titles)}")
            out["title"] = ""
        else:
            out["title"] = titles[title_index - 1][0]
    elif len(titles) == 1:
        out["title"] = titles[0][0]
    elif sum(p for _, p in titles) == 1:
        out["title"] = next(t for t, p in titles if p)
        warn(f"{len(titles)} title options; using the one marked pick (override with --title-index)")
    else:
        out["title"] = ""
        err(f"{len(titles)} title options and none marked pick: ask the user, then pass --title-index N")

    k, v = pick(secs, "description")
    out["description"] = body(v) if v else ""
    if not v:
        err("no description section")

    k, v = pick(secs, "tags")
    tags = []
    if v:
        for t in re.split(r"[,\n]", body(v).replace("`", "")):
            t = t.strip().lstrip("-").strip()
            if t and t.lower() not in [x.lower() for x in tags]:
                tags.append(t)
    else:
        warn("no Tags section: the Studio tags box will be left empty (hashtags in the description still apply)")
    out["tags"] = tags

    k, v = pick(secs, "pinned comment")
    out["pinned_comment"] = body(v).replace("`", "").strip() if v else ""

    k, v = pick(secs, "upload settings")
    st = {}
    if v:
        for line in v:
            m = re.match(r"^\s*[-*]\s*([^:]+):\s*(.+)$", line)
            if m:
                st[m.group(1).strip().lower()] = m.group(2).strip()
    out["raw_settings"] = st
    k, v = pick(secs, "slot", "posting slot")
    out["slot_hint"] = body(v).splitlines()[0] if v and body(v) else st.get("visibility", "")

    k, v = pick(secs, "before you upload", "checklist", "warnings", "accuracy notes")
    out["flags_section"] = k
    out["flags_count"] = len([l for l in (v or []) if re.match(r"^\s*(\d+\.|[-*])\s", l)])
    return out


def settings(raw: dict, chan: str, description: str, warn):
    d = CHANNELS[chan]
    s = {"paid_promotion": False}
    aud = next((v for k, v in raw.items() if k.startswith("audience")), "")
    s["made_for_kids"] = bool(aud) and "not made for kids" not in aud.lower() and "made for kids" in aud.lower()
    s["audience"] = "made for kids" if s["made_for_kids"] else "not made for kids"
    if not aud:
        warn("no audience in metadata: using 'not made for kids'")
    lang = next((v for k, v in raw.items() if k.startswith("language")), "")
    s["language"] = re.split(r"[ (,]", lang.strip())[0] if lang else d["language"]
    if not lang:
        warn(f"no language in metadata: using the channel default {d['language']}")
    cat = next((v for k, v in raw.items() if k.startswith("category")), "")
    name = re.split(r"\s*\(", cat)[0].strip() if cat else d["category"]
    s["category"] = name
    s["category_id"] = CATEGORY_IDS.get(name.lower())
    if not cat:
        warn(f"no category in metadata: using the channel default {d['category']}")
    if s["category_id"] is None:
        warn(f"category '{name}' is not a YouTube category name; pick the closest in Studio")
    syn = next((v for k, v in raw.items() if "synthetic" in k or "altered" in k or k.startswith("ai")), "")
    if syn:
        s["synthetic"] = syn.lower().startswith("yes")
        s["synthetic_reason"] = syn
    else:
        s["synthetic"] = "ai-generated" in description.lower() or d["synthetic"]
        s["synthetic_reason"] = "inferred: " + ("description says AI-generated" if "ai-generated" in description.lower() else "channel default")
        warn(f"no altered/synthetic line in metadata: {s['synthetic_reason']} -> {'yes' if s['synthetic'] else 'no'}")
    return s


# ---------- time ----------

DOW = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]


def parse_when(when: str, now: datetime):
    """Return dict(mode, requested, slot, rounded) or raise ValueError."""
    w = (when or "").strip().lower()
    if not w:
        raise ValueError("no publish time given (e.g. '4:30 PM', 'tomorrow 6 pm', 'now', 'private')")
    if w in ("now", "public", "public now"):
        return {"mode": "public"}
    if w in ("private",):
        return {"mode": "private"}
    w = re.sub(r"\bist\b|\bat\b|,", " ", w)
    tm = re.search(r"(\d{1,2})(?::|\.)?(\d{2})?\s*(am|pm)\b|(\d{1,2}):(\d{2})", w)
    if not tm:
        raise ValueError(f"can't read a time in '{when}'")
    if tm.group(3):
        h, mnt = int(tm.group(1)), int(tm.group(2) or 0)
        h = h % 12 + (12 if tm.group(3) == "pm" else 0)
    else:
        h, mnt = int(tm.group(4)), int(tm.group(5))
    rest = (w[:tm.start()] + " " + w[tm.end():]).strip()
    day, explicit = now.date(), bool(rest) and rest != "today"
    if not rest or rest == "today":
        pass
    elif "tomorrow" in rest:
        day = now.date() + timedelta(days=1)
    elif m := re.search(r"(\d{4})-(\d{2})-(\d{2})", rest):
        day = datetime(int(m.group(1)), int(m.group(2)), int(m.group(3))).date()
    elif m := re.search(r"(\d{1,2})\s*(" + "|".join(MON) + r")[a-z]*\s*(\d{4})?|(" + "|".join(MON) + r")[a-z]*\s*(\d{1,2})\s*(\d{4})?", rest):
        dd = int(m.group(1) or m.group(5)); mm = MON.index(m.group(2) or m.group(4)) + 1
        yy = int(m.group(3) or m.group(6) or now.year)
        day = datetime(yy, mm, dd).date()
        if not (m.group(3) or m.group(6)) and day < now.date():
            day = datetime(yy + 1, mm, dd).date()
    elif m := re.search(r"\b(" + "|".join(DOW) + r")[a-z]*", rest):
        delta = (DOW.index(m.group(1)) - now.weekday()) % 7
        day = now.date() + timedelta(days=delta)
        if delta == 0 and (h, mnt) <= (now.hour, now.minute):
            day += timedelta(days=7)
    else:
        raise ValueError(f"can't read the day in '{when}' (use today, tomorrow, a weekday, '13 Dec' or 2026-12-13)")
    req = datetime(day.year, day.month, day.day, h, mnt, tzinfo=IST)
    q = round((req.minute + req.second / 60) / 15) * 15
    slot = req.replace(minute=0, second=0) + timedelta(minutes=q)
    res = {"mode": "schedule", "requested": req, "slot": slot, "rounded": slot != req, "explicit_day": explicit}
    if slot <= now:
        hint = "" if explicit else " (did you mean tomorrow?)"
        raise ValueError(f"{slot:%a %d %b %Y, %-I:%M %p} IST is in the past{hint}")
    return res


# ---------- media checks ----------

def probe(mp4: Path):
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                              "stream=width,height:format=duration", "-of", "json", str(mp4)],
                             capture_output=True, text=True, timeout=30).stdout
        j = json.loads(out)
        st = (j.get("streams") or [{}])[0]
        return {"duration": round(float(j["format"]["duration"]), 1), "width": st.get("width"), "height": st.get("height")}
    except Exception as e:
        return {"duration": None, "width": None, "height": None, "probe_error": str(e)}


def image_info(p: Path):
    try:
        from PIL import Image
        with Image.open(p) as im:
            return {"width": im.width, "height": im.height, "format": im.format}
    except ImportError:
        out = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", "-g", "format", str(p)],
                             capture_output=True, text=True).stdout
        g = dict(re.findall(r"(\w+): (\S+)", out))
        return {"width": int(g.get("pixelWidth", 0)), "height": int(g.get("pixelHeight", 0)), "format": g.get("format", "").upper()}


def tags_chars(tags):
    # YouTube counts commas between tags and wraps a tag containing a space in quotes.
    return sum(len(t) + (2 if " " in t else 0) for t in tags) + max(len(tags) - 1, 0)


def log_path(chan):
    return (ROOT / CHANNELS[chan]["project_dir"]).resolve() / "yt-insights" / "data" / "publish.log"


def same_day(log_file, slot: datetime, mp4: Path):
    p = Path(log_file)
    hits = []
    if not p.exists():
        return hits
    for line in p.read_text().splitlines():
        try:
            e = json.loads(line)
        except ValueError:
            continue
        pa = (e.get("detail") or {}).get("publishAt")
        if e.get("action") != "upload" or not e.get("ok") or not pa or (e.get("detail") or {}).get("file") == str(mp4):
            continue
        t = datetime.fromisoformat(pa.replace("Z", "+00:00")).astimezone(IST)
        if t.date() == slot.date():
            hits.append({"video": e.get("video"), "title": (e.get("detail") or {}).get("title"),
                         "at": t.strftime("%-I:%M %p"), "gap_h": round(abs((slot - t).total_seconds()) / 3600, 1)})
    return hits


# ---------- main ----------

def build(a):
    errors, warnings = [], []
    err, warn = errors.append, warnings.append
    now = datetime.strptime(a.now, "%Y-%m-%d %H:%M").replace(tzinfo=IST) if a.now else datetime.now(IST)
    target = Path(a.path).expanduser().resolve()
    if not target.exists():
        sys.exit(f"no such path: {target}")
    folder = target.parent if target.is_file() else target
    if target.is_file():
        m = re.fullmatch(r"(.+)_v(\d+)\.mp4", target.name)
        slug, n, mp4 = (m.group(1), int(m.group(2)), target) if m else (target.stem, 1, target)
        if not m:
            warn("mp4 name is not <slug>_v<N>.mp4; treating it as v1")
    else:
        hit = newest_mp4(folder, folder.name)
        if not hit:
            sys.exit(f"no <slug>_v<N>.mp4 in {folder}")
        slug, n, mp4 = hit
        others = sorted({p.name for p in folder.glob("*_v*.mp4")} - {mp4.name})
        if others:
            warn(f"picked {mp4.name}; also in the folder: {', '.join(others)}")

    chan = channel_for(folder, a.channel)
    if not chan:
        err(f"can't tell the channel from the path: ask the user, then pass --channel {'|'.join(CHANNELS)}")
        chan = next(iter(CHANNELS))

    meta = Path(a.meta).resolve() if a.meta else find_meta(folder, slug, n, chan, warn)
    if not meta or not meta.exists():
        msg = "no metadata file found"
        if "football" in chan:
            msg += (" (football-shorts / football-stories hand metadata over in chat and write no file: run "
                    "/yt-insights:metadata to save a draft, or pass --meta)")
        err(msg)
        parsed = {"format": None, "title": "", "title_options": [], "description": "", "tags": [],
                  "pinned_comment": "", "raw_settings": {}, "slot_hint": "", "flags_section": None, "flags_count": 0}
    else:
        parsed = parse_meta(meta.read_text(), a.title_index, warn, err)

    thumb = Path(a.thumb).resolve() if a.thumb else find_thumb(folder, slug, n, warn)

    # validation
    t = parsed["title"]
    if t and len(t) > 100:
        err(f"title is {len(t)} characters (max 100)")
    if any(c in t for c in "<>"):
        err("title contains < or >")
    dsc = parsed["description"]
    if len(dsc) > 5000:
        err(f"description is {len(dsc)} characters (max 5000)")
    if any(c in dsc for c in "<>"):
        err("description contains < or > (YouTube rejects them)")
    if re.search(r"^sources?:", dsc, re.I | re.M):
        warn("description has a 'Sources:' line (the current facts rule drops it)")
    tc = tags_chars(parsed["tags"])
    if tc > 500:
        err(f"tags are {tc} characters as YouTube counts them (max 500)")
    if not parsed["pinned_comment"]:
        warn("no pinned comment in metadata")

    v = probe(mp4)
    if v.get("probe_error"):
        warn("ffprobe failed: " + v["probe_error"])
    if v["duration"] and v["duration"] > 180:
        warn(f"{v['duration']} s is over 3 minutes: YouTube will not treat it as a Short")
    if v["width"] and v["height"] and v["width"] >= v["height"]:
        warn(f"video is {v['width']}x{v['height']}, not vertical")

    ti = None
    if not thumb or not thumb.exists():
        err("no thumbnail found (expected thumbnail-<slug>[_vN].jpg); pass --thumb, or upload without one only if the user says so")
    else:
        ti = image_info(thumb)
        ti["bytes"] = thumb.stat().st_size
        if ti["format"] not in ("JPEG", "PNG"):
            err(f"thumbnail is {ti['format']}, must be JPEG or PNG")
        if (ti["width"], ti["height"]) != (1080, 1920):
            err(f"thumbnail is {ti['width']}x{ti['height']}, expected 1080x1920")
        if ti["bytes"] >= MAX_THUMB:
            err(f"thumbnail is {ti['bytes']/1024/1024:.2f} MB (max 2 MB)")

    when = None
    try:
        w = parse_when(a.when, now)
        when = {"mode": w["mode"], "input": a.when}
        if w["mode"] == "schedule":
            s = w["slot"]
            when.update({"requested_ist": w["requested"].isoformat(), "slot_ist": s.isoformat(),
                         "rounded": w["rounded"], "publishAt_utc": s.astimezone(ZoneInfo("UTC")).strftime("%Y-%m-%dT%H:%M:%SZ"),
                         "studio_day": s.day, "studio_month": s.strftime("%b %Y"), "studio_time": s.strftime("%-I:%M %p"),
                         "label": s.strftime("%a %d %b %Y, %-I:%M %p IST")})
            if w["rounded"]:
                warn(f"Studio schedules in 15-minute steps: {w['requested']:%-I:%M %p} rounded to {s:%-I:%M %p}")
            if s - now < timedelta(minutes=30):
                warn("the slot is under 30 minutes away: upload and processing may not finish in time")
            sd = same_day(log_path(chan), s, mp4)
            when["same_day"] = sd
            for h in sd:
                note = "UNDER 2 h apart: the second one usually underperforms" if h["gap_h"] < SPACING_H else "same day"
                warn(f"{note}: '{h['title']}' ({h['video']}) is scheduled {h['at']} IST, {h['gap_h']} h from this slot")
    except ValueError as e:
        err(str(e))

    up = folder / "upload.json"
    if up.exists():
        try:
            prev = json.loads(up.read_text())
            err(f"upload.json already exists: {prev.get('file')} went up as {prev.get('video')} ({prev.get('link')}). "
                "Delete or rename it only if the user confirms this is a different upload")
        except ValueError:
            warn("upload.json exists but is unreadable")

    sett = settings(parsed["raw_settings"], chan, dsc, warn)
    c = CHANNELS[chan]
    return {
        "channel": {"key": chan, **{k: c[k] for k in ("name", "handle", "id")},
                    "project_dir": str((ROOT / c["project_dir"]).resolve()), "publish_log": str(log_path(chan))},
        "folder": str(folder), "slug": slug, "version": n,
        "files": {"mp4": str(mp4), "metadata": str(meta) if meta else None, "thumbnail": str(thumb) if thumb else None},
        "video": {"size_mb": round(mp4.stat().st_size / 1024 / 1024, 1), **v},
        "thumbnail": ti,
        "metadata_format": parsed["format"],
        "title": t, "title_chars": len(t), "title_options": parsed["title_options"],
        "description": dsc, "description_chars": len(dsc),
        "tags": parsed["tags"], "tags_studio": ", ".join(parsed["tags"]) + ("," if parsed["tags"] else ""),
        "tags_chars": tc,
        "pinned_comment": parsed["pinned_comment"],
        "settings": sett,
        "slot_hint_in_metadata": parsed["slot_hint"],
        "flags": {"section": parsed["flags_section"], "count": parsed["flags_count"]},
        "when": when,
        "checked_at_ist": now.isoformat(timespec="minutes"),
        "errors": errors, "warnings": warnings,
    }


def rel(p):
    try:
        return str(Path(p).relative_to(ROOT))
    except ValueError:
        return str(p)


def card(j):
    c, v, s, w, ti = j["channel"], j["video"], j["settings"], j["when"] or {}, j["thumbnail"]
    first = next((l for l in j["description"].splitlines() if l.strip()), "")
    mode = w.get("mode")
    sched = {"public": "PUBLIC NOW (goes live as soon as it processes)", "private": "PRIVATE (no schedule)"}.get(
        mode, w.get("label", "-") + (f"   (asked: \"{w.get('input')}\"" + (", rounded to the 15-min slot)" if w.get("rounded") else ")")))
    dims = f"{v['width']}x{v['height']}" if v.get("width") else "?"
    th = (f"{rel(j['files']['thumbnail'])}  ({ti['width']}x{ti['height']} {ti['format']}, {ti['bytes']//1024} KB)"
          if ti else "NONE")
    L = [
        "UPLOAD CARD (nothing has been sent to YouTube)",
        f"Channel    : {c['name']} ({c['handle']}, {c['id']})",
        f"File       : {rel(j['files']['mp4'])}  ({v['size_mb']} MB, {v.get('duration')} s, {dims})",
        f"Metadata   : {rel(j['files']['metadata']) if j['files']['metadata'] else 'NONE'}  [{j['metadata_format']}]",
        f"Title      : {j['title']}  ({j['title_chars']}/100)",
        f"Description: {first}  ({j['description_chars']}/5000 chars)",
        f"Tags       : {len(j['tags'])} tags, {j['tags_chars']}/500 chars",
        f"Thumbnail  : {th}",
        f"Settings   : {s['audience']} | {s['language']} | {s['category']}"
        f"{' (' + str(s['category_id']) + ')' if s['category_id'] else ''} | altered/synthetic: {'YES' if s['synthetic'] else 'no'}"
        f" | paid promotion: no",
        f"Visibility : {sched}",
        f"Pinned     : {j['pinned_comment'][:90] + ('...' if len(j['pinned_comment']) > 90 else '') if j['pinned_comment'] else '-'}"
        "  (post after it goes public)",
    ]
    if j["flags"]["section"]:
        L.append(f"Read first : {j['flags']['count']} items under \"{j['flags']['section']}\" in the metadata")
    L.append("Warnings   : " + ("none" if not j["warnings"] else ""))
    L += [f"  - {x}" for x in j["warnings"]]
    L.append("ERRORS     : " + ("none" if not j["errors"] else ""))
    L += [f"  - {x}" for x in j["errors"]]
    return "\n".join(L)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("path")
    ap.add_argument("--when", default="")
    ap.add_argument("--meta"); ap.add_argument("--thumb")
    ap.add_argument("--title-index", type=int)
    ap.add_argument("--channel")
    ap.add_argument("--card", action="store_true")
    ap.add_argument("--json")
    ap.add_argument("--now")
    a = ap.parse_args()
    CHANNELS.update(load_channels())
    if a.channel and a.channel not in CHANNELS:
        sys.exit(f"--channel must be one of {', '.join(CHANNELS)} (from {CHANNELS_FILE})")
    j = build(a)
    if a.json:
        Path(a.json).write_text(json.dumps(j, indent=2, ensure_ascii=False))
    print(card(j) if a.card else json.dumps(j, indent=2, ensure_ascii=False))
    sys.exit(2 if j["errors"] else 0)


if __name__ == "__main__":
    main()
