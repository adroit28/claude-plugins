# The shared 3D world (0.15.0)

Real-map globe, open sea, ships, realistic men. The look the user approved in dangerous-seas v2 and chaar-din-samundar v2. **Use it before writing any globe or water code.** Do not read its source: this page is enough, and `src/world/example.tsx` is a full working scene (60 lines).

Add it: `anim.py init <story> --world3d` (or `anim.py world <story>` later). It copies the code to `anim/src/world/` and textures + sea sounds to `anim/public/`. Edit the copy freely; the library stays as it is.

## Pieces (`import { ... } from "./world"`)

| Piece | What it does |
|---|---|
| `useWorld({ earth, skies })` | loads only the textures you name; returns null until ready (the render waits) |
| `<GlobeShot tex cam t opacity spots storms look>` | the Earth. `spots` (max 5): glowing rings `{lat, lon, amt, r, arc, heat}`. `storms`: spiral cyclones `{lat, lon, a, r}`. `look`: `cl` clouds, `band` waves round Antarctica, `dim`, `hi` tinted countries |
| `globePath([[t, lat, lon, dist, tilt, heading], ...])` | smooth camera. dist 7 = whole Earth, 4 = continent, 0.6 = one sea. lon keeps counting past 360 |
| `project(makeCamera(cam), lat, lon)` | screen x/y of a place, for HTML labels |
| `makeSea({ a, b, look, height, foam, view })` | one sea shot, seconds a-b. `view` = [start, end] framing: one slow push, no shakes |
| `makeSea({ ..., cam: camPath([[t, az, el, d, fov, [x,y,z]], ...]) })` | instead of a moving `view`: eased camera keys; the camera rides the swell and never dips under. `still`: a calmer height for the camera when a passing swell must not move it. `drop`: how far above centre the subject sits (0.07) |
| `ridge(zAt, h, amt, w)`, `veil({ az, sAt, h, amt, front, wc, ws })` | a swell rolling along z; a swell that passes between camera and subject (hides a cut or a disappearance). Add to `height` |
| `swell(x, z, t, amp)` | normal waves: 0.4 calm, 1 rough, 1.3 storm |
| `giant(xAt, height, amt)`, `hills(height, length, speed, t0)` | one giant wave; long rolling hills. Add heights together |
| `LOOKS.storm / sunset / cold / cloudy` | sky + colours. Load the matching sky: overcast_soil, belfast_sunset, overcast_soil, kloppenheim_06 |
| `<SeaShot id sea tex t opacity>children</SeaShot>` | draws sea, sky and light; children are boats, people, `<Spray>` |
| `ride(sea, x, z, L, B, t)` | height, pitch, roll of a floating thing `L` long, `B` wide |
| `toScreen(seaCamera(sea, t), [x, y, z])` | screen x/y in a sea shot, for labels |
| `Cargo {br}`, `Crab {ice, frost, pots}`, `Platform` | cargo ship 34 m (`br` 0-1 breaks it), fishing boat 32 m, gas platform. Bow at +x |
| `useHumans()` | loads the men. REQUIRED before any `<Human>`, in the scene component and not inside `SeaShot`: `const men = useHumans(); if (!men) return null;` |
| `<Human kind t ph arms pitch yaw tilt lean tint skin sink feet />` | realistic man, 1 unit = 1 m, facing +z. `kind`: man (bare chest, NO trousers: only waist-deep or lower in water), young, elder, fisher (dressed). Default origin = shoulders (for a man in water); `feet` = origin at the feet, standing. `arms={{ L: [elbowHint, wrist], R: [...], curl, bend }}` in that same frame; note L is the arm at x < 0. `tint` shirt, `skin` colour |
| `Hull`, `Box`, `Tube`, `std`, `rng` | parts for a new model |
| `<Spray e={emit} t>` | foam and spray; `emit.at(t0, r)` gives a start point and speed |

