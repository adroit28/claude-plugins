#!/usr/bin/env python3
"""Check a facts story file before narration or the video. Exit 1 on any error.

  validate.py <story.vN.json> [--stage script|video]

script stage: schema tag, unique line ids, verify.md next to the story, no sources or URLs in the
story (they live in verify.md), every line whose caption has digits has a `tts` with the number
spelled out, a length estimate from the spoken (tts) words (up to the story's max, 60 s by default, is fine; up to
75 s is a note, story first; over 75 s a warning), the disclosure line, and warnings for gimmick phrasing, quote marks
around more than a couple of words (paraphrases must not look like quotes), Devanagari script (narration is
Roman-script Hinglish), lines that are too long, and storytelling smells from style.md: a line packing two or more
connectors (two ideas in one line), more than two numbers in a line, rare Hindi where English is natural (aawaz,
registaan...), and too many lines starting with "Aur" (a fact list with glue).
video stage adds: narration audio and words exist and cover every script word, the anim project
exists, every image in anim/public is logged in src/sources.json with a usable licence.
"""
import argparse, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import Story, channel

WPS = 2.95     # Short #1: 90 words in 30.5 s of speech at pace 1.0 (en-in-commercial-1, Hinglish)
GIMMICK = [r"shock kar de", r"hil jaoge", r"dimaag hil", r"yakeen nahi hoga", r"you won'?t believe", r"lost an argument",
           r"99% log", r"koi nahi jaanta", r"nobody knows", r"secret jo", r"mind[- ]?blow"]
IMG = (".jpg", ".jpeg", ".png", ".webp")
HEDGE = r"reportedly|kaha jaata hai|maana jaata hai|bola jaata hai"
WEAK = r"unverified|unproven|unknown|reportedly|weak"
SOFT_MAX = 75  # story first: over the story max up to this is a note, not a fight (style.md, Format)
CONNECT = [r"phir bhi", r"isliye", r"kyunki", r"balki", r"jabki", r"isi wajah se"]
HINDI_NOUN = {"aawaz": "sound", "awaaz": "sound", "aavaaz": "sound", "registaan": "desert", "registan": "desert",
              "bhukamp": "earthquake", "bhookamp": "earthquake", "surakshit": "safe", "raftaar": "speed",
              "dhwani": "sound", "aavishkaar": "invention", "avishkar": "invention", "vaigyanik": "scientist",
              "ekmaatra": "only", "sannata": "silence", "yantra": "machine"}


