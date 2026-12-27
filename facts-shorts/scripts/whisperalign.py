#!/usr/bin/env python3
"""Word timings for Hinglish narration from whisper large-v3 word timestamps (default since 0.12; segalign.py is the fallback).

  whisperalign.py <story.vN.json> [--audio build/take.wav] [--lead 0.5] [--python <py with faster-whisper>]
                  [--model large-v3] [--out build/words_whisper.json] [--no-update]

Why: segalign.py spreads words by spoken length between pauses, and a Gemini take often runs 10-15 s with no pause,
so mid-phrase words drift up to 2-3 s (paper-fold-103, burj-sewage). Whisper large-v3 hears Hinglish fine when told
language="en" with the line's spoken (tts) text as the prompt.

1. ffmpeg silencedetect (-35 dB, >= 0.25 s) finds the pauses; the take is cut at their midpoints into chunks (a chunk
   over 28 s is cut again at its shorter pauses >= 0.12 s). Each chunk is transcribed on its own (a full-file pass
   drifts into English translation on long takes), with the script words around that part of the take as the prompt.
2. Whisper's words are aligned to the spoken tokens of the caption words (the line's tts: "2011" -> "twenty eleven")
   by a fuzzy dynamic programme (spelling variants like oopar/upar, potty/paati match). A caption word whisper missed
   is spread over the gap between its matched neighbours.
3. Snapping: the first word of a chunk starts where the pause ends (whisper pins it to the chunk start), an end that
   runs into a pause stops at the pause start; times are monotonic with no overlaps.
4. --lead S pads S seconds of silence before the voice -> build/<audio>_lead<ms>.wav, and shifts every word by S.

Writes build/whisper_words.json (raw chunk passes) and build/words_whisper.json (same schema as words_segments.json:
line, i, w, start, end) and sets narration.audio / words / lead in the story.

Never downloads: the model is loaded with local_files_only. Exit code 3 = whisper not available (no python with
faster-whisper, or the model is not cached) -> run segalign.py instead. Stdlib + ffmpeg here; the transcription runs in
the faster-whisper python (FACTS_WHISPER_PY or --python; default <content root>/../shorts/.venv/bin/python).
"""
import argparse, difflib, glob, json, os, pathlib, re, subprocess, sys, tempfile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import Story, duration
from segalign import silences, words_of

UNAVAILABLE = 3


def norm(t):
    t = re.sub(r"[^a-z0-9]", "", t.lower())
    return re.sub(r"(.)\1+", r"\1", t)          # gandaa/ganda, oopar/opar


def find_python(arg, st):
    cands = [arg, os.environ.get("FACTS_WHISPER_PY")]
    for base in [st.dir, *st.dir.parents][:5]:
        cands.append(str(base / "shorts" / ".venv" / "bin" / "python"))
    if os.environ.get("CLAUDE_PROJECT_DIR"):
        cands.append(os.path.join(os.environ["CLAUDE_PROJECT_DIR"], "shorts", ".venv", "bin", "python"))
    for c in cands:
        if c and os.path.exists(c):
            if subprocess.run([c, "-c", "import faster_whisper"], capture_output=True).returncode == 0: return c
    return None


def model_cached(model):
    hub = os.environ.get("HF_HUB_CACHE") or os.path.join(os.environ.get("HF_HOME", os.path.expanduser("~/.cache/huggingface")), "hub")
    return bool(glob.glob(os.path.join(hub, "models--Systran--faster-whisper-%s" % model, "snapshots", "*", "model.bin")))


def chunks_of(wav, total, noise):
    long_ = [(a, b if b is not None else total) for a, b in silences(wav, noise, 0.25)]
    short = [(a, b if b is not None else total) for a, b in silences(wav, noise, 0.12)]
    inner = [(a, b) for a, b in long_ if a > 0.02 and b < total - 0.02]
    cuts = [0.0] + [(a + b) / 2 for a, b in inner] + [total]
    out = []
    for a, b in zip(cuts, cuts[1:]):
        while b - a > 28:                        # whisper's window is 30 s: cut at the latest short pause before 28 s
            mids = [(x + y) / 2 for x, y in short if a + 5 < (x + y) / 2 < a + 28]
            m = mids[-1] if mids else a + 28
            out.append((a, m)); a = m
        out.append((a, b))
    return out, long_


TRANSCRIBE = r"""
import json, os, subprocess, sys, tempfile
os.environ["HF_HUB_OFFLINE"] = "1"
from faster_whisper import WhisperModel
job = json.load(open(sys.argv[1]))
m = WhisperModel(job["model"], device="cpu", compute_type="int8", local_files_only=True)
res = []
for c in job["chunks"]:
    t = tempfile.mktemp(suffix=".wav")
    subprocess.run(["ffmpeg", "-v", "quiet", "-y", "-ss", str(c["start"]), "-to", str(c["end"]), "-i", job["audio"], t], check=True)
    segs, _ = m.transcribe(t, language="en", initial_prompt=c["prompt"], word_timestamps=True, beam_size=5,
                           vad_filter=False, condition_on_previous_text=False)
    ws = [dict(w=x.word.strip(), start=round(x.start + c["start"], 3), end=round(x.end + c["start"], 3), p=round(x.probability, 3))
          for s in segs for x in s.words]
    os.remove(t)
    res.append(dict(start=c["start"], end=c["end"], words=ws))
json.dump(res, open(sys.argv[2], "w"))
"""


