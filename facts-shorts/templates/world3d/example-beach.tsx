// Worked example of the beach (not imported). Copy into src/Scene.tsx and change the imports to "./kit" and "./world".
// 0-3 s calm sea goes out, fish stay | 3-6 s crowd runs up the hill | 6-10 s the flood takes the village, seen from the hilltop.
import { AbsoluteFill } from "remotion";
import { ramp } from "../kit";
import { BeachCam, BeachSea, BeachShot, crowdOnPath, hitTimes, onHilltop, useHumans, useWorld } from "./index";
export const BACKGROUND = "#0a0f16"; export const LIVE_BG = false;
const front = (t: number) => ramp(t, 6, 9, 60, -92, (u) => u), hit = hitTimes(front, 6, 9);
const mix = (a: BeachCam, b: BeachCam, u: number): BeachCam => ({ pos: a.pos.map((v, i) => v + (b.pos[i] - v) * u) as BeachCam["pos"], to: a.to.map((v, i) => v + (b.to[i] - v) * u) as BeachCam["to"], fov: a.fov + (b.fov - a.fov) * u });
const SEAWARD: BeachCam = { pos: [5, 4.4, -8], to: [-3, -0.6, 22], fov: 47 }, PATH: BeachCam = { pos: [-4, 12, -44], to: [6, 17, -100], fov: 42 }, PATH2: BeachCam = { pos: [1, 21, -64], to: [5, 27, -118], fov: 42 }, TOP: BeachCam = { pos: [4, 57, -167], to: [0, 1, -46], fov: 46 };
export const Overlays = ({ t }: { t: number }) => {
  const tex = useWorld({ earth: false, skies: ["kloppenheim_06"] }), men = useHumans(); if (!tex || !men) return null;
  const k = t < 3 ? 0 : t < 6 ? 1 : 2, sea: BeachSea = k === 2 ? { level: -4.7, amp: 0.5, fronts: [[front(t), 7.6]] } : { level: k ? -4.7 : ramp(t, 0.2, 2.6, 0, -4.7) };
  return <AbsoluteFill><BeachShot tex={tex} t={t} sea={sea} cam={k === 0 ? SEAWARD : k === 1 ? mix(PATH, PATH2, ramp(t, 3, 6)) : TOP} wide={k > 0} fish={k < 2}
    people={k === 1 ? crowdOnPath({ n: 78, run: t - 3 }) : k === 2 ? onHilltop() : []} hitAt={k === 2 ? hit : undefined} /></AbsoluteFill>;
};
