// The open sea. A sea shot is one SeaDef: a height function (it drives the water, the boats and the labels), foam,
// a look (sky + colours) and one framing with one slow push. Everything is a pure function of t. Units are metres.
import * as THREE from "three";
import { W, H } from "./geo";

const S = Math.sin, C = Math.cos, D2R = Math.PI / 180;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const gauss = (x: number, w: number) => Math.exp(-(x * x) / (w * w));
export const sst = (a: number, b: number, x: number) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };

export type Height = (x: number, z: number, t: number) => number;
export type SkyName = "overcast_soil" | "belfast_sunset" | "kloppenheim_06" | "qwantani_dusk_2";
export type Look = { sky: SkyName; rot: number; tint: string; gain: number; deep: string; shallow: string; sun: [number, number, number]; key: string; keyI: number; amb: number; fog: number; flow?: 1 | -1; streak?: number };
// az/el/d = camera angle, height angle and distance around `at`
export type View = { az: number; el: number; d: number; fov: number; at: [number, number, number] };
export type SeaDef = { height: Height; foam: (x: number, z: number, t: number, h: number) => number; look: Look; view: [View, View]; a: number; b: number; cam?: (t: number) => View; drop?: number; still?: Height; depth?: (x: number, z: number, h: number) => number; mud?: (x: number, z: number, t: number) => number; grid?: { nx: number; nz: number; lx: number; lz: number; cz: number } };   // still = the water the camera rides on, when a passing swell must not move it

// Skies the user approved (dangerous-seas v2)
export const LOOKS = {
  storm: { sky: "overcast_soil", rot: 0.12, tint: "#b9c6d6", gain: 0.92, deep: "#0b2530", shallow: "#2f7f83", sun: [0.5, 0.55, -0.5], key: "#e9f1f7", keyI: 1.7, amb: 1.25, fog: 0.0016 },
  sunset: { sky: "belfast_sunset", rot: -0.30, tint: "#c2cde0", gain: 1.2, deep: "#0a3042", shallow: "#2f8f94", sun: [-0.62, 0.5, 0.35], key: "#ffe9d0", keyI: 1.9, amb: 1.2, fog: 0.0014, streak: 0.26 },
  cold: { sky: "overcast_soil", rot: 0.55, tint: "#b4cbe4", gain: 1.12, deep: "#0a2236", shallow: "#2b6f8a", sun: [-0.4, 0.7, 0.45], key: "#e4f0ff", keyI: 2.5, amb: 1.7, fog: 0.0028 },
  cloudy: { sky: "kloppenheim_06", rot: 0.18, tint: "#c9d6e6", gain: 0.95, deep: "#062a44", shallow: "#1f8fa8", sun: [0.5, 0.35, -0.6], key: "#fff0d8", keyI: 2.0, amb: 1.2, fog: 0.0012, streak: 0.2 },
} satisfies Record<string, Look>;

// ---- height functions: add them up
const SWELL: [number, number, number, number][] = [   // direction deg, wavelength, amplitude, phase
  [8, 46, 1.25, 0.4], [-28, 31, 0.8, 1.9], [47, 21, 0.5, 4.0], [-62, 14, 0.3, 2.2], [18, 9.5, 0.2, 5.1], [80, 6.3, 0.12, 0.7], [-15, 4.6, 0.08, 3.3],
];
const PRE = SWELL.map(([d, L, A, p]) => { const k = 2 * Math.PI / L; return [k * C(d * D2R), k * S(d * D2R), A, Math.sqrt(9.81 * k), p]; });
// ordinary wind sea; amp 0.4 calm, 1 rough, 1.3 storm. dir -1 = waves run towards -x
export const swell = (x: number, z: number, t: number, amp: number, dir = 1) => {
  let y = 0;
  for (const w of PRE) { const s = (S(w[0] * x * dir + w[1] * z - w[3] * t + w[4]) + 1) * 0.5; y += w[2] * (s * s * 2.3 - 0.95); }
  return y * amp;
};
// one sharp-crested giant wave moving +x: xAt(t) = where its crest is, h = height, amt(t) 0..1
export const giant = (xAt: (t: number) => number, h: number, amt: (t: number) => number): Height => (x, z, t) => {
  const a = amt(t); if (a <= 0) return 0;
  const u = x - xAt(t) - 0.06 * z, v = u > 0 ? u / 9 : -u / 13;
  return a * gauss(z - 4, 58) * h * (Math.exp(-Math.pow(v, 1.45)) - 0.43 * (gauss(u - 19, 11) + 0.6 * gauss(u + 25, 14)));
};
// long rolling hills of water, trough to crest = h, moving +x; phase puts a crest at x = 0 when t = t0
export const hills = (h: number, len = 64, speed = 1, t0 = 0): Height => (x, z, t) => {
  const s = (S(2 * Math.PI / len * (x + 0.12 * z) - (t - t0) * speed + Math.PI / 2) + 1) * 0.5;
  return -0.43 * h + h * Math.pow(s, 1.9) * (1 - 0.85 * sst(14, 70, z)) * (0.8 + 0.2 * S(z * 0.013 + 1.2));
};
export const ridge = (zAt: (t: number) => number, h: number, amt: (t: number) => number, w = 7): Height => (x, z, t) => { const a = amt(t); return a <= 0 ? 0 : a * h * gauss(z - zAt(t), w) * gauss(x, 45); };
// a swell that crosses the picture in front of the subject: az = camera angle, `front` metres towards the camera from (cx, cz)
export const veil = (o: { az: number; sAt: (t: number) => number; h: number; amt: (t: number) => number; front: number; wc: number; ws: number; cx?: number; cz?: number }): Height => { const a = o.az * D2R, sa = S(a), ca = C(a);
  return (x, z, t) => { const k = o.amt(t); if (k <= 0) return 0; const X = x - (o.cx ?? 0), Z = z - (o.cz ?? 0); return k * o.h * gauss(X * sa + Z * ca - o.front, o.wc) * gauss(X * ca - Z * sa - o.sAt(t), o.ws); }; };
