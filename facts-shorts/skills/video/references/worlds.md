# Drawn worlds, not photo collages (0.11.0)

Read this with `dynamic.md` BEFORE the storyboard. `dynamic.md` makes the picture move; this file decides WHAT the picture is.

## Why

Channel data, 30 Oct 2026 (11 Shorts, Studio "stayed to watch" = share who didn't swipe away in the feed):

| Style | Shorts | Stayed to watch |
|---|---|---|
| Drawn animated scenes, one subject, the drawing acts out the line | Burj 2 (31.7k views), Space climb, Palm Jumeirah, Burj 1 | 58-72% |
| Mixed (drawings + photo cards + text cards) | Sun sneeze | 55% |
| Photo cards with a slow zoom, emoji on an empty background, text-only frames | Earbuds, Hello, Nimbu-mirchi, No Men Island | 41-44% |

The user's verdict: a zoom or pan on a still photo is NOT motion. Burj 2 worked because every frame is one drawn world that changes
with the words. The two styles also differ in topic and hook, so this is a strong lead, not proof. A pan-and-zoom photo passes
`anim.py check`'s static spans, so the check below has to be read by eye.

## The three rules

1. **One world.** The viewer never lands on an unrelated new picture. The camera moves around, into or along one place.
2. **The visual acts out the line.** "Top 29% empty" = a ring on the spire; "240 m of steel" = a bracket measuring it; "10 m/s" = a lift
   with a meter climbing from 0. Watching with the sound off should still tell the story.
3. **No empty frames.** No text or emoji floating on a plain background; every frame is a full scene.

## Pick the world first (write it above the storyboard table)

| World | When | How (kit) | Example |
|---|---|---|---|
| **A. Hero object** | A physical thing is at the centre | Draw it once as a parametrised component (`dynamic.md` §3), reuse it in every beat; markers, brackets, meters and rings sit ON it | Burj 2 (`examples/burj-reel/Burj.tsx`), Palm, an ear + earbud |
| **B. A track the camera travels** | History, distance, "how it changed", a journey | One long drawn strip: a timeline, a map, a height/depth axis (`DepthWorld`), a route. `rigTransform` scrolls it; events are pinned along it | Space climb (altitude ruler); Hello on a 1877 → today timeline; chilli's route Portugal → Goa |
| **C. Mascot / character** | Habits, myths, superstitions, anything abstract | A recurring drawn character who acts the story out (not built yet: see "Mascot" below) | Someone sneezing in sunlight, a shopkeeper hanging the string |
| **D. Drawn set + cut-out real people** | A real person matters | `scripts/cutout.py` → `Cutout` standing inside a drawn room or street, tinted to the palette, the straight edge of a bust hidden behind a drawn table/counter/frame | Edison at a drawn desk next to a drawn phone saying "HELLO!" |

Combine when it helps (Hello = B + A + D: a timeline with the phone evolving along it, Edison cut out at the 1877 stop). If none
fits, say so at the storyboard and propose the closest one; a photo collage is never the fallback.

## Photos, emoji, text

- **A photo is a proof shot**: at most one or two per Short, 1-2.5 s each, ideally at the hook or the payoff ("this is the real one").
  A `CamPhoto` opening of a real place is fine if the world takes over by about 3 s. A photo card with a slow zoom is never a whole beat.
- **A real person goes in as a cut-out** (world D), never as a floating card. `cutout.py` works on one person or object against a
  plain-ish background; busy, low-contrast scenes (the switchboard photo) lose heads and hair. Then keep it as a proof shot or draw it.
- **Emoji are accents** on the drawing (a sweating face next to the hot base of the tower), never the subject of a beat.
- **Text sits on the scene** (a label pinned to the object, a stamp on the drawing). Text-only frames on an empty background are out.
- Paid image generation stays opt-in (one image per request, after asking). Drawn = code-drawn SVG/CSS in the scene, which is free.

## Make it more fun (pick 2-3 per Short)

- **Guess before the reveal**: "Pehle guess karo..." with a 2 s countdown on screen, then a buzz (wrong) or ding (right). Only if the script has the line.
- **Morph instead of cut**: one beat grows into the next (the lemon squeezes into an acid drop that flies at the evil eye; the old phone becomes a smartphone).
- **One visual joke per Short**, acted out (Alakshmi tastes the sour lemon, pulls a face and walks off). It must match a line or a beat already in the script.
- **Loop ending**: the last frame becomes the first (the phone rings again), as before.

## Worked treatments (for storyboards)

**Hello (B + A + D)**: one drawn timeline from 1877 to today; the camera rides it. The phone is the hero object and changes along the track.
Bell's phone rings, bubble "AHOY!"; Edison as a cut-out at a drawn desk, bubble swaps to "HELLO!" with a stamp; the camera rides the cord into
a drawn switchboard where operators plug wires; the phone becomes a smartphone; it rings again = loop.

**Nimbu-mirchi (A + B + C)**: the hero is a drawn shop door with the lemon-chilli string. "Buri nazar" = a drawn evil eye floats toward the shop
and bounces off the string. The "Alakshmi" story is acted out by a drawn figure (tastes the lemon, pulls a face, leaves). "Chilli came ~500 years ago" =
the camera pulls out to a drawn map, a ship carries a chilli from Portugal to Goa, then zooms back into the door. One real photo at the end as proof.

## Storyboard and checks

- Above the table: `World: A/B/C/D: <one sentence: the place, the hero, how the camera moves>`.
- Table column **Acts out**: what the drawing does on this line (e.g. "ring closes on the top 29% of the spire"). "Photo appears" or "emoji pops" is not an answer.
- After the render, read `build/check/` sheets every 3 s against the three rules: same world in every frame, nothing on an empty background,
  no photo on screen longer than 2.5 s, each line's visual matches its words. List every failure with its second and fix or explain it.

## Mascot (world C)

Not built yet. Until it is, a habit/myth topic uses B or A (a drawn object or track) and keeps any character small and simple. Build the mascot
only when a habit Short made with B/A still stalls below 50% stayed to watch, and ask the user first (it is a session of its own). The cartoon
puppet POC (`personal projects/cartoon-poc`) is the starting point.
