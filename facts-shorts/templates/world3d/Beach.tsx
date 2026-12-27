// One open beach: sea at +z, sand, a village, a hill with a footpath at -z. The sea can go out, flood in, or stay calm.
// From simeulue-smong v2 (approved 27 Dec 2026). Guide: references/world3d.md, example: example-beach.tsx.
import * as THREE from "three";
import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { H, W } from "./geo";
import { clamp01, gauss, Look, LOOKS, SeaDef, sst, swell } from "./sea";
import { SkyDome, Water } from "./Water";
import { WorldTex } from "./World";
import { ground, h2, pathX, vn } from "./shore";
import { Fish, Plants, Terrain, Village } from "./BeachParts";
import { Folk, Model, Person, SIZE } from "./Folk";
const S = Math.sin;
type V = [number, number, number];
export type BeachCam = { pos: V; to: V; fov: number };
// level: 0 = normal, -4.7 = far out (wet sand to about z = 65). fronts: [z of the wave front, height above 0]; let z fall with t. flooded: brown water already on land
export type BeachSea = { level: number; amp?: number; fronts?: [number, number][]; flooded?: boolean };
export const DAY: Look = { ...LOOKS.cloudy, sun: [-0.72, 0.62, 0.02], deep: "#0b4258", shallow: "#2f9fa8", gain: 1.12, tint: "#d6dfe8", keyI: 2.7, amb: 1.7, fog: 0.0011, streak: 0.1, flow: 1 };
const edge = (x: number, t: number) => 4 * S(x * 0.05 + 1) + 2.2 * S(x * 0.13 + t * 0.35) + 3 * (vn(x * 0.12, t * 0.3) - 0.5);
const bed = (x: number, z: number) => (z > 170 ? -15 : ground(x, z));
const surfOf = (s: BeachSea) => (x: number, z: number, t: number) => { const dp = clamp01((s.level - bed(x, z)) / 3.5); let y = s.level + swell(-z, x * 0.8, t, (s.amp ?? 0.3) * (0.12 + 0.88 * dp)) * (1 + 0.8 * sst(80, 300, z)) + 0.1 * S(z * 0.5 + t * 1.5 + 0.12 * x) * (1 - dp);
  for (const [zf, h] of s.fronts ?? []) { const d = z - zf - edge(x, t); if (d > 0) { const k = 1 - Math.exp(-d / (4.5 + 9 * sst(30, 110, zf))), tb = 1.5 * (vn(x * 0.16 + 3, d * 0.13 + t * 0.5) - 0.5) + 0.7 * (vn(x * 0.45, d * 0.4 + t * 0.8) - 0.5); y = Math.max(y, y + (h - s.level + tb * (0.5 + 0.7 * Math.exp(-d / 25)) + 0.9 * Math.exp(-Math.pow((d - 9) / 8, 2))) * k); } } return y; };
const seaOf = (cur: { s: BeachSea }, look: Look, far: boolean): SeaDef => { const v = { az: 0, el: 5, d: 50, fov: 45, at: [0, 0, 0] as V }; return { look, a: 0, b: 1, view: [v, v],
  height: (x, z, t) => surfOf(cur.s)(x, z, t), grid: far ? { nx: 300, nz: 520, lx: 120, lz: 125, cz: 108 } : { nx: 300, nz: 460, lx: 95, lz: 145, cz: 20 },
  depth: (x, z, h) => (z > 200 ? 30 : h - ground(x, z)),
  mud: (x, z, t) => { let m = cur.s.flooded ? 1 - sst(10, 120, z) : 0; for (const [zf] of cur.s.fronts ?? []) { const q = z - zf - edge(x, t); m = Math.max(m, (1 - sst(20, 130, z)) * sst(-2, 6, q), 0.5 * sst(0, 5, q) * Math.exp(-Math.max(0, z - zf) / 40)); } return 0.9 * m; },
  foam: (x, z, t, h) => { const d = h - bed(x, z); let f = 0.85 * gauss(d - 0.03, 0.12) + 0.42 * gauss(d - 0.75 - 0.35 * S(t * 0.9 + x * 0.05), 0.3) * (0.4 + vn(x * 0.08, z * 0.1 + t * 0.4)) + 0.1 * sst(0.8, 2, h);
    for (const [zf] of cur.s.fronts ?? []) { const q = z - zf - edge(x, t); if (far) { const w = 0.72 + 0.5 * vn(x * 0.07 + 4, 2 + t * 0.25); f = Math.max(f * (q > 0 ? 0.3 : 1), w * 1.05 * gauss(q - 1.5, 5), w * 0.98 * gauss(q - 19, 9), 0.42 * Math.exp(-Math.max(0, q) / 60) * sst(-1, 4, q)); } else if (q > -1) f = Math.max(f, 1.2 * Math.exp(-Math.max(0, q) / 12), 0.5 * Math.exp(-Math.max(0, q) / 60)); } return f; } }; };