def verdicts(md):
    """{claim number: verdict text} from verify.md: '## 3. claim: VERDICT' headings and '| 3 | verdict | ...' table rows."""
    out = {}
    for m in re.finditer(r"^##\s+(\d+)\.\s*(.*)$", md, re.M): out[int(m.group(1))] = out.get(int(m.group(1)), "") + " " + m.group(2)
    for m in re.finditer(r"^\|\s*(\d+)\s*\|\s*([^|]*)\|", md, re.M): out[int(m.group(1))] = out.get(int(m.group(1)), "") + " " + m.group(2)
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("story"); ap.add_argument("--stage", choices=["script", "video"], default="script")
    a = ap.parse_args()
    st = Story(a.story); d = st.data; ch = channel(st.root); err, warn = [], []

    if d.get("schema") != "facts-story/1.0": warn.append("schema should be facts-story/1.0")
    if not (st.dir / "verify.md").exists(): err.append("no verify.md next to the story (research writes it; sources live there)")
    raw = json.dumps(d, ensure_ascii=False)
    if re.search(r"https?://", raw): err.append("URL in the story file: sources belong in verify.md / src/sources.json, not the story")
    if d.get("facts"): warn.append("story has a facts list: this channel keeps facts and sources in verify.md")
    ids = [l["id"] for l in st.lines]
    if len(set(ids)) != len(ids): err.append("duplicate line ids")
    for l in st.lines:
        t, s = l["text"], l.get("tts")
        if re.search(r"\d", t) and not s: err.append("line %s has digits in its caption but no tts: spell the number out in tts (\"eighteen seventy-seven\")" % l["id"])
        if s and re.search(r"\d", re.sub(r"<[^>]+>", "", s)): err.append("line %s tts still has digits: write them as spoken words" % l["id"])
        if re.search(r"[ऀ-ॿ]", t + (s or "")): err.append("line %s has Devanagari: narration is Roman-script Hinglish" % l["id"])
        for g in GIMMICK:
            if re.search(g, t, re.I): warn.append("line %s: gimmick phrasing %r (the channel avoids fake shock promises)" % (l["id"], g))
        for q in re.findall(r'"([^"]+)"', t):
            if len(q.split()) > 3: warn.append("line %s: %r is in quote marks: only exact words someone said go in quotes" % (l["id"], q))
        n = len(t.split())
        if n > 30: warn.append("line %s has %d words: probably more than one idea, split it" % (l["id"], n))
        low = (s or t).lower()
        hits = [c for c in CONNECT if re.search(r"\b%s\b" % c, low)]
        if len(hits) >= 2: warn.append("line %s has %s: two ideas in one line? split it or cut a step (style.md craft rule 4)" % (l["id"], " + ".join(hits)))
        nums = re.findall(r"\d[\d,.]*", re.sub(r"\b(19|20)\d\d\b", "", t))
        if len(nums) > 2: warn.append("line %s has %d numbers (%s): one main number per line, each with a picture (craft rule 6)" % (l["id"], len(nums), ", ".join(nums)))
        for w, en in HINDI_NOUN.items():
            if re.search(r"\b%s\b" % w, (t + " " + (s or "")).lower()): warn.append("line %s says %r: say %r (light Hindi only)" % (l["id"], w, en))
    aur = [l["id"] for l in st.lines if re.match(r"\s*aur\b", l["text"], re.I)]
    if len(aur) > 3: warn.append("%d lines start with \"Aur\" (%s): can each one be an isliye or a lekin instead? (craft rule 2)" % (len(aur), ", ".join(aur)))
    vf = st.dir / "verify.md"
    verd = verdicts(vf.read_text()) if vf.exists() else {}
    for l in st.lines:   # WARN only; lines without a claim id are skipped silently
        ids = [int(x) for x in re.findall(r"\d+", str(l.get("claim", l.get("claims", ""))))]
        weak = [i for i in ids if re.search(WEAK, verd.get(i, ""), re.I)]
        if weak and not re.search(HEDGE, l["text"] + " " + (l.get("tts") or ""), re.I):
            warn.append("line %s states claim %s flatly but verify.md marks it weak/unverified: hedge it (reportedly / kaha jaata hai / maana jaata hai)" % (l["id"], ", ".join(map(str, weak))))
    spoken = lambda l: re.sub(r"<[^>]+>|\.\.\.", " ", l.get("tts") or l["text"]).split()
    n = sum(len(spoken(l)) for l in st.lines); pace = d["narration"].get("pace", ch["pace"])
    lo, hi = ch["length"]["min"], d.get("length", {}).get("max", ch["length"]["max"])
    est = n / WPS / pace
    print("%d spoken words, estimated %.1f s of speech at pace %g (target up to %g s, fine up to %g s if the beats earn it; plus the card if on)" % (n, est, pace, hi, SOFT_MAX))
    if hi < est <= SOFT_MAX: print("note: %.1f s is over the %g s target: fine if every beat earns its place; offer the user a list of cuts or pace 1.05-1.1, never cut silently" % (est, hi))
    if est > SOFT_MAX: warn.append("estimated %.1f s: over %g s; offer the user cuts (about %d words) or a faster pace" % (est, SOFT_MAX, int((est - SOFT_MAX) * WPS * pace) + 1))
    if est < lo - 4: warn.append("estimated %.1f s: short (the channel runs %g-%g s)" % (est, lo, hi))
    if "AI-generated" not in raw: warn.append('disclosure should say "Narration voice is AI-generated."')

    if a.stage == "video":
        nar = d["narration"]
        for k in ("audio", "words"):
            if not nar.get(k) or not st.p(nar[k]).exists(): err.append("narration.%s missing: run tts.py then whisperalign.py (or segalign.py)" % k)
        if nar.get("words") and st.p(nar["words"]).exists():
            got = {(w["line"], w["i"]) for w in json.loads(st.p(nar["words"]).read_text())}
            need = {(l, i) for l, i, _ in st.script_words()}
            if got != need: err.append("words file does not match the script (%d vs %d words): re-run whisperalign.py (or segalign.py)" % (len(got), len(need)))
        an = st.dir / d.get("anim", {}).get("dir", "anim")
        if not (an / "src" / "Scene.tsx").exists(): err.append("no anim project: run anim.py init")
        log = st.dir / "src" / "sources.json"
        srcs = json.loads(log.read_text()) if log.exists() else {}
        for p in sorted((an / "public").glob("*")) if an.exists() else []:
            if p.suffix.lower() not in IMG: continue
            e = srcs.get(p.name)
            if not e: err.append("image %s is not logged in src/sources.json (title, page, licence)" % p.name)
            elif e.get("rights") in ("unusable", "doubtful"): err.append("image %s has rights %s" % (p.name, e["rights"]))
            elif e.get("rights") == "cc" and not e.get("attribution"): warn.append("image %s is CC: put its attribution in the description" % p.name)

    for w in warn: print("warn:", w)
    for e in err: print("ERROR:", e)
    print("OK" if not err else "%d error(s)" % len(err))
    sys.exit(1 if err else 0)


if __name__ == "__main__":
    main()
