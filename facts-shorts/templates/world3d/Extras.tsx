// Qutub Minar at real size, a sheet of light at a chosen height, and the lens going under water. From gravity-hole v1 (27 Dec 2026).
import * as THREE from "three";
import { useMemo } from "react";
import { ramp } from "../kit/anim";
export const QUTUB_H = 72.5;
// Qutub Minar: five storeys, fluted, tapering 14.3 m -> 2.7 m, balconies between
const LV: [number, number][] = [[0, 7.15], [29, 5.2], [44.5, 4.1], [57, 3.2], [64, 2.55], [QUTUB_H, 1.4]];
const tower = () => { const P: number[] = [], C: number[] = [], I: number[] = [], n = 144, rows = 150, red = new THREE.Color("#cf7a50"), dk = new THREE.Color("#94492f"), wh = new THREE.Color("#e6d9c2");
  for (let j = 0; j <= rows; j++) { const y = QUTUB_H * j / rows; let k = 0; while (k < 4 && y > LV[k + 1][0]) k++; const u = (y - LV[k][0]) / (LV[k + 1][0] - LV[k][0]), r0 = LV[k][1] + (LV[k + 1][1] - LV[k][1]) * u;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, fl = k > 2 ? 0 : k === 1 ? Math.abs(Math.sin(a * 12)) : k === 2 ? 1 - 2 * Math.abs(((a * 24 / (2 * Math.PI)) % 1) - 0.5) : i % 6 < 3 ? Math.abs(Math.sin(a * 12)) : 1 - 2 * Math.abs(((a * 24 / (2 * Math.PI)) % 1) - 0.5), r = r0 * (0.93 + 0.07 * fl);
      P.push(r * Math.cos(a), y, r * Math.sin(a)); const c = red.clone().lerp(dk, 0.75 * (1 - fl) * (k > 2 ? 0 : 1)); if (Math.sin(y * 1.45) > 0.90) c.lerp(dk, 0.5); if (k === 3 ? u > 0.25 && u < 0.8 : k === 4 ? u < 0.45 : false) c.copy(wh); C.push(c.r, c.g, c.b); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
export const Qutub = () => { const g = useMemo(tower, []); return <group>
  <mesh geometry={g}><meshStandardMaterial vertexColors roughness={0.85} side={THREE.DoubleSide} /></mesh>
  {LV.slice(1, 5).map(([y, r], i) => <group key={i} position={[0, y, 0]}><mesh position={[0, -0.9, 0]}><cylinderGeometry args={[r + 1.5, r + 0.1, 1.8, 48]} /><meshStandardMaterial color="#9a5233" roughness={0.9} /></mesh><mesh position={[0, 0.5, 0]}><cylinderGeometry args={[r + 1.5, r + 1.5, 1.0, 48, 1, true]} /><meshStandardMaterial color="#c98058" roughness={0.9} side={THREE.DoubleSide} /></mesh></group>)}
  <mesh position={[0, QUTUB_H + 0.5, 0]}><cylinderGeometry args={[1.5, 1.6, 1.2, 32]} /><meshStandardMaterial color="#c98058" /></mesh>
  <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[11, 12, 1.8, 48]} /><meshStandardMaterial color="#8a7a68" roughness={1} /></mesh>
</group>; };
// a glowing grid at height y in a sea shot (a level, a flood mark). a = opacity
export const LevelSheet = ({ y, a, t }: { y: number; a: number; t: number }) => { const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uT: { value: 0 } }, vertexShader: `varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform float uA, uT; varying vec2 vQ; void main(){ vec2 g = vQ / 12.0, q = abs(fract(g - 0.5) - 0.5) / fwidth(g); float ln = 1.0 - smoothstep(0.5, 1.7, min(q.x, q.y)); float d = length(vQ / vec2(120.0, 120.0)); float w = 0.5 + 0.5 * sin(d * 16.0 - uT * 2.5); gl_FragColor = vec4(mix(vec3(0.25, 0.85, 1.0), vec3(1.0), ln * 0.6), uA * smoothstep(1.0, 0.35, d) * (0.16 + 0.07 * w + 0.6 * ln)); }` }), []);
  m.uniforms.uA.value = a; m.uniforms.uT.value = t; return <mesh material={m} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={6}><planeGeometry args={[240, 240]} /></mesh>; };
// the sea closes over the lens: starts at `at`, fully under after 0.95 s (swap the shot there), clears `clear` s later. Draw it above the shots.
export const Dive = ({ t, at: a0, clear = 1.25 }: { t: number; at: number; clear?: number }) => { const full = a0 + 0.95, o = 1 - ramp(t, full + clear - 0.75, full + clear); if (t < a0 || o <= 0) return null; const y = ramp(t, a0, a0 + 0.75, 1980, -120, (x) => x * x * (3 - 2 * x)), w = (x: number) => y + 26 * Math.sin(x * 0.008 + t * 5) + 12 * Math.sin(x * 0.021 - t * 7), dk = ramp(t, a0 + 0.4, full), pts = Array.from({ length: 37 }, (_, i) => `${i * 30},${w(i * 30)}`).join(" L");
  return <svg style={{ position: "absolute", inset: 0, opacity: o }} width={1080} height={1920}><defs><linearGradient id="dv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2aa0bd" /><stop offset="0.45" stopColor="#0c4a74" /><stop offset="1" stopColor="#041a33" /></linearGradient></defs>
    <path d={`M${pts} L1080,1920 L0,1920 Z`} fill="url(#dv)" opacity={0.86 + 0.14 * dk} /><path d={`M${pts}`} fill="none" stroke="#dff8ff" strokeWidth={9} opacity={0.8} />
    {Array.from({ length: 46 }, (_, i) => { const r = 4 + ((i * 37) % 17), bx = (i * 211) % 1080, by = 1980 - ((t - a0) * (620 + ((i * 97) % 500)) + ((i * 131) % 900)) + 300; return by < w(bx) + 20 || by > 1920 ? null : <circle key={i} cx={bx + 12 * Math.sin(t * 6 + i)} cy={by} r={r} fill="#bdefff33" stroke="#e6fbff" strokeWidth={2.5} opacity={0.75} />; })}</svg>; };