const Rig = ({ c }: { c: BeachCam }) => { const { camera } = useThree(), p = camera as THREE.PerspectiveCamera; p.fov = c.fov; p.near = 0.3; p.far = 6000; p.aspect = W / H; p.position.set(...c.pos); p.lookAt(...c.to); p.updateProjectionMatrix(); p.updateMatrixWorld(); return null; };
// one shadow light that follows the camera; `wide` for shots over the whole village
const Sun = ({ c, look, wide }: { c: BeachCam; look: Look; wide: boolean }) => { const o = useMemo(() => { const l = new THREE.DirectionalLight(look.key, look.keyI); l.castShadow = true; l.shadow.mapSize.set(4096, 4096); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.05; l.shadow.camera.near = 10; l.shadow.camera.far = 420; return l; }, [look]);
  const d = new THREE.Vector3(c.to[0] - c.pos[0], 0, c.to[2] - c.pos[2]).normalize(), m = wide ? 75 : 30, r = wide ? 85 : 42, a = new THREE.Vector3(c.pos[0] + d.x * m, 0, c.pos[2] + d.z * m), q = o.shadow.camera; a.y = Math.max(0, ground(a.x, a.z)); q.left = q.bottom = -r; q.right = q.top = r; q.updateProjectionMatrix(); o.target.position.copy(a); o.position.set(...look.sun).normalize().multiplyScalar(200).add(a); o.target.updateMatrixWorld(); return <><primitive object={o} /><primitive object={o.target} /></>; };
export type BeachP = { tex: WorldTex | null; t: number; cam: BeachCam; sea: BeachSea; people?: Person[]; old?: boolean; houses?: boolean; hitAt?: (z: number) => number; bentTo?: number | null; fish?: boolean; glow?: number; wide?: boolean; far?: boolean; look?: Look; children?: React.ReactNode };
export const BeachShot = ({ tex, t, cam, sea, people = [], old = false, houses = true, hitAt, bentTo, fish, glow = 0, wide = true, far = false, look = DAY, children }: BeachP) => {
  const cur = useMemo(() => ({ s: sea }), []); cur.s = sea; const def = useMemo(() => seaOf(cur, look, far), [far, look]); const sky = tex?.sky[look.sky]; if (!tex) return null; if (!sky) throw new Error(`sky ${look.sky} not loaded: add it to useWorld({ skies: [...] })`);
  const zf = sea.fronts?.[0]?.[0], surf = (x: number, z: number) => surfOf(sea)(x, z, t), out = sea.level < -0.05;
  return <ThreeCanvas width={W} height={H} flat linear shadows gl={{ antialias: true }} style={{ position: "absolute", filter: old ? "sepia(0.42) saturate(0.82) contrast(1.05) brightness(0.96)" : "saturate(1.08) contrast(1.04)" }}>
    <Rig c={cam} /><SkyDome sea={def} sky={sky} /><hemisphereLight args={["#dfeaf6", "#5a5648", look.amb * 1.25]} /><Sun c={cam} look={look} wide={wide} />
    <directionalLight position={[cam.pos[0] - cam.to[0], 40, cam.pos[2] - cam.to[2]]} intensity={0.75} color="#e6edf5" />
    <Terrain wet={sea.flooded ? 7 : Math.max(0.25, sea.level + 0.3)} glow={glow} sky={sky} look={look} />
    <Plants t={t} front={bentTo !== undefined ? bentTo : zf !== undefined && zf < 20 ? zf : null} />
    {houses && <Village old={old} t={t} hitAt={hitAt ?? null} surf={surf} />}
    {(fish ?? out) && <Fish t={t} vis={(z) => sst(0.05, 0.5, ground(0, z) - sea.level + 0.1)} />}
    <Folk people={people} old={old} />
    <Water key={far ? "far" : "near"} sea={def} sky={sky} t={t} drift={zf ?? 0} />{children}
  </ThreeCanvas>; };
// when does a front that moves as z = front(t) reach a house at z? a, b = seconds to search in
export const hitTimes = (front: (t: number) => number, a: number, b: number) => (z: number) => { let p = a, q = b; for (let k = 0; k < 24; k++) { const m = (p + q) / 2; if (front(m) > z + 3) p = m; else q = m; } return p; };
export const beachScreen = (c: BeachCam, p: V) => { const k = new THREE.PerspectiveCamera(c.fov, W / H, 0.3, 6000); k.position.set(...c.pos); k.lookAt(...c.to); k.updateMatrixWorld(); const v = new THREE.Vector3(...p).project(k); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, ok: v.z < 1 }; };
const MODELS: Model[] = ["man", "woman", "boy", "woman", "man", "girl", "elder", "man", "woman", "boy"];
// n people running up the hill path; start / gap in metres along the path (0 = village edge, about 110 = top), run = seconds since the start
export const crowdOnPath = ({ n, run, start = 5, gap = 1.2, width = 6, speed = 4.6 }: { n: number; run: number; start?: number; gap?: number; width?: number; speed?: number }): Person[] => Array.from({ length: n }, (_, i) => { const m = MODELS[i % 10], d = start + i * gap + 2 * h2(i, 6) + (speed - 0.5 + h2(i, 1)) * run, off = (h2(i, 7) - 0.5) * width, at = (q: number) => { const z = -52 - q * 0.86; return [pathX(z) + off, z]; }, [x, z] = at(d), [x2, z2] = at(d + 0.8); return { m, pose: "run" as const, ph: d / (2.9 * SIZE[m]) + h2(i, 2), x, z, y: ground(x, z), yaw: Math.atan2(x2 - x, z2 - z), c: i }; }).filter((p) => p.z > -150);
// people standing on the hilltop, backs to a camera at z about -160
export const onHilltop = (n = 54): Person[] => Array.from({ length: n }, (_, i) => { const m = MODELS[(i * 7) % 10], x = -13 + 30 * h2(i, 51), z = -135 - 9 * h2(i, 52) - (SIZE[m] > 0.9 ? 1.5 : 0); return { m, pose: "stand" as const, ph: 0, x, z, y: ground(x, z), yaw: (h2(i, 53) - 0.5) * 0.9, c: i + 100 }; });
