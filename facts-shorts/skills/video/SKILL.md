---
name: video
description: Build the 1080x1920 video for a narrated facts-channel Short with Remotion (dynamic by default: a visual hook in the first seconds, every beat moving, layered low-volume sound; 2D, 3D only after a test; one drawn world per Short - a hero object, a track the camera travels, a character, or a drawn set with cut-out real people - where the drawing acts out each line, photos only as short proof shots) - a storyboard table with the world, what the visual acts out, what moves and what sound at what volume for the user's OK, public-domain Commons photos (download only after a yes, logged with licences, contact strip for rotation, cut-outs with cutout.py), a scene on the plugin's remotion-2d kit (drawn hero assets, Cutout, speech bubbles, stamps, badges, counters across a phrase, an opening hook and a loop back to frame 0), synthesized sound effects, render, loudness and frame checks, and a hand-over. Use when the user says "make the video", "build the short", "storyboard", "animate this", pastes a facts-shorts video handoff, or invokes /facts-shorts:video.
---

# Video

Narrated story → storyboard + key frames ✋ → whole scene in one go → one check → render → hand over.

## Paths

| What | Where |
|---|---|
| Story | `<root>/<slug>/story.v<N>.json` with `narration.audio` + `narration.words` (`<root>` = `${CLAUDE_PROJECT_DIR}/facts-channel`, `FACTS_DIR` overrides) |
| Scripts | `${CLAUDE_PLUGIN_ROOT}/scripts/{validate.py,commons.py,cutout.py,anim.py,sfx.py,cost.py}` (`python3`) |
| Template | `${CLAUDE_PLUGIN_ROOT}/templates/remotion-2d/` — read `references/template.md` before writing a scene |
| Dynamic by default | `references/dynamic.md`: READ IT BEFORE the storyboard (motion budget, visual hook, camera/parallax, shared hero asset, sound levels, process, pitfalls) |
| 3D world | `references/world3d.md`: globe, open sea, ships, beach, snow, and underground (village, borewell, pit, tunnel, child), ready to use. READ IT FIRST when the story happens in one of those places, and never rebuild those |
| Drawn worlds | `references/worlds.md`: READ IT BEFORE the storyboard (0.11.0: pick world A-D, the visual acts out each line, photos only as proof shots, cut-outs, fun patterns, worked Hello/Nimbu treatments) |
| Worked example | `templates/remotion-2d/src/examples/hello-phone.tsx` (Short #1's whole scene on the kit), `kit-0.8-demo.tsx` (every 0.8 component once) |
| Facts | `<slug>/verify.md` (Images section: Commons candidates) |
| Output | `storyboard.md`, `src/` (photos + `sources.json`), `anim/`, `build/check/`, `<slug>_v<N>.mp4`, `notes.md` |

`<story>` is the FULL path to `story.v<N>.json` (a file, never the folder). Pass that file to every script.

## Time budget: 30 minutes (0.14.0)

The whole video step takes **at most 30 minutes** of working time (waiting for the user not counted): about 15-18 min building, **the final render at most 10 min**, the rest checks and one fix pass. This beats picture detail: when a look does not fit, choose a lighter look, not a longer render.

- **Default renderer: Remotion** (2D, or three.js for 3D). A full-3D Short is fine in three.js.
- **Never render the video's frames in Blender/Cycles or any other path tracer.** teen-patthar-dam (Dec 2026) needed 8-22 s per frame, so 4-8 h for 1,884 frames. Blender is allowed only for assets made once and reused in three.js: a model, a baked texture, a still backdrop.
- **Say the estimate before building.** The storyboard's second line is `Time: build ~<n> min, render ~<n> min`.
- **Heavier than the budget?** If the user asks for photoreal 3D, or a reference that three.js can't match, stop BEFORE building: give the estimated hours, offer the closest version that fits 30 min, and wait for an answer. "Match the reference" or "use Blender if it looks better" is not a yes to a longer render.
- **Measure before the full render:** `python3 anim.py speed <story> --at <the 3 heaviest seconds>`. Over the limit → make it lighter (fewer particles and shadow lights, smaller textures, instancing, lower three.js pixel ratio, less blur), then measure again. `render` stops itself at 10 min; `--max-min` only when the user agreed to that number.
- **Running late:** if 20 min have passed and the scene is not ready to render, tell the user what is left and simplify the remaining beats.
- The hand-over reports the actual build and render minutes.

## Turn budget: about 20 turns (0.15.0)

Every turn re-reads the whole conversation, so many small steps are what makes a build slow and expensive (December 2026: 20 turns vs 60-68 turns for the same kind of 3D Short cost 45-70% more). A turn is one message from you, however many tool calls it holds.

| Turns | What |
|---|---|
| 1-3 | Read in ONE message: story, words, the references you need. Storyboard. `anim.py init` |
| 4-6 | Set / world + the 3 key frames → `still --montage` → show with the storyboard ✋ |
| 7-10 | The WHOLE scene in one or two large writes, `tsc` and one `still --montage` of 10-12 key times in the same command |
| 11-14 | All fixes together in one edit, one more montage |
| 15-17 | `speed` + `render` in one command, then the `frame-checker` agent |
| 18-20 | One fix pass if needed, cost, metadata, hand over |

- Put independent tool calls in one message. Chain edit → tsc → still in one command.
- Never fix one thing, look, fix the next. Collect every problem from the montage first.
- `still`, `speed` and `render` print `build so far: N turns, M min`. At "OVER": batch what is left, render, hand over, and list what you did not fix.
- Don't read library source (`src/world`, `src/kit`): the reference pages are enough.

## Look approval (0.15.0)

`anim.py render` refuses version 1 until the user has approved the look. Show 3 key frames (hook, the biggest moment, one ordinary beat) with the storyboard, in one message. If a person or an animal moves, also a 3 s motion test (`anim.py render <story> --frames 90-180`, then `open` it): the first wave-pool and snowball versions were rebuilt because the look was only seen at the end. After the user's yes: `anim.py look <story> --ok "<their own words>"`. Never write that yourself without a yes. In a revision, do the same when the look itself changes.

## Procedure

1. **Check.** `python3 validate.py <story>` (script stage). Needs `narration.words`; if missing, run narrate first. If `<slug>_v<N>.mp4` exists, use `revise`.
2. **Storyboard → wait for OK.** Read the words file for each line's start time. Write `storyboard.md` and show it. First line: `World: A/B/C/D: <the place, the hero, how the camera moves>` (`references/worlds.md`), then:
   `| # | Line (caption) | s | Visual | **Acts out** | **What moves** | Prop / overlay | **Sound (peak volume)** | Lands on (word) |`
   **One drawn world** (`references/worlds.md`): every beat happens in the same drawn place, and "Acts out" says what the drawing does on that line (a ring on the spire, a bracket that measures, a meter that climbs). "Photo appears" or "emoji pops" is not an answer; an empty "Acts out" cell is not approved.
   **Dynamic by default** (`references/dynamic.md`): the first 3 s are a VISUAL hook (a filmed photo, a hit word that lands, a counter that builds), every beat has continuous motion (camera / parallax layers / particles) and the picture never sits still; an empty "What moves" cell is not approved. Sound: whoosh on every move, a riser into every reveal, ticks on counters, an ambience bed under each setting, all at low volume (beds 0.10-0.25, hits 0.20-0.35) so the voice stays on top. If the topic has a hero object, plan ONE shared illustration reused in every beat.
   - The picture changes every 1.5–2.5 s, keeps moving in between, and shows the claim (who, what, when, how many), not decoration.
   - Visual types: **drawn hero / set** (code-drawn SVG/CSS, built once and reused: the default); **cut-out** of a real person or object placed in the drawn set (`cutout.py` + `Cutout`); **proof photo** (one or two per Short, 1-2.5 s, a Card or `CamPhoto`, never a whole beat with a slow zoom); **emoji** only as an accent on the drawing; **bubble** for a word someone said; **stamp**/**badge**/label pinned to the drawing for a name or a year; **CountUp**/meter/bracket for a spoken number, run across the whole phrase. No text-only frames on an empty background.
   - Fun (pick 2-3 that the script supports, `references/worlds.md`): guess-before-reveal countdown, a morph from one beat into the next, one visual joke acted out, the loop ending.
   - Opening: hook prop + title in the first frame (the frame viewers see in the feed), an opening sound (ring/whoosh) during `narration.lead`. Ending: the payoff, then the hook prop returns (under the like & subscribe card if the user wants it) so the last frame matches the first.
   - No generated images of real people. Paid image generation only if the user asks, one image per request, after asking.
   0.8.0 kit (all optional, name them in the storyboard's "Prop / overlay" column when they fit): `Glitch` (myth reveal), `Title3D` (hook title), `CalendarFlip` (a year), `Meter` (a danger/level), `ChatBubbles`/`Notify`/`ShareSheet` (phone screens; ShareSheet as the closing "share with the friend who does this"), `Card flip`, `Stamp burst`/`Confetti`, `Transition` (2-3 per Short, at the story's turns only), `Blur` (motion blur on a fast move only), `Hero3D` (at most ONE 3D beat per Short, and only after a quick 2D-vs-3D test frame). 0.9.0 (dynamic): `CamPhoto` (a filmed photo), `SlotCounter` + `slotTicks`, `rigTransform` (one camera, layers with parallax), `Bed` (a sound bed whose volume follows the visual), `Cloud`/`Stars`/`Wisps`/`Dust`, worked example `src/examples/burj-reel/`. Also ask the user: **hot-word captions** (`video.hotCaptions`, CAPS words from the script), **music bed** (`video.music`, off unless yes), spring() motion (`SPRINGY`). Grain stays off. See `references/template.md`.
   **Ask the user whether this Short needs captions** (AskUserQuestion: captions on / off; don't assume). Off → set the story's `"video": {"captions": false}` (on → `true`); `anim.py sync` passes it to the kit (`src/options.json`) and the Short draws no caption band, so give the picture the freed space (y up to ~1700) and keep key words on screen as badges/stamps.
   **Ask the user whether this Short ends with the like & subscribe card** (AskUserQuestion, every time, even if the last Short had one; don't assume): card on (3 s card after the last word, the hook prop returns under it) / card off (no card, a 1 s tail after the last word, so the end flows straight back into frame 0 as a clean loop). Set the story's `"video": {"outro": true | false}`; `anim.py sync` passes it to the kit and `OUTRO_S` becomes 3 s or the 1 s tail. Put the answer in the storyboard's ending row.
   Ask captions, end card, hot words and music in ONE AskUserQuestion. Then build the set and the 3 key frames ("Look approval" above; step 4 comes before this) and show them with the storyboard. Stop until the user approves or edits.
3. **Assets → ask before downloading.** Photos are proof shots and cut-out sources only (`references/worlds.md`). For each photo: pick from verify.md's Images or `python3 commons.py search "<query>"` (metadata only). Check the title/date mean what the story means ("Hello Girls" on Commons is the 1918 US Army unit, not the 1880s operators). Show the list (file · licence · what it shows) and ask for a yes. Then per file: `python3 commons.py get <story> "File:..." --as <name>.jpg --yes` (logs title/page/licence/author/attribution to `src/sources.json`). `python3 commons.py strip <story>` and Read the strip: a sideways photo → delete it and `get` again with `--rotate 1|2|3` under a new name. CC BY/BY-SA files need their attribution in the description (metadata step; public domain and CC0 need none). A person or object that goes INTO the drawn set: `python3 cutout.py <story> <photo> [--tint "<dark>,<light>"] [--rim]` → `src/<photo>-cut.png` (logged with the original's licence); Read it on the strip, and if it WARNs (too little or too much kept, soft) pick another photo or draw it.
4. **Scaffold.** `python3 anim.py init <story>` (3D map or sea: add `--world3d`) → `anim/` (template copy, fonts, the shared install cloned from `~/.cache/facts-shorts/runtime`, so no npm install and no browser download; never copy another Short's `node_modules` or `anim/`; narration, words, channel card and `src/` images synced into `anim/public`). Then `python3 sfx.py <story>` → `anim/public/sfx/*.wav` (ring click riser bass horn whoosh ding buzz stamp waves pop tick coin sparkle, since 0.8.0 boom revwhoosh glitch scratch sadbone boing notify kaching confetti shutter tick2, since 0.9.0 the beds wind air hum and textures creak rumble).
5. **Write the scene.** Replace `anim/src/Scene.tsx` (the starter) following the storyboard and `references/template.md`:
   - Beat times once at the top: `const T = { ahoy: at("L3", "ahoy"), l4: lineStart("L4"), ... }`. Words are matched by caption text without punctuation (`"hellogirls"`, `"1877"`). No hard-coded seconds except the lead (`pick: <narration.lead>`).
   - Use the kit: `Card`+`NameTag`, `Bubble`, `Stamp`, `Badge`, `Emoji` (`wobble`, `crossAt`), `CountUp`, `Avatar`, `Rings`, `HookProp`, `Title`, `Question`, `Shake`/`Sway`/`Layer`, `Sfx`. Any wrapper with a transform is a `Layer` (absolute, inset 0).
   - Layout (constants in the kit): `Title` one line at y 110 (it shrinks to fit, never wraps), the picture between `PIC_TOP` 320 and `picBottom()` (1290 with captions, 1700 without), captions at y 1330. Keep text off faces.
   - Photos: leave out `h` on a `Card` and it takes the photo's own shape and centres in the picture band, so nothing is cropped (vital when the photo has text on it: a cereal box, a poster, an ad). Pass `h` only to crop on purpose (a face), with `pos`. Two photos in one beat: `Pair` (stacked one above the other). Never place two cards side by side on the 9:16 frame.
   - A beat with no photo: its main object is a `Hero` (700 px emoji centred in the picture band; two objects: two Heroes at `x` 290/790, size ~460). A plain `Emoji` (290) is an accent next to a hero or card, never the whole beat.
   - `Title`, `Bubble`, `Stamp` and `Badge` shrink their text to fit and keep themselves 40 px inside the frame (a Bubble's x/y is its centre). If one looks smaller than you wanted, the text is too long: shorten it instead of raising `size`.
   - `cd anim && npx tsc --noEmit -p .` must pass. Look at tricky moments with `python3 anim.py still <story> --at 3.2 11.5` (Read the PNGs) or `anim.py render <story> --frames 0-120`.
   - Drawn world (0.11.0): build the set / hero asset first in its own file and check it on a stills montage before the beats; a cut-out is a `Cutout` inside that set (bottom on the drawn floor, a bust's straight edge behind a drawn table/counter drawn after it, or `fadeBottom`), never a floating card.
   - Motion kit (0.4.0, see `references/template.md`): a proof photo gets a slow zoom (`Card kb`, `punch` on the key word) for its 1-2.5 s; a myth line can use `Kinetic` type ON the scene (a struck-through word over the drawing), never on an empty background; `Dots` only for an "x out of 100" number; `Draw`/`Cam` for diagrams. Animated emoji (0.6.0): where a bundled emoji (sun, eye, nose, relieved, sneeze, zap) is wanted, use `LottieEmoji` with `LOTTIE.<name>` instead of the static `Emoji`, and the metadata step adds the credit "Noto Emoji Animation by Google, CC BY 4.0."; a new animated emoji needs the user's yes before downloading (log it). `LightLeakCut` (a colour wash over a cut) goes at the 3-5 story turns. Punctuating effects stay at the story's turns (0.8.0 limits in template.md: transitions at the turns, motion blur on fast moves only, one 3D beat; a swipe at the myth-to-truth cut, not at every line), but the motion UNDER them is continuous (camera, parallax, particles, glows: `references/dynamic.md`). A calm held second is allowed only right after a hit, on purpose.
   - Text props are plain strings: write real line breaks, never a literal `\n`. Keep every tag/badge/overlay out of the caption band (y > 1300) and at least 40 px inside the screen edges. Every Stamp/Badge gets an `until`.
6. **Render + check.** First `python3 anim.py speed <story>` (time budget above; exit 4 = too slow, make it lighter). Then `python3 anim.py render <story> [--at <times of key moments>]` → `anim/out/raw_v<N>.mp4` → loudnorm −14 LUFS → `<slug>_v<N>.mp4`, `build/scene_v<N>.tsx` snapshot, then the check: 1 fps sheets, `--at` frames, first vs last frame, loudness, loop SSIM. Read every sheet: nothing clipped at the edges, text never on a face, each change on its word, captions legible, the badge clean, loop close (SSIM ~0.88 is normal while the badge covers the end; without the card it should be higher). Fix and re-render before showing the user; the mp4 can't be overwritten, so for an internal re-render of the same version delete only the mp4 you just made (never an earlier version's). At most two internal passes; report what you couldn't fix.
   Dynamic checks (0.9.0): `check` prints the STATIC SPANS (seconds where the picture above the caption band does not move) and the VOICE vs SFX balance (gap 8-12 LU is right; under 6 = sfx too loud, over 18 = too timid); fix every static span and out-of-band gap, or say why. During the build, look at beats with `python3 anim.py still <story> --at <8-11 key times> --montage` and Read the one `still_montage.png`; render the full video once at the end.
   After the render, give the sheet paths and `storyboard.md` to the `facts-shorts:frame-checker` agent instead of reading every sheet yourself: it returns only the problems. Then look at the loop sheet and at the frames it marked "unsure".
   In step 6, read the LAST frame sheet specifically for leftover overlays, and flag any second where the picture band is mostly empty (a small emoji alone, a short card with a big gap under it).
   World check (0.11.0): read the 1 fps sheets every 3 s against `references/worlds.md`: same drawn world in every frame, nothing on an empty background, no photo on screen longer than 2.5 s, each line's visual acts out its words. A pan-and-zoom photo passes the static-span check, so this is read by eye. List every failure with its second; fix it or say why.
7. **Cost.** `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/cost.py --step "video v<N>" --slug <slug>`.
8. **Hand over.** `open <mp4>`. Path, duration (narration + the 3 s card, or + the 1 s tail when `video.outro` is false), a beat table `| s | Line | Visual |`, photo credits (from `src/sources.json`), known limits, cost lines. Write `notes.md` (storyboard, assets, voice, render log, cost). **Then, without being asked, run the `metadata` skill** (read `../metadata/SKILL.md`): it writes `metadata.md` and a vertical `thumbnail-<slug>.jpg` next to the mp4 and its hand-over (title, description, pinned comment, thumbnail path, before-you-upload flags) goes in the same message, after the video's own hand-over. Write `NEXT.md` with `/facts-shorts:revise` for numbered feedback (and `/facts-shorts:metadata <story>` to redo only the metadata); show it. Report the cost of the video step and of the metadata step separately.

## Hard rules

- **30 minutes for the whole video step, 10 of them for the final render** (section "Time budget"). A slower look needs the user's yes to a stated time, before building.
- **Dynamic by default**: a visual hook in the first 3 s, no beat that sits still (check the static spans), layered low-volume sound (beds 0.10-0.25, hits 0.20-0.35, voice about 8-12 LU above the sfx), short hits never on a HOT word, no music bed unless asked. Details: `references/dynamic.md`.
- **One drawn world** (0.11.0): pick world A-D before the storyboard; the drawing acts out every line; photos only as 1-2.5 s proof shots or as cut-outs inside the set; emoji only as accents; no text-only frames. Details: `references/worlds.md`.
- No download (images, models, videos) without the user's explicit yes for that list.
- Prefer code-drawn scenes, then public-domain photos (as proof shots or cut-outs), over generated people; paid generations only on request, one per request.
- Every claim on screen is in the narration and VERIFIED in verify.md; a paraphrase is never shown in quote marks.
- Versions only go up; never overwrite an earlier story file or mp4.
- Ask every time whether the video ends with the like & subscribe card (`video.outro`). With it: 3 s (`OUTRO_S` in `kit/Outro.tsx`; never below 2.5 s). Without it: a 1 s tail and a clean loop to frame 0. Never decide for the user, never carry the last Short's answer over silently.
- Never run `npx remotion` directly; render only with `anim.py render`.