export const makeSea = (o: Partial<SeaDef> & { a: number; b: number }): SeaDef => {
  const height = o.height ?? ((x, z, t) => swell(x, z, t, 1.1));
  return { height, look: LOOKS.storm, foam: (_x, _z, _t, h) => 0.5 * sst(1.4, 3.4, h) + 0.05,
    view: [{ az: 26, el: 6, d: 130, fov: 40, at: [0, 0, 0] }, { az: 21, el: 6, d: 116, fov: 40, at: [0, 0.5, 0] }], ...o };
};

// ---- camera, floating, labels
// cam keys [t, az, el, d, fov, at]: eased between keys, distance in log so a long pull-back feels even
export type CamKey = [number, number, number, number, number, [number, number, number]];
export const camPath = (K: CamKey[]) => (t: number): View => {
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const p = K[i], q = K[i + 1], e = sst(p[0], q[0], t), m = (a: number, b: number) => a + (b - a) * e;
  return { az: m(p[1], q[1]), el: m(p[2], q[2]), d: Math.exp(m(Math.log(p[3]), Math.log(q[3]))), fov: m(p[4], q[4]), at: p[5].map((v, k) => m(v, q[5][k])) as [number, number, number] };
};
const heave = (s: SeaDef, x: number, z: number, t: number) => { let y = 0; for (let k = -4; k <= 4; k++) y += (s.still ?? s.height)(x, z, t + k * 0.17); return y / 9; };
// a camera that rides the long swell, never dips under water, and keeps the subject above the caption band
const rideCamera = (s: SeaDef, t: number) => {
  const v = s.cam!(t), az = v.az * D2R, el = v.el * D2R, y0 = v.at[1] + heave(s, v.at[0], v.at[2], t);
  const cam = new THREE.PerspectiveCamera(v.fov, W / H, Math.min(0.6, v.d * 0.02), 6000);
  const x = v.at[0] + v.d * S(az) * C(el), z = v.at[2] + v.d * C(az) * C(el), want = y0 + v.d * S(el), low = heave(s, x, z, t) + 1.1, k = want - low;
  cam.position.set(x, low + (k + Math.sqrt(k * k + 0.5)) / 2, z);
  cam.lookAt(v.at[0], y0 - (s.drop ?? 0.07) * 2 * v.d * Math.tan(v.fov / 2 * D2R), v.at[2]); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); return cam;
};
export const seaCamera = (s: SeaDef, t: number) => {
  if (s.cam) return rideCamera(s, t);
  const [a, b] = s.view, u = clamp01((t - s.a + 0.42) / (s.b - s.a + 0.84)), e = u * u * (3 - 2 * u) * 0.5 + u * 0.5;
  const m = (p: number, q: number) => p + (q - p) * e;
  const az = m(a.az, b.az) * D2R, el = m(a.el, b.el) * D2R, d = m(a.d, b.d), g = a.at.map((v, i) => m(v, b.at[i]));
  const cam = new THREE.PerspectiveCamera(m(a.fov, b.fov), W / H, Math.min(1, d * 0.02), 6000);
  cam.position.set(g[0] + d * S(az) * C(el), g[1] + d * S(el), g[2] + d * C(az) * C(el));
  cam.lookAt(g[0], g[1], g[2]); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  return cam;
};
export const toScreen = (cam: THREE.PerspectiveCamera, p: [number, number, number]) => {
  const v = new THREE.Vector3(...p).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, ok: v.z < 1 };
};
// something floating, L long (along x) and B wide: its height and tilt on the water
export const ride = (s: SeaDef, x: number, z: number, L: number, B: number, t: number) => {
  const f = s.height, b = f(x + L / 2, z, t), q = f(x - L / 2, z, t), l = f(x, z + B / 2, t), r = f(x, z - B / 2, t);
  return { y: (b + q + 2 * f(x, z, t)) / 4, pitch: Math.atan2(b - q, L), roll: Math.atan2(r - l, B) };
};
