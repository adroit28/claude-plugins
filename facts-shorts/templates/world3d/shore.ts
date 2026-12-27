// The one beach: sea at +z, sand, village, hill at -z. ground() drives terrain, water depth, people, houses.
import { gauss, sst } from "./sea";
const S = Math.sin;
export const h2 = (x: number, z: number) => { const s = S(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const vn = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
export const coast = (x: number) => 3.5 * S(x * 0.021 + 0.4) + 1.6 * S(x * 0.057);
// footpath from the village (z = -56) to the hilltop (z = -158)
export const pathX = (z: number) => { const u = Math.max(0, Math.min(1, (-56 - z) / 102)); return 1 + 13 * S(u * 5.2) * (0.35 + 0.65 * u) * (1 - 0.55 * u); };
export const HILL = 40;
export const ground = (x: number, z: number) => {
  const zz = z - coast(x) * gauss(z, 90);
  if (zz > 0) return -0.052 * zz - 0.00025 * zz * zz + 0.10 * (vn(x * 0.09, z * 0.13) - 0.5) * sst(0, 12, zz);
  const near = gauss(x - 6, 62), side = 0.80 + 0.2 * S(x * 0.017 + 1.2) + 0.32 * vn(x * 0.012 + 7, z * 0.01);
  const k = near + (1 - near) * side, up = sst(-60, -158, zz);
  return 2.3 * sst(0, -17, zz) + 1.2 * sst(-17, -60, zz) + HILL * up * k + 34 * sst(-190, -420, zz) * (0.6 + 0.8 * vn(x * 0.008, z * 0.008))
    + (vn(x * 0.05, z * 0.05) - 0.5) * 5 * up * (1 - 0.8 * gauss(x - pathX(z), 16)) * (1 - 0.8 * sst(-140, -156, zz) * gauss(x, 30)) ;
};
export type H = { x: number; z: number; r: number; s: number; w: number };
// two rows and a loose edge, the middle lane kept free for the path
export const HOUSES: H[] = [[-17, -25], [-8.5, -34], [13, -27], [22, -37], [-24, -40], [-13, -50], [15, -47], [30, -26], [-34, -29], [27, -54], [-29, -55], [40, -42], [-44, -46], [50, -30], [-55, -34], [9, -60]].map(([x, z], i) => ({ x, z, r: 0.5 * (h2(i, 3) - 0.5) + (i % 5 === 2 ? 1.57 : 0), s: 0.92 + 0.25 * h2(i, 9), w: i }));
const clear = (x: number, z: number, m: number) => HOUSES.every((h) => Math.hypot(h.x - x, h.z - z) > m);
export type P = { x: number; z: number; s: number; r: number };
export const PALMS: P[] = (() => { const o: P[] = []; for (let i = 0; o.length < 78 && i < 900; i++) { const x = (h2(i, 1) - 0.5) * 190, z = -13 - 52 * Math.pow(h2(i, 2), 1.3) + coast(x) * 0.7; if (Math.abs(x - 1) < 5.5 || !clear(x, z, 6) || (x > -13 && x < 24 && z < -30) || (x > 1 && x < 24 && z < -24) || (Math.abs(x) < 9 && z > -16) || o.some((p) => Math.hypot(p.x - x, p.z - z) < 4)) continue; o.push({ x, z, s: 0.8 + 0.5 * h2(i, 4), r: h2(i, 5) * 6.28 }); } return o; })();
export const TREES: P[] = (() => { const o: P[] = []; for (let i = 0; o.length < 1150 && i < 9000; i++) { const u = h2(i, 11), z = -58 - 250 * Math.pow(u, 1.25), x = (h2(i, 12) - 0.5) * (170 + -z * 1.5);
  const lane = Math.abs(x - pathX(z)); if (lane < (z > -160 ? 8.5 + 4 * vn(z * 0.1, 3) : 0) || (z > -92 && Math.abs(x) < 27) || (z > -128 && lane < 14) || (z < -140 && z > -200 && Math.abs(x) < 30) || !clear(x, z, 8)) continue; o.push({ x, z, s: 0.75 + 0.7 * h2(i, 14), r: h2(i, 15) * 6.28 }); } return o; })();
export const BUSHES: P[] = (() => { const o: P[] = []; for (let i = 0; o.length < 420 && i < 4000; i++) { const z = -16 - 145 * h2(i, 21), x = (h2(i, 22) - 0.5) * 130; if (Math.abs(x - (z > -56 ? 1 : pathX(z))) < 3.2 || !clear(x, z, 4.6)) continue; o.push({ x, z, s: 0.16 + 0.2 * h2(i, 24), r: h2(i, 25) * 6.28 }); } return o; })();
export const TUFTS: P[] = (() => { const o: P[] = []; for (let i = 0; o.length < 9500 && i < 30000; i++) { const z = -17 - 145 * h2(i, 121), x = (h2(i, 122) - 0.5) * 74; if (Math.abs(x - (z > -56 ? 1 : pathX(z))) < 2.3 || !clear(x, z, 4.2) || vn(x * 0.16, z * 0.16) < 0.36) continue; o.push({ x, z, s: 0.32 + 0.42 * h2(i, 124), r: h2(i, 125) * 6.28 }); } return o; })();
export const FISH: P[] = Array.from({ length: 130 }, (_, i) => ({ x: (h2(i, 31) - 0.5) * 60, z: 3 + 42 * Math.pow(h2(i, 32), 1.15), s: 0.6 + 0.45 * h2(i, 34), r: h2(i, 35) * 6.28 }));
