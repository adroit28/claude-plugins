// Worked example of the 3D world (not imported): globe dive -> storm sea with a giant wave -> long hills with a ship.
// Copy the pattern into src/Scene.tsx (imports there: "./kit", "./world"). Real Shorts take every time from at("L3", "word").
import { ramp } from "../kit";
import { AbsoluteFill } from "remotion";
import { Cargo, Crab, Emit, GlobeShot, giant, globePath, hills, LOOKS, makeSea, ride, SeaShot, Spray, sst, swell, useWorld, gauss } from "./index";

export const BACKGROUND = "radial-gradient(ellipse at 50% 35%, #0d1b33 0%, #050a14 60%, #02040a 100%)";
export const LIVE_BG = false;

const cam = globePath([[0, 0, 60, 7.0, 0, 0], [3, 14, 86, 4.0, 0, 0], [5, 16, 88, 0.6, 12, 0]]);
// shot 1: 5-13 s. The crest reaches x = 0 at 9.4 s
const crestX = (t: number) => ramp(t, 6.2, 9.4, -34, 1, (u) => u * (2 - u)) + 1.2 * Math.max(0, t - 9.4), size = (t: number) => ramp(t, 6.4, 9.2);
const wave = giant(crestX, 18, size);
const storm = makeSea({ a: 5, b: 13, look: LOOKS.storm, height: (x, z, t) => swell(x, z, t, 1.25 - 0.45 * size(t)) + wave(x, z, t),
  foam: (x, z, t, h) => size(t) * (0.9 * sst(9, 15, h) + 0.35 * gauss(x - crestX(t) - 7, 7) * gauss(z, 60)) + 0.25 * sst(1.4, 3, h),
  view: [{ az: 26, el: 4.5, d: 150, fov: 40, at: [0, -1.5, 0] }, { az: 22, el: 4.5, d: 134, fov: 40, at: [0, -1, 0] }] });
const crest: Emit = { n: 900, seed: 3, a: 7, b: 13.4, life: 1.5, size: 1.5, op: 0.42, g: 5, at: (t0, r) => { if (size(t0) < 0.25) return null; const z = -60 + 110 * r(), x = crestX(t0) + 0.06 * z + (r() - 0.3) * 3; return { p: [x, storm.height(x, z, t0), z], v: [9 + 10 * r(), 2 + 6 * r(), (r() - 0.5) * 4] }; } };
// shot 2: 13.5-20 s
const roll = hills(12, 64, 1, 15), long = makeSea({ a: 13.5, b: 20, look: LOOKS.cloudy, height: (x, z, t) => roll(x, z, t) + swell(x, z, t, 0.4) });

export const Overlays = ({ t }: { t: number }) => {
  const tex = useWorld({ earth: true, skies: ["overcast_soil", "kloppenheim_06"] });
  const s1 = ramp(t, 4.6, 5) * (1 - ramp(t, 13, 13.4)), s2 = ramp(t, 13, 13.4);
  const b = ride(storm, 14, 6, 32, 9, t), c = ride(long, 0, 0, 34, 7, t);
  return <AbsoluteFill>
    <GlobeShot tex={tex} cam={cam(t)} t={t} opacity={1 - ramp(t, 4.9, 5.2)} spots={[{ lat: 15, lon: 88, amt: ramp(t, 1, 1.5), r: 0.125, heat: ramp(t, 2, 2.4) }]} storms={[{ lat: 15.5, lon: 88, a: ramp(t, 2.4, 3.2), r: 0.1 }]} />
    <SeaShot id="storm" sea={storm} tex={tex} t={t} opacity={s1}>
      <group position={[14, b.y + 0.3, 6]} rotation={[b.roll * 0.6, 0.3, b.pitch * 0.9, "YZX"]} scale={0.6}><Crab ice={0} frost={0} pots={false} /></group><Spray e={crest} t={t} />
    </SeaShot>
    <SeaShot id="long" sea={long} tex={tex} t={t} opacity={s2}>
      <group position={[0, c.y + 0.2, 0]} rotation={[0, 0.25, c.pitch * 0.9, "YZX"]}><Cargo br={0} /></group>
    </SeaShot>
  </AbsoluteFill>;
};