def spoken_tokens(st):
    """[(caption word index, norm spoken token, norm caption word)] via each line's tts (numbers as words)."""
    out, k0 = [], 0
    for l in st.lines:
        cap = l["text"].split()
        tts = re.sub(r"<[^>]*>", " ", l.get("tts") or l["text"]).split()
        cn, tn = [norm(w) for w in cap], [norm(w) for w in tts]
        for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, cn, tn, autojunk=False).get_opcodes():
            if op == "equal":
                for d in range(i2 - i1): out.append((k0 + i1 + d, tn[j1 + d], cn[i1 + d]))
            elif op in ("replace", "insert") and j2 > j1:
                ci = list(range(i1, i2)) or [max(i1 - 1, 0)]
                for d, j in enumerate(range(j1, j2)):                   # spread tts tokens over the caption words
                    c = ci[min(len(ci) - 1, d * len(ci) // (j2 - j1))]
                    out.append((k0 + c, tn[j], cn[c]))
        k0 += len(cap)
    return [t for t in out if t[1]]


def align(toks, heard):
    sim = lambda a, b: difflib.SequenceMatcher(None, a, b).ratio() if a and b else 0.0
    n, m = len(toks), len(heard)
    S = [[0.0] * (m + 1) for _ in range(n + 1)]; P = [[""] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1): S[i][0], P[i][0] = -0.4 * i, "u"
    for j in range(1, m + 1): S[0][j], P[0][j] = -0.4 * j, "l"
    score = lambda i, j: max(sim(toks[i][1], heard[j]["n"]), sim(toks[i][2], heard[j]["n"]))
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            s = score(i - 1, j - 1)
            S[i][j], P[i][j] = max((S[i - 1][j - 1] + (s if s >= 0.5 else -0.6), "d"), (S[i - 1][j] - 0.4, "u"), (S[i][j - 1] - 0.4, "l"))
    i, j, hit = n, m, {}
    while i > 0 or j > 0:
        p = P[i][j]
        if p == "d":
            if score(i - 1, j - 1) >= 0.5: hit[i - 1] = j - 1
            i, j = i - 1, j - 1
        elif p == "u": i -= 1
        else: j -= 1
    return hit


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("story"); ap.add_argument("--audio", help="default: narration.audio_raw (the take without lead)")
    ap.add_argument("--lead", type=float, help="seconds of silence before the voice (default: narration.lead or 0)")
    ap.add_argument("--python", help="python with faster-whisper (default: FACTS_WHISPER_PY or ../shorts/.venv)")
    ap.add_argument("--model", default="large-v3"); ap.add_argument("--noise", default="-35")
    ap.add_argument("--out", default="build/words_whisper.json"); ap.add_argument("--no-update", action="store_true")
    a = ap.parse_args()
    st = Story(a.story); n = st.data["narration"]
    rel = a.audio or n.get("audio_raw") or n.get("audio")
    if not rel: sys.exit("no narration audio yet: run tts.py first")
    wav = st.p(rel); lead = a.lead if a.lead is not None else n.get("lead", 0.0)
    if rel == n.get("audio") and n.get("audio_raw") is None and lead:
        print("note: timing %s and adding a %g s lead; pass --audio <take without lead> if it already has one" % (rel, lead))

    py = find_python(a.python, st)
    if not py:
        print("whisper unavailable: no python with faster-whisper (set FACTS_WHISPER_PY or --python). Fallback: segalign.py"); sys.exit(UNAVAILABLE)
    if not model_cached(a.model):
        print("whisper unavailable: faster-whisper-%s is not in the Hugging Face cache, and it is never downloaded without "
              "the user's yes. Fallback: segalign.py" % a.model); sys.exit(UNAVAILABLE)

    total = duration(wav)
    chunks, pauses = chunks_of(wav, total, a.noise)
    words = words_of(st)
    tts_all = [w for l in st.lines for w in re.sub(r"<[^>]*>", " ", l.get("tts") or l["text"]).split()]
    job = {"model": a.model, "audio": str(wav), "chunks": []}
    for c0, c1 in chunks:                        # prompt: the script words around this part of the take
        k0, k1 = int(len(tts_all) * c0 / total), int(len(tts_all) * c1 / total + 0.999)
        job["chunks"].append({"start": round(c0, 3), "end": round(c1, 3), "prompt": " ".join(tts_all[max(0, k0 - 25):k1 + 25])})
    st.build.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        jp, rp = os.path.join(td, "job.json"), os.path.join(td, "res.json")
        json.dump(job, open(jp, "w"))
        print("whisper %s on %d chunk(s) of %s (local, about 1.5x the take length on CPU)..." % (a.model, len(chunks), wav.name), flush=True)
        r = subprocess.run([py, "-c", TRANSCRIBE, jp, rp], capture_output=True, text=True)
        if r.returncode:
            print("whisper failed: %s. Fallback: segalign.py" % (r.stderr.strip().splitlines() or ["?"])[-1]); sys.exit(UNAVAILABLE)
        res = json.load(open(rp))
    (st.build / "whisper_words.json").write_text(json.dumps({"audio": rel, "model": a.model, "language": "en", "chunks": res}, indent=1, ensure_ascii=False))

    heard = []
    for c in res:
        for q, x in enumerate(c["words"]):
            nw = re.sub(r"[^\w]", "", x["w"])
            heard.append(dict(n=norm(nw), start=x["start"], end=x["end"], first=q == 0, p=x["p"]))
    toks = spoken_tokens(st)
    hit = align(toks, heard)
    per = {}
    for ti, (k, _, _) in enumerate(toks):
        if ti in hit: per.setdefault(k, []).append(heard[hit[ti]])

    def snap_start(t, first):
        for s0, s1 in pauses:
            if (first and s0 - 0.01 <= t <= s1 + 0.3) or s0 + 0.02 < t < s1 - 0.02: return s1
        return t

    N = len(words); S = [None] * N; E = [None] * N
    for k, hs in per.items():
        S[k] = snap_start(hs[0]["start"], hs[0]["first"]); E[k] = max(h["end"] for h in hs)
    missed = [k for k in range(N) if S[k] is None]
    k = 0
    while k < N:                                 # spread missed words over the gap between matched neighbours
        if S[k] is not None: k += 1; continue
        j = k
        while j < N and S[j] is None: j += 1
        a0 = E[k - 1] if k > 0 else (pauses[0][1] if pauses and pauses[0][0] <= 0.02 else 0.0)
        b0 = S[j] if j < N else total
        if k > 0 and j < N and b0 - a0 < 0.06 * (j - k):          # neighbours overlap: borrow from the previous word
            a0 = min(a0, S[k - 1] + 0.06); E[k - 1] = a0
        wt = [len(words[q][2]) + 2 for q in range(k, j)]; t = a0
        for q, w_ in zip(range(k, j), wt):
            d = (b0 - a0) * w_ / sum(wt); S[q], E[q] = t, t + d; t += d
        k = j
    for k in range(N):
        for s0, s1 in pauses:
            if s0 < E[k] <= s1 + 0.05 and S[k] < s0: E[k] = s0
        if k + 1 < N:
            if S[k + 1] < S[k] + 0.04:           # same or earlier start: give word k room
                S[k + 1] = S[k] + 0.06; E[k + 1] = max(E[k + 1], S[k + 1] + 0.06)
            E[k] = min(E[k], S[k + 1])
        if E[k] - S[k] < 0.06: E[k] = min(S[k] + 0.06, S[k + 1] if k + 1 < N else total)
    out = [{"line": w[0], "i": w[1], "w": w[2], "start": round(S[k] + lead, 3), "end": round(min(E[k], total) + lead, 3)}
           for k, w in enumerate(words)]
    for x, y in zip(out, out[1:]):
        assert x["start"] < x["end"] <= y["start"] + 1e-6, (x, y)
    outp = st.p(a.out); outp.write_text(json.dumps(out, indent=0, ensure_ascii=False))

    print("%d chunks, %d words, %d heard, %d spread (not heard)" % (len(chunks), len(out), N - len(missed), len(missed)))
    for l in st.lines:
        ws = [w for w in out if w["line"] == l["id"]]
        print("  %s %6.2f-%6.2f  %s" % (l["id"], ws[0]["start"], ws[-1]["end"], " ".join("%s@%.2f" % (w["w"], w["start"]) for w in ws)))
    if missed: print("spread (check by ear): " + ", ".join("%s %s" % (words[k][0], words[k][2]) for k in missed))
    old = st.build / "words_segments.json"
    if old.exists():
        o = json.loads(old.read_text())
        if len(o) == len(out):
            d = sorted(((w["start"] - v["start"]), v["line"], v["w"]) for w, v in zip(out, o))
            big = max(d, key=lambda x: abs(x[0]))
            print("vs segalign: %d of %d words differ by > 0.15 s, worst %+.2f s (%s %s)" % (sum(abs(x[0]) > 0.15 for x in d), len(d), *big))

    audio = wav
    if lead > 0:
        audio = st.build / ("%s_lead%d.wav" % (wav.stem, round(lead * 1000)))
        if not a.no_update or not audio.exists():
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af", "adelay=%d:all=1" % round(lead * 1000), str(audio)], check=True)
    if a.no_update: return
    if st.rendered():
        print("note: %s is already rendered; story not updated (revise makes the next version)" % st.mp4.name); return
    n["audio"] = str(audio.relative_to(st.dir)); n["words"] = a.out; n["lead"] = lead
    n["words_note"] = "whisper %s word timestamps per pause-to-pause chunk, snapped to pauses (whisperalign.py)" % a.model
    st.save(); print("story updated: audio %s, words %s, lead %g s" % (n["audio"], a.out, lead))


if __name__ == "__main__":
    main()
