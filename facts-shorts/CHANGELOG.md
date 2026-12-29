# Changelog

## 0.19.0 (2026-12-30)
- 3D world library: the underground world from rahul-borewell v2 (`world3d/underground`): village yard, borewell shaft seen from inside, pit that is dug during the shot, diggers, night work lights, side tunnel, rock face, stretcher, procedural earth and rock material. Also `Runner` (a running child), the fall, `Down` (six lit storeys) and `Days` (day and night from the bottom). Examples `example-borewell.tsx` and `example-opening.tsx`, guide in `references/world3d.md`.
- `Human`: new kind `boy` (a child of about 11), `legs` (sit, squat, walk), `helmet`, `lamp`, cupped hands (`arms.palm`). Men look the same as before.
- 19 synthesized sounds ship with it; `anim.py world` now copies every world's `sfx`.

## 0.18.0 (2026-12-30)
- 3D world library: the snow world from siachen-six-days v2 (`world3d/snow`): glacier, ice wall and avalanche, camp tents, 35 ft stepped pit, buried tent, sunrise ridge, falling and blowing snow, helicopter, lanterns, hospital corridor, and `Soldiers`, men in winter suits with covered faces and 12 poses. Examples `example-siachen.tsx` (whole Short) and `example-thumb.tsx`; guide in `references/world3d.md`.
- Four synthesized sounds ship with it (radio, muffled saws, rotor, ice scrape); `anim.py world` copies them.
- Lesson in the guide: a new picture for every phrase of the hook. One long shot for the first 10 s was rejected.

