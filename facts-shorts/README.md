# facts-shorts

Narrated 45–60 s (up to ~75 s when the story earns it) YouTube Shorts in Hinglish (Roman script) about the surprising story behind
everyday things: a verified story, a script that sounds like a friend telling a fun fact, a free
AI voice, and a 2D animated explainer with real public-domain photos, built with Remotion.

**30 minute budget (0.14.0):** the video step aims at 30 minutes in total with a final render of at most 10; `anim.py speed` estimates the render first and `anim.py render` stops itself at the limit. A slower look (Blender) needs your yes to a stated time.

**Dynamic by default (0.9.0):** the video skill plans a visual hook in the first 3 s, continuous motion in every beat (camera, parallax, particles) and layered low-volume sound (beds 0.10-0.25, hits 0.20-0.35, voice about 8-12 LU above the effects). `anim.py check` reports the static seconds and the voice-vs-sfx balance. Rules and recipes: `skills/video/references/dynamic.md`; worked example: `templates/remotion-2d/src/examples/burj-reel/`.

| Skill | What it does |
|---|---|
| `/facts-shorts:ideas` | Topic cards (hook question, twist, payoff, category, why Indian viewers care, myth to check) and a ledger, `IDEAS.md`, so a topic is never pitched or made twice. |
| `/facts-shorts:research` | Sends the legwork to the `fact-finder` agent (Haiku): opened pages, a verbatim quote and URL per claim, myths and who debunked them, Commons image candidates with licences. The session model re-checks the key claims and writes `verify.md`: verified / myth / interpretation / unverified. |
| `/facts-shorts:script` | Beats table (hook → twist → payoff, each beat leading to the next), iterated with you, then `story.v1.json`: caption `text` and spoken `tts` per line (numbers as words, pauses, CAPS emphasis). Sources stay in verify.md. |
| `/facts-shorts:narrate` | No auditions: one full take with `en-in-commercial-1`, pace 1.0, word timings from the cached whisper large-v3 (`whisperalign.py`), from the pauses (`segalign.py`) if whisper is unavailable. |
| `/facts-shorts:video` | Storyboard for your OK (one drawn world per Short: the drawing acts out every line), Commons photos as short proof shots or cut-outs (downloaded only after your yes, licences logged), a 2D Remotion scene on the kit, synthesized sound effects, render, −14 LUFS, frame and loop checks. |
| `/facts-shorts:metadata` | Runs automatically after every video and every revision (also on its own): ONE title, ONE short engagement-first description (no "Sources:"; credits only where a CC BY / BY-SA licence or the Noto emoji needs them), 10-15 tags, pinned comment, upload settings, a "Before you upload" checklist, and a vertical 1080x1920 thumbnail built from the video's own assets (`scripts/thumbnail.py` + `thumbnail.json`). |
| `/facts-shorts:revise` | Numbered feedback → the next version (story, scene snapshot, mp4), re-voicing only when the words change. |
| `/facts-shorts:make` | All of it in order, with approval stops and a fresh-session handoff prompt after the heavy steps. |
| `facts-shorts:fact-finder` (agent) | The cheap evidence collector behind research and revise. |
| `facts-shorts:listener` (agent) | Fresh ears (Haiku) behind script: reads only the plain lines and reports what it could not follow or picture. |

Every step writes a handoff prompt (`<slug>/NEXT.md`) so the next one can start in a fresh, cheaper
session, and reports the Claude cost so far (`scripts/cost.py`, list prices from the session transcript).

## Gemini-app route (free with a Gemini plan)

Ideas, research and the script can run in the Gemini chat app as three Gemini skills (or Gems), with Claude
used only for the video. `gemini/` holds each skill's description and instructions (`ideas-skill.md`,
`research-skill.md`, `script-skill.md`, plus `quick-skill.md` for a topic → script shortcut with no research; `facts copy <name> [description]` copies them; worked examples are inside the
instructions, so nothing needs attaching), and `facts.sh`, which saves what you copied from Gemini
into `verify.md` / `story.v1.json`, runs the checker, and narrates on the free Gemini TTS key.
Step-by-step setup and use: [`gemini/GUIDE.md`](gemini/GUIDE.md).