Sea sounds in `public/sfx`: ocean, lap, rain, underwater (beds); wavecrash, splash, slam, gust, thunder, creak, shiphorn, icecrack, flap, swoosh, tint.

## The beach (0.16.0, from simeulue-smong v2, approved)
One open place: sea at +z, sand, village z -25 to -60, hill with a footpath at -z (top z about -150, 40 m high). Worked example: `src/world/example-beach.tsx`. Needs sky `kloppenheim_06` and `useHumans()`.

| Piece | What it does |
|---|---|
| `<BeachShot tex t cam={{pos,to,fov}} sea people old houses hitAt bentTo fish glow wide far>` | the whole place in one canvas, with shadows. `old`: 1907 look (thatched stilt houses, faded). `glow` lights the path. `wide` false = close shot on the sand (sharper shadows). `far`: finer water when a wave starts more than 60 m out |
| `sea={{ level, amp, fronts, flooded }}` | `level` 0 normal, -4.7 far out (fish appear on the wet sand by themselves). `fronts: [[z, height]]`: a tsunami front, z falls with time (60 -> -92 in 3 s covers the village), height 5-8. `flooded`: brown water already on land |
| `hitTimes(front, a, b)` -> `hitAt` | houses lift, turn and float off when the front reaches them |
| `crowdOnPath({ n, run, start, gap })`, `onHilltop(n)` | ready people: running up the path; standing on the hill, backs to the camera |
| `<Folk people>` / `Person { m, pose, ph, x, y, z, yaw, c }` | the light crowd (about 90 at once is cheap). `m`: man, woman, boy, girl, elder. `pose`: run, walk, stand, crouch, sit, tell (sits, raises an arm as `ph` goes 0-1). `ph` = distance / stride (run 2.9, walk 1.45, times `SIZE[m]`), so the feet don't slide |
| `ground(x, z)`, `pathX(z)`, `beachScreen(cam, p)` | height for placing things; the path; screen x/y for labels |

- Good cameras: seaward `[5,4.4,-8] -> [-3,-0.6,22]` fov 47; path `[-4,12,-44] -> [6,17,-100]` fov 42; hilltop `[4,57,-167] -> [0,1,-46]` fov 46; behind the wave `[-9,20,92] -> [2,11,-70]` fov 46.
- Folk have NO faces: small or from behind only, never running towards the camera.
- Foam must travel with the wave (BeachShot does it). Foam fixed in the world while a wave passes through it shimmers: the user noticed at once.
- Only one front per shot keeps its foam locked; a second one is fine far away.
- Night by a lamp, floating planks, spray on the front: still only in `simeulue-smong/anim/src/Stage.tsx`.
- On macOS never name two files the same apart from upper / lower case (`land.ts` and `Land.tsx` clashed).

## Dip in the sea and the Earth cut open (0.17.0, from gravity-hole v1)
One component draws the globe with a dip or bulge, and the Earth cut open. Worked example: `src/world/example-planet.tsx`. Needs `useWorld({ earth: true })`.

