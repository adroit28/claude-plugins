// Worked example of the dip and the cut Earth (not imported). Copy into src/Scene.tsx and change the imports to "./kit" and "./world".
// 0-3 s the sea sinks south of India | 3-6 s sea shot with Qutub Minar, then the lens goes under | 6-9 s the Earth cut open, hot rock | 9-13 s ancient map, the old floor sinks, the rock rises | 13-15 s a dip somewhere else.
import { AbsoluteFill } from "remotion";
import { ramp } from "../kit";
import { Cargo, DEEP, DIP, Dive, LevelSheet, LOOKS, makeCamera, makeSea, planetPath, PlanetShot, project, Qutub, SeaShot, swell, useWorld } from "./index";
export const BACKGROUND = "radial-gradient(ellipse at 50% 35%, #0d1b33 0%, #050a14 60%, #02040a 100%)"; export const LIVE_BG = false;
const sm = (x: number) => x * x * (3 - 2 * x), U = 5.95;
const out = planetPath([[0, 9, 63, 3.3, 24, 0, 1], [2.3, 3, 78.8, 1.62, 60, 0, 1]]), inside = planetPath([[U, 4.7, 78.8, 0.9, 82, 0, 0.98], [8, 4.7, 78.8, 3.1, 76, 0, 0.8], [9, 4.7, 78.8, 3.1, 76, 0, 0.8], [10.2, 4.7, 78.8, 3.55, 60, -90, 0.93], [13, 4.7, 78.8, 3.4, 61, -90, 0.92]]);
const calm = makeSea({ a: 3, b: 6, look: LOOKS.cloudy, height: (x, z, t) => swell(x, z, t, 0.09), foam: () => 0.02, view: [{ az: 14, el: 4, d: 280, fov: 40, at: [0, 36, 0] }, { az: 10, el: 4, d: 270, fov: 40, at: [0, 36, 0] }] });
export const Overlays = ({ t }: { t: number }) => {
  const tex = useWorld({ earth: true, skies: ["kloppenheim_06"] }); if (!tex) return null;
  const cam = t < 3 ? out(t) : out(2.3), mc = makeCamera(cam), a = project(mc, DIP.lat, DIP.lon, 1), b = project(mc, DIP.lat, DIP.lon, 1 - DEEP);
  const shift = 45 * (1 - ramp(t, 10.3, 12, 0, 1, sm)), old = ramp(t, 9, 9.8);
  return <AbsoluteFill>
    {t < 3 && <PlanetShot tex={tex} cam={cam} t={t} p={{ dent: ramp(t, 0.4, 2.4), grid: 1, shell: 0.9, cloud: 0.25 }} />}
    {t < 3 && t > 2.3 && a && b && <svg width={1080} height={1920} style={{ position: "absolute" }}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#ffd23f" strokeWidth={8} /></svg>}
    {t >= 3 && t < U && <SeaShot id="calm" sea={calm} tex={tex} t={t}><directionalLight position={[90, 70, 160]} intensity={2.6} color="#ffeedd" /><group position={[14, 0.3, 0]} scale={1.35}><Cargo br={0} /></group><group position={[-24, 0, 0]}><Qutub /></group><LevelSheet y={106} a={1} t={t} /></SeaShot>}
    {t >= U && t < 13 && <PlanetShot tex={tex} cam={inside(t)} t={t} p={{ cut: 1, rock: 1, dent: 1 - old * (1 - ramp(t, 11.6, 12.8)), rise: 1 - old * (1 - ramp(t, 11.4, 12.7)), pal: old, shift, teth: { a: old * (1 - ramp(t, 11.6, 12)), lat: [Math.min(33.5 - shift, 29), 30] }, slab: ramp(t, 10.8, 12.8) }} />}
    {t >= 13 && <PlanetShot tex={tex} cam={{ lat: 5, lon: -28, dist: 1.8, tilt: 55, heading: 0 }} t={t} p={{ dent: 1, grid: 1, rim: 1, at: { lat: 10, lon: -30 }, cloud: 0.25 }} />}
    <Dive t={t} at={5} />
  </AbsoluteFill>;
};