## Install

```
/plugin marketplace add adroit28/claude-plugins
/plugin install facts-shorts@adroit-plugins
```

Requirements: macOS, Homebrew `ffmpeg`, Node + npm (Remotion renders in headless Chrome, which it
downloads on first render), Python 3 (scripts are stdlib only, except `thumbnail.py`, which needs Pillow: `scripts/setup.sh` makes a venv at `~/.cache/facts-shorts/venv`, installing with `--isolated` from pypi.org), and the OFL fonts Anton and Barlow
Condensed (ExtraBold, SemiBold) in `<content>/fonts/`. `scripts/setup.sh` checks everything.

## Content folder

`$CLAUDE_PROJECT_DIR/facts-channel/` (or `FACTS_DIR`):

```
channel.json      name, tagline, avatar (outro card), voice, style prompt, pace, length, categories
IDEAS.md          topic ledger
fonts/            Anton-Regular.ttf, BarlowCondensed-ExtraBold.ttf, BarlowCondensed-SemiBold.ttf
cost_log.jsonl    one line per cost report
<slug>/           verify.md, story.vN.json, src/ (photos + sources.json), build/, anim/, <slug>_vN.mp4,
                  metadata.md, thumbnail.json, thumbnail-<slug>.jpg (vN: metadata.vN.md, thumbnail-<slug>_vN.jpg),
                  notes.md, NEXT.md
```

`channel.json` (all keys optional; these are the defaults):

```json
{"name": "", "tagline": "for more surprising stories", "avatar": "☎️",
 "voice": "gemini:en-in-commercial-1", "pace": 1.0, "length": {"min": 30, "max": 60},
 "style": "AUDIO PROFILE: ... DELIVERY: ...", "timezone": "Asia/Kolkata",
 "categories": ["money/objects", "medicine/science", "superstitions", "words/habits", "India history"]}
```

An empty `name` makes the outro say "Like & Subscribe".

## Voice

Gemini `gemini-3.8-flash-tts` on a free-tier key (`GEMINI_FREE_KEY` in `~/.config/facts-shorts/.env`;
an AI Studio key from a Google Cloud project without billing). The en-IN voices read Roman-script
Hinglish; CAPS words get emphasis, `...` and `<short pause>` give pauses. Free-tier prompts may be
used to improve Google products. `gemini-paid:<voice>` (~₹0.65 per 30 s) only when you ask;
`own:<file>` for your own recording.

## Word timing: whisper first, pauses as fallback

Since 0.12 `whisperalign.py` times the words: faster-whisper large-v3 (already cached; loaded with
`local_files_only`, never downloaded) transcribes each pause-to-pause chunk of the take with
language "en" and the nearby tts text as the prompt, which makes it transcribe Hinglish instead of
translating it; the heard words are mapped onto the caption words and snapped to the pauses. The
segalign estimates below drifted up to 2-3 s on two Shorts (paper-fold-103, burj-sewage), because a
Gemini take can run 10-15 s with no pause. If no python with faster-whisper or no cached model is
found, whisperalign exits with code 3 and narrate falls back to segalign.

The fallback: plain English Whisper (no prompt) translates Hinglish instead of transcribing it ("It was a phone call that
said hello..."), so their word times are wrong. `segalign.py` finds the speech segments between
pauses (ffmpeg silencedetect), assigns the script's words to segments with a small dynamic
programme (phrase lengths vs segment lengths, line breaks at the longer pauses), and spreads the
words inside each segment by length. It prints the segment table and writes `build/segments.json`,
which you can fix by hand. If a Python with faster-whisper and a cached English model is around,
`--anchors` lets the English words it does catch (names, loan words) pin the groups; nothing is
ever downloaded.

## Rules built in

Verified facts only (sources in verify.md, none in the story file) · downloads only after an
explicit yes · public-domain photos and drawn graphics over generated people · one free take per
request · versions only go up · the like & subscribe card (3 s) is asked every time (off = clean loop) ·
"Narration voice is AI-generated." in every description.
