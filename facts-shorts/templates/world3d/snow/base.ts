// Snow world basics: colours (linear), noise, the one glacier layout. +z = towards the camera, camp / pit at the origin, ice wall at z = -56.
import * as THREE from "three";
export type V = [number, number, number];
export const C = (h: string, k = 1) => { const n = parseInt(h.slice(1), 16), f = (v: number) => Math.pow(v / 255, 2.2) * k; return new THREE.Color().setRGB(f(n >> 16), f((n >> 8) & 255), f(n & 255)); };
export const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sst = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mix3 = (a: V, b: V, k: number): V => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const h2 = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const vn = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
export const fbm = (x: number, z: number, n = 5) => { let a = 0.5, s = 0; for (let i = 0; i < n; i++) { s += a * vn(x, z); const nx = x * 1.6 + z * 1.2; z = z * 1.6 - x * 1.2; x = nx + 7.3; a *= 0.5; } return s; };
export const ridged = (x: number, z: number, n = 7) => { let a = 0.5, s = 0, w = 1; for (let i = 0; i < n; i++) { let r = 1 - Math.abs(2 * vn(x, z) - 1); r *= r; s += a * r * w; w = cl(r * 1.6); const nx = x * 1.62 + z * 1.18; z = z * 1.62 - x * 1.18; x = nx + 3.7; a *= 0.5; } return s; };
// ---- the place
export const wallZ = (x: number) => -56 + 5 * Math.sin(x * 0.05) + 2.5 * Math.sin(x * 0.13 + 1);
export const wallH = (x: number) => (19 + 4 * Math.sin(x * 0.06 + 0.5) + 1.6 * Math.sin(x * 0.21)) * (0.22 + 0.78 * sst(-34, 12, x)) * sst(-75, -45, x);
export const snow = (x: number, z: number) => {
  const r = Math.hypot(x, z), away = sst(9, 40, r);
  let y = (vn(x * 0.045 + 3, z * 0.045) - 0.5) * 3.4 * away + (vn(x * 0.16, z * 0.22 + 9) - 0.5) * 0.7 * (0.35 + 0.65 * away) + (vn(x * 0.6, z * 0.9) - 0.5) * 0.12;
  y -= 0.012 * Math.pow(Math.max(0, -x - 24), 2) * (1 - 0.5 * sst(60, 200, -x)); // the ridge falls away on the left
  y -= 0.004 * Math.pow(Math.max(0, z - 45), 2);
  const wz = wallZ(x); if (z < wz - 1.5) y += wallH(x) + Math.min(120, (wz - z) * 0.32) + (fbm(x * 0.03, z * 0.03) - 0.5) * 14 * sst(4, 60, wz - z);
  return y;
};
export const PIT = 6.6; // radius of the pit at the surface
export const wob = (a: number) => 1 + 0.05 * Math.sin(3 * a + 1) + 0.03 * Math.sin(7 * a + 2);