| Piece | What it does |
|---|---|
| `<PlanetShot tex cam t p opacity>` | the globe; everything below goes into `p`. Put `Stars` behind it |
| `p.dent` 0-1, `at {lat, lon}`, `depth` (0.13), `grid`, `shell`, `rim`, `cloud` | the dip: wide and gentle, 2,000 km across. Default place is south of India. `grid` = sagging lines (they make it readable), `shell` = a faint sheet where the level used to be, `rim` = glowing edge |
| `p.bump` 0-1, `high {lat, lon}` | a bulge where the sea stands higher (default New Guinea) |
| `p.flow { a, c: "dip" / "bump", r }` | streaks of water running in; they stop at `r` (default: the rim) |
| `p.ind { a, k }` | India's outline in gold; `k` 0 = at home, 1 = laid over the default dip, for "India jitna bada" |
| `p.cut` 0-1, `rock`, `rise` | the Earth cut open through `at`: mantle, core, sea and crust. `rock` = opacity of the light hot rock, `rise` 0 = at the core, 1 = under the surface. `cut` 1 -> 0 closes it |
| `p.pal`, `shift`, `teth { a, lat }`, `slab`, `slabOff` | ancient map, only with the default place and heading -90: India `shift` degrees further south, the old sea, its floor sinking (`slab` 0-1) |
| `planetPath([[t, lat, lon, dist, tilt, heading, target], ...])` | camera. `target` 1 = looks at the surface, 0.8 = inside the Earth. The cut face turns with `heading` |
| `DIP`, `DEEP`, `dipAt(place)` | for labels: `project(makeCamera(cam), lat, lon, 1 - DEEP * dent * dipAt(place))` |
| `<Qutub />`, `QUTUB_H` | Qutub Minar at real size (72.5 m), for height comparisons in a sea shot |
| `<LevelSheet y a t />` | a glowing grid at `y` metres in a sea shot |
| `<Dive t at clear />` | the sea closes over the lens: fully under 0.95 s after `at` (swap the shot there), gone `clear` s later |

- Good cameras: dip `3, 78.8, 1.62, 60, 0, 1`; from above `7, 78.8, 2.15, 30, 4, 1`; cut from the south `4.7, 78.8, 3.1, 76, 0, 0.8`; ancient map `4.7, 78.8, 3.55, 60, -90, 0.93`.
- The dip is drawn far deeper than real, so always label it. 0.13 = about 8,000 times for a 106 m dip.
- Rock, never lava. A cause that is only a theory gets a "THEORY" label.
- `Qutub` and `Cargo` are dark in a backlit sea shot: add `<directionalLight position={[90, 70, 160]} intensity={2.6} />` inside `SeaShot`.
- The rest of the gravity-hole scene (spirit level, brackets, arrows, rock memorial off Kanyakumari) is only in `gravity-hole/anim/src/`.

## The snow world (0.18.0, from siachen-six-days v2)
High glacier: camp, ice wall with avalanche, deep stepped pit, men in winter suits, helicopter. Import from `"./world/snow"` (not `"./world"`: some names are the same). Whole worked Short: `src/world/snow/example-siachen.tsx`. Needs `useHumans()`; no textures or skies. About 0.05 s per frame.

| Piece | What it does |
|---|---|
| `<SnowStage t cam={{pos,to,fov}} look foc ext lamps>` | the ONE canvas for the whole Short: sky, sun, shadows, fog. Swap its children per shot. `ext` = half size of the shadow box round `foc`; `lamps` = up to 3 warm lights `{p, i, d, c}` |
| `LOOKS.day / dusk / night / white / sunrise`, `mixLook(a, b, k)` | light and sky; mix for a slow change |
| `<Land hole />`, `snow(x, z)` | snowfield, mountains, ice wall at z = -56; `hole` opens it for the pit. `snow` = ground height for placing things |
| `<Tent p yaw k t glow wind />` | tunnel tent 5.2 m; `glow` = lamp inside, `wind` = flapping |
| `blocks(t, t0)` -> `<Rocks list>`, `surge(t, t0)` -> `<Cloud list>` | the wall breaks at `t0`; the cloud reaches the camp at `t0` + 1.8 s and hides it by + 3.2 s: swap the set at + 3.6 s |
| `<Pit />`, `<Plug />`, `onTier(k, angle)`, `<Ladder k a />` | 35 ft pit in three steps; `Plug` closes the hole in its floor; `onTier` = where men stand (0 rim, 3 floor `FLOOR`) |
| `<CrushedTent t stir />`, `<TentInside t lit />` | tent under the pit floor (`stir` moves the cloth from inside); inside the bent tent with a shaft of light |
| `<Soldiers men glow />`, `Man { a, ph, x, y, z, yaw, c, pack }` | covered men (hood, goggles, mask), any number about 40. `a`: stand walk dig pick drill saw lean carry haul radio salute reach (leans over an edge, one arm down). `ph` = cycle, 0-1 for `radio` (lifts it to the ear) |
| `<Snowfall t amount wind box size />`, `<Cloud list>` | snow round the camera (`box` 4-12 for close shots); soft puffs for breath, spindrift, downwash |
| `<Ridge />`, `crest(x)`, `<Lantern lit />` | knife-edge ridge for people walking against a sunrise (group about 1,560 m up); `lit` 1 to 0 puts the flame out |
| `<Heli t c />`, `<WorkLamp>`, `<Lantern>`, `<Halo>`, `<Corridor far near />`, `debris()`, `Rod` | plain 12 m helicopter (nose -z), work light, storm lantern, glow, empty hospital corridor, loose blocks, stick |

