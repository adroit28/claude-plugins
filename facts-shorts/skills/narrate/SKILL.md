---
name: narrate
description: Voice an approved facts-channel Hinglish script with free Gemini TTS en-IN voices - make one full take (no auditions) (default en-in-commercial-1, pace 1.0, the channel's style prompt), then time every word with the cached whisper large-v3 (whisperalign.py, per pause-to-pause chunk, language en + the tts text as prompt; segalign.py from the pauses as the fallback) with a lead-in for the opening sound, and let the user check pronunciation by ear. Use when the user says "narrate this", "voice options", "audition voices", "try another voice", "use my recording", "faster", "slower", or invokes /facts-shorts:narrate.
---

# Narrate

Approved story in, `build/narration_*_lead*.wav` + `build/words_whisper.json` (or `build/words_segments.json` from the fallback) registered in the story.

## Paths

| What | Where |
|---|---|
| Story | `<root>/<slug>/story.v<N>.json` (`<root>` = `${CLAUDE_PROJECT_DIR}/facts-channel`, `FACTS_DIR` overrides) |
| Scripts | `${CLAUDE_PLUGIN_ROOT}/scripts/{validate.py,tts.py,whisperalign.py,segalign.py,setup.sh,cost.py}` (stdlib, `python3`; whisperalign runs the transcription in a python with faster-whisper: `FACTS_WHISPER_PY`, else `<root>/../shorts/.venv/bin/python`) |
| Keys | `~/.config/facts-shorts/.env` `GEMINI_FREE_KEY=` (AI Studio key from a project without billing); falls back to `~/.config/football-stories/.env`. Never in the plugin or the story |
| Channel | `<root>/channel.json`: `voice`, `style`, `pace` |

`<story>` is the FULL path to `story.v<N>.json` (a file, never the folder). Pass that file to every script.

## Inputs

| Input | Default |
|---|---|
| Voice | Always `en-in-commercial-1`. No auditions (they cost Claude tokens for nothing); only if the user explicitly asks for other voices, run `tts.py --audition <voices>` |
| Pace | 1.0 (30 s at 1.0 was right for this channel) |
| Lead | story `narration.lead` (0.5 s when the opening has a sound) |
| Own recording | none (`own:<file>`) |

## Procedure

1. **Check.** `python3 validate.py <story>`; stop on errors. If `<slug>_v<N>.mp4` exists, use `revise`. First run in a new setup: `bash setup.sh` (fonts, key).
2. **No audition.** Use `en-in-commercial-1` straight away; don't generate audition files. Only if the user explicitly asks to hear other voices: `tts.py <story> --audition <voices>` (free tier, lines 1–2; mention once that free-tier prompts may be used to improve Google products), `open` the files and ask which. Never audition on the paid key unless asked.
3. **One take.** `python3 tts.py <story> --voice gemini:<voice> --pace 1.0`. One call per request; never loop takes to pick a best one. tts.py never overwrites a take (a second take gets `_2`). HTTP 429: say so and offer to wait, or the paid key (≈₹0.65 per 30 s, only if the user says yes).
4. **Length.** Read the duration line. Over 40 s (or `length.max`): propose words to cut (don't speed up past 1.0 unless asked). Under ~27 s: mention it.
5. **Time the words (whisper first).** `python3 whisperalign.py <story>` (uses `narration.lead`; `--lead 0.5` to set it; about 1.5x the take length on CPU). It runs the cached faster-whisper large-v3 on each pause-to-pause chunk of the take (language en, the nearby tts text as prompt; a full-file pass drifts into English translation on long takes), maps the heard words onto the caption words, snaps them to the pause edges and prints one row per line with every word's time, the words it had to spread (not heard: check those by ear) and, if a segalign file exists, how far the two differ. Why: segalign spreads words by length between pauses and Gemini takes run 10-15 s without a pause, so mid-phrase words drifted up to 2-3 s on paper-fold-103 and burj-sewage.
   - **Exit code 3 = whisper unavailable** (no python with faster-whisper, or large-v3 not cached) or failed: say so in one line and fall back to `python3 segalign.py <story>`. Read its segment table: each row should be a natural phrase, line breaks at the longer pauses; if a group looks shifted, edit `build/segments.json` (`line`, `i0`, `i1` per segment) and re-run with `--segments build/segments.json`.
   - A word still wrong after whisper: fix its `start`/`end` in `build/words_whisper.json` by hand (keep times monotonic, no overlaps).
   - **Never download a Whisper model (or any model) without asking the user first.** whisperalign loads with `local_files_only` and exits 3 instead of downloading.
6. **Pronunciation by ear.** Tell the user the seconds of the risky words (names, Hindi words the voice may anglicise like "sunai", "pehle", English loan words) from the segment table, `open` the wav, and ask them to listen. If one is wrong: change that line's `tts` (respell: "Fleming" → "Flemming", or move CAPS), and make one new take (free) only after they agree.
7. **Pace changes** need no new take: `tts.py <story> --from-take build/take_<voice>.wav --pace 0.97`, then whisperalign again (segalign if whisper is unavailable).
8. **Cost.** `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/cost.py --step "narrate" --slug <slug>`.
9. **Hand over.** Voice + tier (free), duration (+ lead), word timing used (whisper or the segalign fallback) and its summary, flags, the wav path, cost lines. Write `<slug>/NEXT.md` with `/facts-shorts:video <story>` + voice/length/visual notes, and show it. Do not ask for a render that breaks the video skill's 30 min budget (no "use Blender", no "match the reference at any cost") unless the user asked for it and accepted the hours.

## Hard rules

- Free tier only unless the user asks; one take per request; state the cost of any paid call.
- No model downloads (Whisper multilingual or otherwise) without the user's explicit yes.
- Keys only in `~/.config/.../.env`; never print them.
- The description must carry "Narration voice is AI-generated." (story `disclosure`). No voice cloning of real people.
