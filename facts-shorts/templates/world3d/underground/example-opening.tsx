// Worked example (not imported): the rahul-borewell v2 opening. It needs that Short's words.json. v2 opening, 0-13 s: a new picture on every phrase. The fall is shown until he is out of sight, never a landing.
import * as THREE from "three";
import { at, lineStart, ramp } from "../../kit";
import { globePath, GlobeShot, WorldTex } from "..";
import { Cam, Crumbs, Days, DayYard, Down, Dust, FLOOR, mix, Room, Runner, Shaft, Shot, toHole } from ".";
const S = Math.sin, C = Math.cos, smooth = (x: number) => x * x * (3 - 2 * x), lin = (x: number) => x;
export const O = (() => { const map = at("L1", "chhattisgarh") - 0.06, run = at("L1", "ek") + 0.02, dive = at("L1", "60") + 0.06, land = dive + 0.95, days = at("L1", "use") - 0.1, play = lineStart("L2") - 0.12, near = at("L2", "aur") - 0.02, under = at("L2", "mein") - 0.2, down = at("L2", "6") - 0.02, end = lineStart("L3") - 0.12;
  return { map, run, dive, land, days, play, near, under, down, end, slip1: run + 0.5, slip2: at("L2", "gir") - 0.02, four: at("L1", "se") - 0.1 }; })();
export const TOP: Cam = { pos: [0.1, 4.3, 2.0], to: [0, 0, -0.15], fov: 50 };
const gcam = globePath([[O.map - 0.02, 21.5, 80.5, 3.4, 0, 0], [O.run + 0.05, 21.9, 82.6, 0.62, 14, 0]]);
export const From0 = ({ t, tex }: { t: number; tex: WorldTex }) => <DayYard t={t} tex={tex} cam={mix(TOP, { pos: [0.05, 3.7, 1.7], to: [0, 0, -0.15], fov: 50 }, ramp(t, 0, O.map, 0, 1, smooth))}>{(() => { const a = 2.75 - 2.35 * t, r = 0.98; return <Runner t={t} p={[r * C(a), 0.02, -r * S(a)]} yaw={a} ph={t * 2.35 * r / 1.5} />; })()}</DayYard>;
export const Opening = ({ t, tex }: { t: number; tex: WorldTex }) => { const on = (a: number, b: number) => t >= a && t < b, h1 = toHole(t, O.slip1), h2 = toHole(t, O.slip2);
  const px = h2.p[0], gone = ramp(t, O.slip2 + 0.02, O.slip2 + 0.3);
  return <>
    {t < O.map && <From0 t={t} tex={tex} />}
    {on(O.map, O.run) && <GlobeShot tex={tex} cam={gcam(t)} t={t} spots={[{ lat: 21.9, lon: 82.6, amt: ramp(t, O.map + 0.1, O.map + 0.4), r: 0.035, heat: 0.6 }]} />}
    {on(O.run, O.dive) && <DayYard t={t} tex={tex} cam={mix({ pos: [1.35, 0.95, 2.35], to: [-0.45, 0.6, 0], fov: 50 }, { pos: [1.0, 1.15, 1.9], to: [-0.1, 0.15, 0], fov: 48 }, ramp(t, O.run, O.dive, 0, 1, smooth))}>{h1.p[1] > -1.9 && <Runner t={t} {...h1} yaw={Math.PI / 2} />}<Crumbs t={t} a={O.slip1 + 0.02} /><Dust t={t} a={O.slip1} p={[-0.5, 0, 0]} /></DayYard>}
    {on(O.dive, O.land) && <Down t={t} tex={tex} a={O.dive} b={O.land + 0.05} y0={1.3} y1={-15.4} />}
    {on(O.land, O.days) && <Room t={t} look={[-0.25, 0.08]} cam={mix({ pos: [0.12, FLOOR + 2.5, 1.0], to: [0, FLOOR + 0.6, -0.25], fov: 58 }, { pos: [0.2, FLOOR + 1.25, 1.12], to: [0, FLOOR + 0.66, -0.25], fov: 52 }, ramp(t, O.land, O.days, 0, 1, (u) => u * (2 - u)))} />}
    {on(O.days, O.play) && <Days t={t} t0={O.days} t1={O.play} />}
    {on(O.play, O.near) && <DayYard t={t} tex={tex} cam={{ pos: [px + 2.1, 1.05, 2.3 - 0.35 * ramp(t, O.play, O.near, 0, 1, lin)], to: [px + 0.12, 0.72, 0], fov: 44 }}><Runner t={t} {...h2} yaw={Math.PI / 2} look={0.35} /></DayYard>}
    {on(O.near, O.under) && <DayYard t={t} tex={tex} cam={mix({ pos: [1.75, 0.62, 0.55], to: [-1.2, 0.5, -0.05], fov: 50 }, { pos: [1.55, 0.85, 0.5], to: [-0.7, 0.32, 0], fov: 50 }, ramp(t, O.near, O.under, 0, 1, smooth))}><Runner t={t} {...h2} yaw={Math.PI / 2} /></DayYard>}
    {on(O.under, O.down) && <Shot id="under" cam={{ pos: [0.06, -2.6 - 0.25 * ramp(t, O.under, O.down, 0, 1, lin), 0.05], to: [0, 0.6, 0], fov: 52 }} up={[0, 0, -1]} bg="#060403"><hemisphereLight args={["#dceaf5", "#b98a62", 0.75 * (1 - 0.6 * gone) * Math.PI]} /><Shaft day={0.95 * (1 - 0.65 * gone)} dayK={2.6} wet={0} open={false} /><mesh position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[14, 40]} /><meshBasicMaterial color="#c4def0" side={THREE.DoubleSide} /></mesh><Runner t={t} {...h2} yaw={Math.PI / 2} /><Crumbs t={t} a={O.slip2 - 0.12} n={40} /></Shot>}
    {on(O.down, O.end) && <Down t={t} tex={tex} a={O.down} b={O.end + 0.1} y0={-0.4} y1={-16.2} floors />}
  </>; };