- Thumbnail example: `example-thumb.tsx`, the view from under the ice up at the rescuers (render with `npx remotion still src/Thumb.tsx B out.png` after copying it to `src/Thumb.tsx` and fixing the imports).
- Sounds (in `snow/sfx`, copied to `public/sfx`): radio, tools (muffled saws), rotor, scrape, plus icecrack and rumble. Rumble above 0.14 covers the voice.
- Good cameras: camp `[8.6,7.6,24] -> [-1.3,-0.2,-8]` fov 47; into the pit `[2.5,13,11.5] -> [0,-7.4,0.8]` fov 50; pit floor `[0.5,-5.7,2.55] -> [0,-12.1,0.8]` fov 66.
- Opening: one long pit shot for 10 s was called "same and not appealing". Give each phrase of the hook its own place, colour and angle (five shots in 10 s was approved).
- A new material made with `onBeforeCompile` needs its own `customProgramCacheKey`, or it borrows another one's shader in the full render although a single still looks right (the buried tent went white).
- Don't turn on `logarithmicDepthBuffer`: snowfall and clouds disappear.

## The underground world (0.19.0, from rahul-borewell v2)
Village yard, a borewell seen from inside, a wide pit beside it, a side tunnel, night work lights. Made for mine and tunnel stories too. Import from `"./world/underground"` (not `"./world"`: `Spot` exists in both). Needs `useHumans()` and `useWorld({ earth: false, skies: ["kloppenheim_06", "qwantani_dusk_2"] })`. Whole worked Short: `src/world/underground/example-borewell.tsx`, its opening in `example-opening.tsx` (eight pictures in 13 s; add `earth: true` for its map).

One set of coordinates: borewell mouth at the origin, shaft floor `FLOOR` = -18.3, pit centre `PIT` = x 11, tunnel along x at `TUN.y`, from the pit wall (x 6) towards the shaft. All colours and bumps come from the world position, so the parts match where they meet.