## 0.17.0 (2026-12-27)
- 3D world library, from gravity-hole v1: `PlanetShot` (globe with a dip or bulge anywhere, sagging grid, water streaks, India's outline as a size comparison; the Earth cut open with hot rock and a sinking sea floor; ancient India map), `planetPath`, `Qutub`, `LevelSheet`, `Dive`. Example `example-planet.tsx`, guide in `references/world3d.md`. `GlobeShot` looks the same as before (old and new frames compared, about 80 dB PSNR).
- gravity-hole, first version + metadata: about 17 turns, 14 min, $3.65 (simeulue-smong 25 turns, 21 min, $5.07).

## 0.16.0 (2026-12-27)
- 3D world library: the beach from simeulue-smong v2 (`BeachShot`: sea that goes out or floods in, village then / now, hill path, fish) and `Folk`, a light crowd with women and children that runs, walks, crouches and sits. Example `example-beach.tsx`, guide in `references/world3d.md`. The open sea looks the same as before.
- `Water`: optional `depth`, `mud`, `grid` on a sea, and `drift`, so foam travels with a moving wave (fixed foam shimmered).
- simeulue-smong, first version + metadata: about 25 turns, 21 min, $5.07 (point-nemo 24 turns, 38 min, $5.17).

## 0.15.0 (2026-12-27)

Tested on chaar-din-samundar against point-nemo (0.14.0), first version + metadata: about 23 vs 38 working minutes, but about 47 vs 24 turns and $6.82 vs $5.17. The 20-turn target is still unproven.

- Shared install: `anim.py init` clones one `node_modules` + render browser from `~/.cache/facts-shorts/runtime`. Every new Short used to download 171 MB of Chrome on its first render (measured: 416 s).
- Shared 3D world: `templates/world3d` (globe, open sea, ships, spray) from dangerous-seas v2, added with `init --world3d` or `anim.py world`; assets in `<root>/_shared/world3d`; guide in `references/world3d.md`.
- Realistic men in the 3D world: `Human` (MakeHuman, CC0; posed arms and head), assets in `_shared/world3d/people`. Sea: `camPath` camera keys, `veil`, `ridge`, finer ripples close up.
- `anim.py still` renders all key frames with one bundle and one browser (`shots.mjs`).
- Look approval: `render` refuses v1 until `anim.py look --ok "<the user's words>"`.
- Turn budget (about 20) in the video skill; `still`/`speed`/`render` print turns and minutes so far; `cost.py` logs both.
- `frame-checker` agent reads the sheets. Two sessions per Short in `make`.
- `cost.py`: added Opus 5.6 (was priced as Opus 5, too high), Sonnet 5.5/5.6, Haiku 5.5, Fable 5.2.

## 0.14.0 (30 minute time budget for the video step)
teen-patthar-dam was built in Blender Cycles at 8-22 s per frame: over an hour of work before a 4-8 h final render, and the user only learned it by asking. The user wants 20-30 minutes in total from now on.
- **video skill**: "Time budget" section and hard rule: 30 min for the step, final render at most 10; Remotion (2D or three.js) is the renderer, Blender only for assets made once; the storyboard states the time; a heavier look needs the user's yes to the stated hours before building; the hand-over reports the actual minutes. make, revise, narrate and dynamic.md point to it
- **anim.py speed** (new): renders three one-second samples, estimates the full render, exit 4 when over the limit. **anim.py render** stops itself (and its child processes) at the limit. `--max-min N` changes it for one run

## 0.13.0 (script skill writes like a storyteller; first draft close to final)
Every Short needed 3-5 rounds of script corrections (fact lists, packed lines, present tense for the past, Hindi nouns, out-of-context names, filler, unset endings, beats cut to hit 60 s). A one-time study of storytelling craft (South Park's but/therefore rule and Olson's And-But-Therefore, Loewenstein's information-gap curiosity, Kenn Adams's Story Spine, NPR/broadcast writing for the ear, the Heaths' curse of knowledge, number-communication research, documentary narration) is now baked into the style guide, so script runs never research storytelling.
- **style.md**: "Storyteller craft" (11 checkable rules: spine before lines, isliye-or-lekin between every pair of lines, small curiosity gaps and self-asked questions, one idea per line with no skipped step, curse of knowledge, picturable numbers, every line drawable, every line needed, no surprises without setup, ending planned first, narrator voice); "Before → after" table from the user's real corrections (ThrustSSC wheels/1 degree/tense/aawaz/Bloodhound/cheering/ending, SR-71 hook) plus patterns to copy; tense rule and an English-noun list; length = story first, about 45-60 s, 60-75 s fine when the beats earn it, cuts only as an offered list. Also includes the uncommitted 0.12.1 edits: "One connected story" section, length counted from spoken words, never trim approved wording, 2-3 alternative endings
- **script SKILL.md** step 2: 2a spine (4-6 sentences + payoff and its setups) → 2b lines → 2c graded 12-point self-review, fix before showing → 2d fresh listener → 2e show the FULL script first (numbered plain lines + length), then the check table (listener asks / claim / needs from earlier / to draw), alternatives, and an "if you want it shorter" list. Hard rules: first output is the complete self-reviewed script; no storytelling web research per run
- **agents/listener.md** (new, Haiku, Read only): gets only the plain lines, reports per line what a first-time viewer now wants to know, could follow / could picture, and lists lines that lost it, felt random, or bored it, plus questions never answered
- **validate.py**: length from the spoken (tts) words; up to the story max (60) fine, up to 75 s a note, over 75 s a warning; new warnings for a line with two or more connectors (phir bhi / isliye / kyunki / balki / jabki), more than two numbers in a line, rare Hindi nouns (aawaz, registaan, bhukamp, surakshit, raftaar...), more than three lines starting with "Aur"; long-line warning moved from 22 to 30 words (approved lines run 23-32)
- README length line updated. Not changed: the Gemini-app route (gemini/*.md) still says 40-45 s / max 60 s

## 0.12.0 (whisper large-v3 is the default word timing; segalign is the fallback)
Second Short hit by segalign drift (paper-fold-103 on 2026-11-01, burj-sewage on 2026-11-12: 146 of 159 words off by > 0.15 s, worst 2.75 s, because the take's pauses sat inside lines and 14 s ran with no pause).
- **scripts/whisperalign.py** (new): cuts the take at its pauses (>= 0.25 s; chunks over 28 s cut again at shorter pauses), runs the cached faster-whisper large-v3 on each chunk (language en, the nearby tts text as prompt, `local_files_only`, never downloads), aligns the heard words to the caption words' spoken tokens with a fuzzy DP (numbers via the line's tts, spelling variants), spreads any word it did not hear over its neighbours' gap, snaps chunk-first words to the pause end and ends to the pause start. Writes `build/whisper_words.json` (raw) and `build/words_whisper.json` (same schema), sets narration.audio/words/lead like segalign, prints per-line word times and the drift vs an existing segalign file. Exit code 3 when no python with faster-whisper (`FACTS_WHISPER_PY`, `--python`, default `<root>/../shorts/.venv/bin/python`) or no cached model -> fall back to segalign.py
- **narrate**: step 5 runs whisperalign first, segalign only on exit 3 or failure; pace changes re-run whisperalign. **revise**: the timing rows use whisperalign (a sync complaint on an old segalign Short = whisperalign on the same take into `build/words_v<N+1>.json`, then re-check every scene anchor old -> new). **gemini/facts.sh narrate** tries whisperalign, then segalign
- template.md and timing.ts: whisper times make mid-phrase anchors reliable (about ±0.1 s); the first-word-after-a-pause advice now applies to the segalign fallback. README, validate/anim/tts messages updated
- **segalign.py --segments** reads back segments that run into the next line (`line_end` / `i1_end`, which segalign itself writes; a hand-fixed file with them used to crash) and stops with a clear message if `line_end` comes without `i1_end`
- Small fixes: the video hand-over gives the duration with the card or the 1 s tail; style.md no longer uses "Sannata." as the allowed one-word beat while calling it rare Hindi; `Cutout`'s contact shadow now slides in with the cut-out (`from="left"|"right"`)
- Not run on a Short yet (the user asked to skip testing); burj-sewage v2 used the same method by hand (build/sync/ there)

## 0.11.1 (like & subscribe card asked every time; default unchanged)
- **video skill** asks every time (AskUserQuestion, next to the captions question) whether the Short ends with the like & subscribe card; the answer goes in the story as `video.outro` and in the storyboard's ending row. Off = no card and a 1 s tail after the last word, so the last frame flows straight into frame 0 as a clean loop
- **anim.py sync** writes `outro` to `src/options.json` (default true); **kit/Outro.tsx** reads it: `OUTRO_ON`, `OUTRO_S` = 3.0 with the card or 1.0 without, `SubscribeBadge` draws nothing when off. Older anim projects (no `outro` key) keep the card
- make, revise, script style, template.md and README no longer say every video ends with the card; revise keeps the story's choice unless the user asks to flip it

## 0.11.0 (drawn worlds, not photo collages; additive, old scenes render as before)
Lesson from the channel report of 30 Oct 2026: the drawn-scene Shorts (Burj 2 with 31.7k views, Space climb, Palm, Burj 1) kept 58-72% of feed viewers ("stayed to watch"); the photo-and-emoji collages (Earbuds, Hello, Nimbu-mirchi, No Men Island) 41-44%. The user: a zoom on a still photo is not motion. Confounded by topic and hook; treated as a strong lead.
- **Rule change**: `skills/video/references/worlds.md` (new, read before the storyboard with dynamic.md): one drawn world per Short, the visual acts out every line, no empty frames. Pick the world first: A hero object, B a track the camera travels (timeline, map, axis), C a character (mascot not built yet; build only if a habit Short made with A/B stalls under 50% stayed, and ask), D a drawn set with cut-out real people. Photos only as 1-2.5 s proof shots or as cut-outs; emoji only as accents; no text-only frames. Fun patterns (guess-before-reveal, morphs, one visual joke, loop). Worked treatments for Hello and Nimbu-mirchi
- **video skill**: storyboard starts with a `World:` line and gains an **Acts out** column (an empty cell or "photo appears" is not approved); visual types reordered (drawn hero/set first, cut-out, proof photo); assets step covers cut-outs; scene step builds the set/hero first; step 6 adds a by-eye world check on the sheets every 3 s (a pan-and-zoom photo passes the static-span check); new hard rule. dynamic.md: the visual hook prefers the drawn hero with the claim on it; a filmed photo hands over to the drawn world by ~3 s. template.md: `Cutout` row, Card = proof shot. revise: visual overhauls read worlds.md too. ideas: the card's "Visuals" line is now "World". metadata: a cut-out carries its original's credit, credited once
- **scripts/cutout.py** (+ `cutout.swift`, copied from yt-insights): `cutout.py <story> <photo> [--as x.png] [--tint "dark,light"] [--rim]` → `src/<photo>-cut.png`, RGBA trimmed to the subject, optional duotone into the scene palette and a light rim; rembg if installed, else Apple Vision (compiled once into `~/.cache/facts-shorts/cutout`); logs the derived file in `src/sources.json` (dict or list form) with the original's licence; WARNs when under 8% or over 85% of the photo is kept, or the subject is under 700 px. Tested: the 1878 Edison portrait cuts cleanly (68% kept); the switchboard room photo loses the operators' dark hair (5% kept, WARN)
- **kit/cinema.tsx `Cutout`**: a cut-out standing in the drawn set: bottom-anchored on a drawn floor, rises in (or slides/fades), breathes and sways, contact shadow, `punch`, `face="left"`, `fadeBottom` for a bust's straight edge; no overshoot above the floor. Type-checked and rendered on the Palm Jumeirah project with the new kit

## 0.10.0 (title, description and thumbnail with every video; additive, narration and render code untouched)
- **Automatic**: the video skill's hand-over, the make skill's last step and the revise skill now run the metadata skill without being asked. Revisions write new files (`metadata.v<N>.md`, `thumbnail.v<N>.json`, `thumbnail-<slug>_v<N>.jpg`) and keep the old ones; `/facts-shorts:metadata` still works alone
- **metadata skill rewritten**: ONE title (Hinglish hook + one English keyword, under about 65 characters, at most one emoji), ONE short description (hook, 2-3 story lines, a comment prompt asking for a number or one word, subscribe line with @mindbogglingsach, "Narration voice is AI-generated.", exactly 3 hashtags ending in #Shorts). No "Sources:" lines. Credits only where a licence needs them (CC BY / BY-SA: author + licence + via Wikimedia Commons; the Noto animated emoji; public domain and CC0 need none), read from `src/sources.json`. Only VERIFIED claims, the rest softened and flagged. Also: 10-15 tags, a pinned comment that is a question, upload settings (not for kids, Hindi, category, altered/synthetic = yes), and a "Before you upload" checklist (unverified claims, unknown-licence or real-person photos, a photo that may not be the named person, health claims, jokes that may draw anger, promises the video does not keep)
- **scripts/thumbnail.py** (Pillow, Impact): `thumbnail.py <slug folder> [--version N]` builds the vertical 1080x1920 JPEG (under 2 MB) from `thumbnail.json` (`top`, `word`, `strip`, `strip_color`, `hero` = emoji | photo | pair with badge and labels | photo + photo2, `stamp`, `prohibit`, `bg`, colours): dark gradient, one big visual, white top line, yellow word with orange glow and black outline, strip, 70 px side margins, nothing in the bottom 150 px. Emoji from Apple Color Emoji at 160 px upscaled with LANCZOS. WARNs for small source images (will look soft), long or shrunk text, strip in the bottom 150 px. Re-execs itself into the venv
- **setup.sh** creates `~/.cache/facts-shorts/venv` with Pillow (`pip install --isolated --index-url https://pypi.org/simple pillow`, so a dead global registry config cannot break it) and checks Impact.ttf
- cost.py unchanged; steps "metadata" and "thumbnail" work as free-form step names
- hand-over format: one line naming the audience, Title / Description / Pinned comment in copy-ready code blocks, thumbnail path, before-you-upload flags, cost

## 0.9.0 (dynamic by default; additive, old scenes render as before)
Lessons from Burj Khalifa Reel 1 v1 -> v2 ("very static, plain, little sound effects" -> "much, much better").
- **Rule change**: animated explainers are dynamic by default. `skills/video/references/dynamic.md` (new, read before the storyboard): motion budget (every beat moves all the time; the storyboard gets "What moves" and "Sound (peak volume)" columns), a VISUAL hook in the first 3 s (filmed photo, hit word that lands, a counter that builds; frame 0 = last frame), one camera with parallax layers, ONE shared hero asset reused in every beat, split screens explained top to bottom, real motion for real phenomena, 3D only after a 2D-vs-3D test, sound design (beds 0.10-0.25, hits 0.20-0.35, voice about 8-12 LU above the sfx, hits never on a HOT word, beds follow the picture), process (one module per beat, stills montage, one full render) and pitfalls. Video skill (description, storyboard columns, effects wording, hard rules) and revise skill (visual feedback = storyboard table + step build) updated; the "effects rare / calm beats" wording now applies to punctuation only
- **kit/cinema.tsx**: `rigTransform` (one camera, layers by parallax factor), `CamPhoto` (a filmed photo: tilt/push/roll, foreground strip, wisps, dust, flares, light sweep, punches, loop `settle`), `SlotCounter` + `slotTicks`, `Cloud`, `Stars`, `Wisps`, `Dust`, `mix` (hex or `rgb()`), `rnd`, `lerp`. **kit/audio.tsx**: `Bed` (a sound bed whose volume is a per-frame function of time). Both exported from `kit/index.ts`
- **sfx.py**: `wind` (14 s, slow gusts, filtered noise), `air`, `hum`, `creak`, `rumble`; render re-runs sfx.py when any is missing
- **anim.py**: `check` prints the VOICE vs SFX balance (raw render minus narration; warns under 6 LU or over 18 LU) and the STATIC SPANS (>= 1 s where the picture above the caption band barely changes; on Burj v1 it finds 11 spans, on v2 three); `still --at ... --montage` tiles all stills into `build/check/still_montage.png`; **sfxprobe.mjs** now expands function components, so Scenes split into beat modules are hot-word-checked too (Burj v2: 64 cues found)
- `templates/remotion-2d/src/examples/burj-reel/` (Burj.tsx + the five beat modules, type-checked, not imported): the worked example of all of the above

## 0.8.0 (motion + sound kit; additive and opt-in, old scenes render exactly as before)
- **Hot-word captions**: `HotCaption` (kit/overlays.tsx). Words show as spoken, the current word is gold, HOT words are bigger, red and tilted and get a chunk of their own. HOT = the CAPS words of each line's `tts` (matched to the caption word, nth occurrence), or `video.hot` (`"galti"`, `"L3:dhakel"`, `"L5:nahi#2"`). Story `video.hotCaptions: true`; `captions: false` and the y 1330 band unchanged
- **Music bed**: `sfx.py <story> --music` writes a deterministic 108 BPM bed (pure stdlib port of talking-head synth.py music(); no numpy); with `video.music: true` (optional `musicGain`, default 0.45) `anim.py render` ducks it under narration.wav with a sidechain compressor, mixes it with the raw render's audio and loudnorms to -14 LUFS / TP -1.5. Off by default. **sfx-vs-key-word check**: with hotCaptions, render warns (never drops) when an `<Sfx>` peak lands on a HOT word (`scripts/sfxprobe.mjs` reads the scene's Sfx times with the Short's esbuild)
- **sfx.py**: boom, revwhoosh, glitch, scratch, sadbone, boing, notify, kaching, confetti, shutter, tick2 (lavfi, deterministic, no downloads); render re-runs sfx.py when any library sound is missing, so older Shorts pick them up
- **kit/fx.tsx**: `Glitch` (RGB-split slam + scan lines), `Title3D` (extruded one-line hook title + light sweep, static so the loop frame matches), `CalendarFlip` (rotateX page flip from -> to across a phrase), `Transition` (whip / slide / iris / flip / wipe at a time, no timing change), `Blur` (`@remotion/motion-blur` Trail or CameraMotionBlur, active only between a and b), `Meter` (danger gauge filling across a phrase)
- **kit/burst.tsx**: `Burst`, `Confetti`; `Stamp burst`
- **kit/phone.tsx**: `ChatBubbles`, `Notify`, `ShareSheet` (ending CTA), generic text props
- **Card `flip="y"|"x"`**: 3D flip-in instead of the slide
- **spring()**: `springPop`, `popClassic`, `enter`; `Emoji`/`Hero`/`LottieEmoji`/`CalendarFlip`/`Notify` take `springy`; a Scene can `export const SPRINGY = true` to switch `pop()` for the whole scene. Default stays the classic curve
- **kit/hero3d.tsx** (not in the barrel, import by path): `Hero3D` drops ONE transparent three.js canvas into the picture band (driven by `t`), `EarCanal3D` is the worked example (canal, eardrum, wax pushed by a swab). Skill rule: "2D, at most one opt-in 3D beat"
- **Film grain**: `video.grain: true` (0.06) or 0.02-0.08, capped at 0.08; OFF by default (noise doesn't compress and can double the file); `public/grain.png`
- **Fix `anim.py check`**: the loop sheet and the loop SSIM seek with `-sseof -0.05` instead of `-ss <last frame>`, which got no frame on some files (59.000 s file, seek 58.967) and crashed with ffmpeg exit 234
- template deps (all pinned to Remotion 4.0.534): `@remotion/motion-blur`, `@remotion/three`, `three ^0.186.1`, `@react-three/fiber ^9.8.1`, `@types/three`; lockfile regenerated through the local `.npmrc`. Old Shorts keep their pinned deps until `anim.py init` is re-run in them
- `src/examples/kit-0.8-demo.tsx` (every new component once, not imported); `template.md` and the video skill document each with when-to-use rules and limits
- not ported on purpose: matting, face tracking, speaker punch-ins, maps/traffic, finance/shopping widgets, news ticker, brand end cards, @remotion/noise
- animated emoji candidates (Noto Emoji Animation, CC BY 4.0) are listed in `src/lottie/CREDITS.md`; none downloaded without the user's yes

## 0.7.0 (myth-buster script mode; additive)
- script skill + style.md + gemini/script-skill.md: "Myth-buster mode" for habits viewers do wrong (earbuds after a bath): accusation hook, why-it-feels-right line, stakes beat, open loop, VERIFIED free fix, payoff that sends the hand back to the habit. Drama comes from structure only; still no unverified "doctors kehte hain", no invented danger, no fake-shock phrases
- the script skill picks the mode itself and announces it; Gemini skill prints "Mode: myth-buster|explainer" above the table
- first use: earbuds-cleaning
- Gemini users: re-paste the script skill (`facts copy script`) into the Gemini skill/Gem

## 0.6.0 (animated emoji + light-leak cuts; additive, old scenes render as before)
- kit/lottie.tsx: `LottieEmoji` (animated Noto emoji, same contract as `Emoji`), `LOTTIE` (sun, eye, nose, relieved, sneeze, zap in src/lottie/, CC BY 4.0, CREDITS.md), `LightLeakCut` (@remotion/effects light leak over a cut, no timing change); exported from kit/index.ts
- template: Remotion 4.0.530 -> 4.0.534, adds @remotion/lottie + @remotion/effects (lockfile regenerated), remotion.config.ts sets the "angle" WebGL renderer for the effects
- video skill + template.md document both; credit line for the description
- first use: sun-sneeze v5 (6 emoji animated, 5 light-leak cuts, same 43.17 s); the facts-shorts v5 test folder is facts-channel/sun-sneeze/remotion-skills-test/. Old Shorts keep their pinned 4.0.530 until `anim.py init` is re-run in them
- to test: next 3-4 Shorts with these vs 3-4 static, compare average % viewed and 3 s hold

## 0.5.1 (DepthWorld ruler + slam easing; additive, off by default)
- kit/world.tsx: `rulerSpan` prop - the ruler gets its own zoom, capped so the screen always spans at least that fraction of the camera value (0.4: ticks 150/160/170 km at 160 km, every 2,000 km at 35,040 km). Fixes ticks that were metres apart and rounded to the same label at true-size stops. 0 (default) keeps the old behaviour
- kit/world.tsx: `ease` ("in" | "out" | "lin") on a world key shapes the move that ends at it ("in" = accelerates into a slam); tick labels get thousands separators and more digits
- first use: space-climb v2 (ruler fix; cold-open dive that slams onto the runner on a word, running figure, lift-off, loop back to the far-out frame)

## 0.5.0 (scale-axis worlds; additive, 0.4.0 files untouched)
- kit/world.tsx: DepthWorld (camera follows a value along a height/depth axis, eased with ramp in log space by default, px per metre keyed per time; sky gradient blended by value; ruler ticks at 1/2/5 steps; ground; live metre + km counter; true-scale flat objects (emoji or custom art, drawn as a dot, never enlarged, when under 16 px); pinned labels with optional off-screen edge chips; dashed reference lines; Cam punches), plus worldAt, skyAt, fmtM helpers; exported from kit/index.ts
- first use: space-climb (how high is space?), a scale-axis Short in the style of the ocean-depth references

## 0.4.0 (motion kit; additive, old scenes render as before)
- kit/motion.tsx: Cam, Kinetic, Draw, Dots, Versus, Swipe, Flash, LiveBg; Card gains kb/drift/punch; Short.tsx draws LiveBg under every scene (opt out with LIVE_BG = false)
- prototype: sun-sneeze v2 (camera pushes, kinetic AANKH BAND / struck SNEEZE, 35/100 dot grid, swipes); v1 kept
- fix: cost.py (via common.content_dir) finds the real content root by walking up to channel.json and no longer creates a stray facts-channel/cost_log.jsonl in whatever folder it was run from (CLAUDE_PROJECT_DIR is unset in the Bash tool); it warns and skips logging if no root is found
- not yet: cutout/parallax layers (needs rembg model download), Lottie stickers

## 0.3.0 (Gemini-app route; additive, skills unchanged)
- gemini/: Gemini skill (or Gem) description + instructions for ideas, research and script (`*-skill.md`, `facts copy`), with the worked examples inside the instructions (Gemini skills can't attach files); GUIDE.md
- research-skill.md tightened after the red-light trial (Gemini invented quotes, 404 pages, homepage URLs, exam-prep sources, LaTeX book quotes when corrected): exact-page URLs only, banned source list, quote must state the claim, no MYTH without a source, self-check before answering, corrections never add unread sources
- facts save verify audits the file: opens every URL (404/410/DNS = invented), flags homepages, banned domains, LaTeX, 'Status:' layout, missing sections/Wording lines; exit 2 on problems
- quick-skill.md: optional Facts Quick Script skill (topic → beats → story JSON + an UNCHECKED facts file + visual ideas, no web research, lists the facts to check); `facts save quick <slug>` saves its facts file as verify.md without the source audit; `facts copy quick`
- gemini/facts.sh + facts_save.py: `taken` (ledger to clipboard), `pick` (ledger + folder), `save verify|story` (clipboard -> file, takes the right fenced block from a whole reply, fills fixed story fields, runs validate.py, refuses to overwrite a narrated story), `check`, `narrate` (validate, one free take, segalign, open audio)

## 0.2.2 (phase 2, text only; appended lines, nothing reworded)
- video: never run `npx remotion` directly; `<story>` is the full file path; text-prop, caption-band, edge and `until` rules in step 5; read the last frame sheet in step 6
- make: stop after the same error twice; fresh session also at narrate -> video; trim long tool output; `<story>` definition
- script: `needs from earlier` column and re-read verify.md notes per claim; `<story>` definition
- narrate: `<story>` definition

## 0.2.1 (phase 1, code only; additive)
- anim.py still: relative Remotion output path too (an absolute path was cut at the space and wrote a stray file next to "personal projects"; found in the 0.2.1 retest)
- anim.py render: relative Remotion output path, stops before ffmpeg if the raw file is missing; runs sfx.py when anim/public/sfx has no .wav
- anim.py check: robust loop-SSIM parse (WARN < 0.7), WARN when loudness is >2 LU from target (the pipeline's single-pass loudnorm normally lands near -15); the loop comparison sheet is retried slightly earlier when the exact last frame yields no image (it was listed but never written)
- kit: ramp()/pop() no longer throw when the range is not increasing; kit/index.ts barrel; optional `until` on Stamp and Badge
- common.py: a story folder resolves to its highest story.v*.json; a non-JSON file gets a clear usage message
- cost.py: "cost: n/a (no Claude session log)" and exit 0 when there is no session log
- validate.py: WARN for lines whose claim (line "claim" id) is weak in verify.md but carry no hedge word

## 0.2.0
- first version