| Piece | What it does |
|---|---|
| `<Shot id cam={{pos,to,fov}} up bg fog filter opacity>` | the canvas; children = any parts below. `mix(camA, camB, u)` = one smooth move |
| `<Room t cam look water lamp hands>` | a child sitting at the bottom; children = things lowered to him: `AirPipe`, `Food y`, `Loop y t0` (rope with a grab bar), `Bucket`, `Hang`, `Drops` |
| `<BucketCam t t0 cam>` | rescue-camera view: he scoops water into a bucket, one scoop = 1.5 s |
| `<Hook t cam>` | from behind him, up the shaft to a tiny circle of light |
| `<DayYard t tex cam kid up k>` | the yard by day; the camera can go down the hole (`up={[0, 1, -1.2]}`, `k` dims the sun). `<Floors camY>` = numbers 1 to 6 on the shaft wall |
| `<Callers t cam>` | people leaning over the mouth, seen from below |
| `<NightPit t cam depth tex>` | pit, crowd, two diggers, lights. Animate `depth` 3 -> 18.6 and it is dug during the shot |
| `<TunnelShot t cam face op drill workers hits hitAt>` | inside the tunnel. `face` = x of the rock, `op` < 1 lets you see the child behind it, `workers` = `Rescuer`s, `Hammer` + `hits` = blows with stone chips |
| `<Out t t0 tz cam tex>` | four rescuers walk out with the child on a `Stretcher`; people raise their hands at `tz` |
| `<FillShot t t0 t1 cam tex>` | a man fills an open borewell |
| `<Runner t p yaw ph slip look>` | the child running, inside `DayYard`. `ph` = cycles (speed `RUN` 3.1 m/s / `STRIDE` 2 m), `slip` 0-1 = losing his footing. `{...toHole(t, ts)}` runs him to the hole and drops him in at `ts` |
| `<Crumbs t a>`, `<Dust t a p>` | soil breaking off the edge, dust at his feet |
| `<Down t tex a b y0 y1 floors>` | the camera goes down the shaft; `floors` = six lit storeys (`Windows` + `Floors`). `downY` gives its height, for sounds |
| `<Days t t0 t1 n len>` | from the bottom: the light turns day and night `n` times; `dayNo` for a counter |
| `useRock({ a, b, c, scale, bump, layers, wet, hole })`, `tubeGeo` | earth, rock or plaster in any colour; `hole` cuts openings. For a mine: darker colours, longer `<Tunnel x0 x1>` |
| `Yard`, `House`, `Tree`, `Cloth`, `Digger`, `LightMast`, `Glow`, `Spot`, `Heap`, `Motes`, `Pool` | single parts |

- `Human` now has `kind="boy"`, `legs={{ L: [hip, knee, splay], R }}` (sit `[2, 2.1]`, squat `[2.05, 2.45]`), `helmet="#f0b429"`, `lamp`, and `arms.palm` 1 = cupped hands. `Boy` wraps the poses, measured from the floor.
- Light numbers are multiplied by pi, because the canvas is physical.
- A child in danger: calm face, hands resting, nothing near the neck. A rope loop beside him looked like a noose; drops near his face looked like tears; fingers held in the air looked like claws.
- Hands on hammers and poles don't grip: keep them in wide shots or from behind.
- A camera wider than the shaft radius (`BORE` 0.42) can't see the mouth: stay within 0.3 of the centre.
- A fall: under half a second, until he is out of sight. Never a landing, a scream or a scared face.
- One long shot for the opening was rejected ("really still"): a new picture on every phrase.
- Sounds in `underground/sfx`: yard, shaft, digger, rockdrill, chisel1-3, drip1-2, trickle, pourwater, soil, soilslip, step1-3, callsfar, relief, airhiss.

## Rules
- The globe has no stars of its own: put `Stars` (kit) behind it.
- Open sea only. A flat cut-open side view of water looked like a cartoon to the user.
- People: men and one boy of about 11; they stand, sit, squat, walk (with `legs`) or hold things. For running, crowds, women and small children use `Folk` (above); the detailed `Human` has no ready walk cycle (`Out` shows one). A man in a wide shot reads well; show a 3 s motion test before the full build (a code-drawn person was rejected as cartoonish). Each `Human` is a full skinned model: about 15 at once was fine; use `Folk` for a crowd.
- Making new people: `_shared/world3d/people/make_men.py` (Blender headless + MPFB, CC0 assets).
- A ship coming closer: nearly bow-on, moving along its own heading, out of haze, with the camera direction fixed. A side-on fast slide looked wrong to the user.
- Small objects: a person is ~1 m of visible body, so use `d` 12-25 in `view` for a swimmer, 100-150 for ships.
- Everything is a pure function of `t`: no useFrame, no Math.random.
- The last frame must match frame 0: globe camera keys end where they start (lon minus 360 is fine).
- Not in the library (still only in their Shorts): spacecraft and stars (voyager-light-day), islands and plane (shortest-flight).
- Built something reusable? Say so in the hand-over; add it to `templates/world3d/` only when the user agrees.
