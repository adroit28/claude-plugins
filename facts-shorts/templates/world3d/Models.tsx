import * as THREE from "three";
import React, { useMemo } from "react";
import { clamp01 } from "./sea";
THREE.ColorManagement.enabled = false;
export const rng = (seed: number) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
export const std = (c: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => <meshStandardMaterial color={c} roughness={0.7} metalness={0.05} {...o} />;
export const Box = ({ p, s, c, r, e }: { p: [number, number, number]; s: [number, number, number]; c: string; r?: [number, number, number]; e?: string }) => (
  <mesh position={p} rotation={r}><boxGeometry args={s} />{std(c, e ? { emissive: new THREE.Color(e), emissiveIntensity: 1 } : {})}</mesh>);
export const Tube = ({ a, b, r, c }: { a: [number, number, number]; b: [number, number, number]; r: number; c: string }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return <mesh position={A.add(B).multiplyScalar(0.5)} quaternion={q}><cylinderGeometry args={[r, r, d.length(), 8]} />{std(c)}</mesh>;
};

// ---- gas platform: jacket legs with bracing, three deck levels, crane, helideck, flare boom
export const Platform = () => {
  const legs: [number, number][] = [[-9, -7], [9, -7], [-9, 7], [9, 7]], Y = "#d8a12c", G = "#8f989e";
  return <group>
    {legs.map(([x, z], i) => <Tube key={i} a={[x * 1.25, -30, z * 1.25]} b={[x, 24, z]} r={1.05} c={Y} />)}
    {[-12, 0, 12].map((y, k) => <React.Fragment key={k}>
      {([[0, 1], [2, 3], [0, 2], [1, 3]] as const).map(([i, j], m) => { const f = (n: number, yy: number): [number, number, number] => { const s = 1.25 - 0.25 * (yy + 30) / 54; return [legs[n][0] * s, yy, legs[n][1] * s]; };
        return <React.Fragment key={m}><Tube a={f(i, y)} b={f(j, y + 12)} r={0.42} c={Y} /><Tube a={f(j, y)} b={f(i, y + 12)} r={0.42} c={Y} /><Tube a={f(i, y + 12)} b={f(j, y + 12)} r={0.42} c={Y} /></React.Fragment>; })}
    </React.Fragment>)}
    <Box p={[0, 25, 0]} s={[26, 1.6, 20]} c={G} /><Box p={[0, 31, 0]} s={[26, 1, 20]} c={G} /><Box p={[0, 37, 0]} s={[24, 1, 18]} c={G} />
    {[-10, -3.5, 3, 9].map((x, i) => <Box key={i} p={[x, 28.2, (i % 2) * 5 - 2]} s={[5, 4.6, 11]} c={["#b9c2c8", "#7d868c", "#c9ced1", "#9a4a33"][i]} />)}
    {[-9, 0, 8].map((x, i) => <Box key={i} p={[x, 34.2, (i % 2) * 4 - 1]} s={[6.5, 5, 10]} c={["#8b959b", "#d3d7da", "#6f787d"][i]} />)}
    <Box p={[7, 41, 0]} s={[10, 7, 12]} c="#dfe3e5" />{[39.5, 42.5].map((y) => [-3, -1, 1, 3].map((x) => <Box key={x + "" + y} p={[7 + x, y, 6.05]} s={[1.1, 1.1, 0.1]} c="#ffe9a8" e="#c99a3c" />))}
    <mesh position={[10, 45.4, 0]}><cylinderGeometry args={[9, 9, 0.8, 8]} />{std("#4f6b57")}</mesh>
    {[[-13, 25], [13, 25], [-13, 31], [13, 31]].map(([x, y], i) => <Tube key={i} a={[x, y + 2, -10]} b={[x, y + 2, 10]} r={0.12} c="#e6c14d" />)}
    <Tube a={[-8, 37, 4]} b={[-8, 50, 4]} r={0.9} c="#c9502e" /><Tube a={[-8, 49, 4]} b={[-26, 60, 8]} r={0.5} c="#c9502e" /><Tube a={[-8, 53, 4]} b={[-26, 60, 8]} r={0.16} c="#333" />
    <Tube a={[-11, 37, -7]} b={[-19, 45, -10]} r={0.6} c="#8f989e" />
    <mesh position={[-19.6, 47.2, -10.3]}><coneGeometry args={[1.5, 5, 8]} /><meshBasicMaterial color="#ffb347" /></mesh>
  </group>;
};

// ---- a lofted hull between two stations; closed ends so it can break in two
const hullGeo = (L: number, B: number, D: number, dr: number, x0: number, x1: number, sheer: number, low: string, top: string) => {
  const n = 40, m = 12, P: number[] = [], C: number[] = [], I: number[] = [], cl = new THREE.Color(low), ct = new THREE.Color(top), cw = new THREE.Color("#e8ecee");
  const deck = (u: number) => D + sheer * Math.pow(Math.max(0, u - 0.45) / 0.55, 2) + sheer * 0.25 * Math.pow(Math.max(0, 0.25 - u) / 0.25, 2);
  const half = (u: number, k: number) => { const bow = u > 0.6 ? 1 - Math.pow((u - 0.6) / 0.4, 2.1 - 0.5 * (1 - k)) : 1, st = u < 0.12 ? 0.82 + 0.18 * (u / 0.12) : 1; return B / 2 * Math.max(0.004, bow) * st * (0.55 + 0.45 * Math.pow(k, 0.35)) * (k < 0.02 ? 0.5 : 1); };
  const rows = n + 1;
  for (const sd of [1, -1]) for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, u = x / L + 0.5, dk = deck(u);
    for (let j = 0; j <= m; j++) { const k = j / m, y = -dr + (dr + dk) * k; const rake = u > 0.75 ? (k - 0.5) * (u - 0.75) * 4 * L * 0.05 : 0; P.push(x + rake, y, sd * half(u, k)); const c = y < 0.25 ? cl : k > 0.93 ? cw : ct; C.push(c.r, c.g, c.b); } }
  const id = (s: number, i: number, j: number) => s * rows * (m + 1) + i * (m + 1) + j;
  for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) I.push(id(s, i, j), id(s, i + 1, j), id(s, i, j + 1), id(s, i + 1, j), id(s, i + 1, j + 1), id(s, i, j + 1));
  const base = P.length / 3, cd = new THREE.Color("#6d5a4a");
  for (let i = 0; i <= n; i++) for (const s of [0, 1]) { const q = id(s, i, m) * 3; P.push(P[q], P[q + 1] - 0.35, P[q + 2] * 0.97); C.push(cd.r, cd.g, cd.b); }
  for (let i = 0; i < n; i++) { const a = base + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const ck = new THREE.Color("#15100e");
  for (const i of [0, n]) { const b = P.length / 3; for (const s of [0, 1]) for (let j = 0; j <= m; j++) { const q = id(s, i, j) * 3; P.push(P[q], P[q + 1], P[q + 2]); C.push(ck.r, ck.g, ck.b); } for (let j = 0; j < m; j++) I.push(b + j, b + j + 1, b + m + 1 + j, b + j + 1, b + m + 2 + j, b + m + 1 + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};
export const Hull = (p: { L: number; B: number; D: number; dr: number; x0: number; x1: number; sheer: number; low: string; top: string }) => {
  const g = useMemo(() => hullGeo(p.L, p.B, p.D, p.dr, p.x0, p.x1, p.sheer, p.low, p.top), []);
  return <mesh geometry={g}><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.6} metalness={0.1} /></mesh>;
};
const CC = ["#c8452f", "#2f6db0", "#e0a02c", "#3f8f5a", "#d9dde0", "#7a3f8a", "#d9702c"];
// cargo ship, bow at +x; `br` 0..1 opens the crack amidships
export const Cargo = ({ br }: { br: number }) => {
  const L = 34, B = 7.4, stack = (x0: number, n: number, seed: number) => { const r = rng(seed), o: React.ReactNode[] = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) for (let j = 0; j < 3 - (i % 3 === 2 ? 1 : 0); j++) o.push(<Box key={i + "" + j + k} p={[x0 + i * 2.75, 4.0 + j * 1.55, (k - 1) * 2.05]} s={[2.6, 1.45, 1.95]} c={CC[Math.floor(r() * 7)]} />); return o; };
  const h = { L, B, D: 3.2, dr: 2.6, sheer: 2.6, low: "#8e2f26", top: "#2f5f8f" };
  return <group>
    <group position={[0, -2.6, 0]}><group rotation={[0, 0, 0.26 * br]}><group position={[0, 2.6, 0]}>
      <Hull {...h} x0={-L / 2} x1={0} />{stack(-9.2, 3, 5)}
      <Box p={[-13.6, 6.6, 0]} s={[4, 7, 6.6]} c="#eef0f0" /><Box p={[-13.2, 10.6, 0]} s={[3.4, 1.4, 7.2]} c="#dfe4e6" /><Box p={[-11.45, 10.7, 0]} s={[0.1, 0.7, 6.4]} c="#1c2a35" />
      <Box p={[-15, 12.2, 0]} s={[1.6, 2.6, 1.8]} c="#c8452f" />
    </group></group></group>
    <group position={[0, -2.6, 0]}><group rotation={[0, 0, -0.30 * br]}><group position={[0.9 * br, 2.6, 0]}>
      <Hull {...h} x0={0} x1={L / 2} />{stack(1.6, 4, 11)}<Tube a={[14.2, 4, 0]} b={[14.2, 9, 0]} r={0.18} c="#d8dcde" />
    </group></group></group>
  </group>;
};

// a lump of ice: a jittered ball, flat-shaded, so it reads as frozen spray and not as foam balls
const shard = () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, h = (v: number) => { const s = Math.sin(v * 91.7) * 4375.5; return s - Math.floor(s); };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.62 + 0.62 * h(Math.round(x * 50) + Math.round(y * 50) * 3.1 + Math.round(z * 50) * 7.7); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
// ---- crab fishing boat, bow at +x, with ice that grows on it
const Pots = () => <>{Array.from({ length: 5 }, (_, i) => Array.from({ length: 3 }, (_, k) => Array.from({ length: 2 }, (_, j) => (
  <group key={`${i}${k}${j}`} position={[-12.4 + i * 2.5, 3.5 + j * 1.05, (k - 1) * 2.35]}>
    <mesh><boxGeometry args={[2.2, 0.9, 2.2]} /><meshStandardMaterial color="#5c4a33" transparent opacity={0.55} /></mesh>
    <lineSegments><edgesGeometry args={[new THREE.BoxGeometry(2.2, 0.9, 2.2)]} /><lineBasicMaterial color="#d9a25a" /></lineSegments></group>))))}</>;
export const Crab = ({ ice, frost, pots = true }: { ice: number; frost: number; pots?: boolean }) => {
  const { blobs, n } = useMemo(() => {
    const r = rng(77), pts: [number, number, number, number, number, number][] = []; // x y z size aspect start
    const add = (x: number, y: number, z: number, s: number, up = 1) => pts.push([x, y, z, s * (0.6 + 0.8 * r()), up, Math.min(0.8, 0.7 * r() + (x < 0 ? 0.22 : 0))]);
    for (let i = 0; i < 300; i++) { const u = r(), x = -14 + 30 * u, bow = x > 3.2 ? 1 - Math.pow((x - 3.2) / 13, 2) : 1, sd = r() < 0.5 ? 1 : -1; add(x, 3.3 + 1.9 * Math.pow(Math.max(0, x + 1) / 15, 2) + r() * 0.8, sd * 4.1 * Math.max(0.05, bow), 0.55, 1.2); }
    for (let i = 0; i < 260; i++) { const x = 8.5 + 6.5 * r(); add(x, 3.9 + 1.2 * r(), (r() - 0.5) * 7 * (1 - Math.pow((x - 3.2) / 13, 2)), 0.8); }
    for (let i = 0; i < 260; i++) { const f = r() < 0.6; add(f ? 7.9 + 0.3 * r() : 2.4 + 5.4 * r(), 3.6 + 5.9 * r(), f ? (r() - 0.5) * 6.4 : (r() < 0.5 ? 3.3 : -3.3), 0.62, 1.4); }
    for (let i = 0; i < 90; i++) add(2.6 + 5.2 * r(), 9.6 + 0.4 * r(), (r() - 0.5) * 6, 0.8);
    for (let i = 0; i < 120; i++) add(1.2 + (r() - 0.5) * 0.3, 9 + 8 * r(), (r() - 0.5) * 0.3, 0.42, 1.6);
    for (let i = 0; i < 260; i++) add(-13.4 + 12 * r(), 4.6 + 0.9 * r(), (r() - 0.5) * 7.2, 0.72);
    for (let i = 0; i < 130; i++) { const u = r(); add(1 - 13 * u, 14 - 5 * u, (r() - 0.5) * 0.3, 0.34, 2.4); }
    for (let i = 0; i < 150; i++) { const u = r(), x = -14 + 28 * u, bow = x > 3.2 ? 1 - Math.pow((x - 3.2) / 13, 2) : 1; add(x, 2.7 + 1.9 * Math.pow(Math.max(0, x + 1) / 15, 2), (r() < 0.8 ? 1 : -1) * 4.25 * Math.max(0.05, bow), 0.42, 3.2); }
    return { blobs: pts, n: pts.length };
  }, []);
  const m = useMemo(() => new THREE.InstancedMesh(shard(), new THREE.MeshStandardMaterial({ color: "#eaf5ff", roughness: 0.3, metalness: 0.0, flatShading: true, emissive: new THREE.Color("#5b8bb0"), emissiveIntensity: 0.25 }), n), [n]);
  m.frustumCulled = false;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler();
  blobs.forEach((b, i) => { const g = clamp01((ice * 1.15 - b[5]) / 0.35), s = b[3] * (0.16 * frost * (b[0] > 1 ? 1 : 0) + 0.86 * g) + 1e-4; E.set(i, i * 2.1, 0); q.setFromEuler(b[4] > 1.5 ? new THREE.Euler(0, i, 0) : E); M.compose(new THREE.Vector3(b[0], b[1] - (b[4] > 2 ? s * 1.2 : 0), b[2]), q, new THREE.Vector3(s * (b[4] > 1.5 ? 0.62 : 1.25), s * (b[4] > 1.5 ? b[4] : 0.7), s * (b[4] > 1.5 ? 0.62 : 1.1))); m.setMatrixAt(i, M); });
  m.instanceMatrix.needsUpdate = true;
  const f = Math.max(ice, frost * 0.35), mix = (a: string) => "#" + new THREE.Color(a).lerp(new THREE.Color("#e6f1fa"), 0.75 * f).getHexString();
  return <group>
    <Hull L={32} B={8.6} D={3.0} dr={2.7} x0={-16} x1={16} sheer={2.4} low="#8e2f26" top="#1d5a8c" />
    {pots && <Pots />}
    <Box p={[5, 5.6, 0]} s={[5.6, 5, 6.2]} c={mix("#eef0ee")} /><Box p={[5.3, 8.8, 0]} s={[4.6, 1.8, 6]} c={mix("#dde2e2")} />
    <Box p={[7.63, 8.9, 0]} s={[0.1, 0.9, 5.4]} c="#ffd98a" e="#8a5a18" />{[-1.6, 0, 1.6].map((x) => <Box key={x} p={[5 + x, 8.9, 3.02]} s={[1.1, 0.9, 0.1]} c="#ffd98a" e="#8a5a18" />)}
    {[-1.5, 1.2].map((x) => <Box key={x} p={[5 + x, 5.8, 3.12]} s={[0.9, 0.9, 0.1]} c="#ffd98a" e="#8a5a18" />)}
    <Box p={[5.3, 9.85, 0]} s={[5, 0.3, 6.4]} c={mix("#c8452f")} />
    <Tube a={[1.2, 3, 0]} b={[1.2, 17, 0]} r={0.26} c={mix("#e0a02c")} /><Tube a={[1.2, 14, 0]} b={[-12, 9, 0]} r={0.2} c={mix("#e0a02c")} /><Tube a={[1.2, 16.6, 0]} b={[-12, 9.1, 0]} r={0.07} c="#ccd" /><Tube a={[1.2, 16.6, 0]} b={[15.6, 6, 0]} r={0.07} c="#ccd" />
    <Tube a={[6, 10, 0]} b={[6, 13.4, 0]} r={0.12} c="#ccd" /><Box p={[6, 13, 0]} s={[0.3, 0.3, 2.6]} c="#eee" />
    <primitive object={m} />
  </group>;
};

// ---- spray: soft points whose place and age are a pure function of t
export type Emit = { n: number; seed: number; a: number; b: number; life: number; size: number; col?: string; op?: number; at: (t0: number, r: () => number) => { p: [number, number, number]; v: [number, number, number] } | null; g?: number };
export const Spray = ({ e, t }: { e: Emit; t: number }) => {
  const o = useMemo(() => {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(e.n * 3), 3)); g.setAttribute("aS", new THREE.BufferAttribute(new Float32Array(e.n * 2), 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color(e.col ?? "#f1f7fa") } },
      vertexShader: `attribute vec2 aS; varying float vA; void main(){ vA = aS.y; vec4 q = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = aS.x * 2640.0 / -q.z; }`,
      fragmentShader: `uniform vec3 uC; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uC, vA * pow(max(0.0, 1.0 - r), 1.4)); }` });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; return p;
  }, [e]);
  const P = o.geometry.attributes.position.array as Float32Array, S = o.geometry.attributes.aS.array as Float32Array;
  for (let i = 0; i < e.n; i++) {
    const r0 = rng(e.seed * 7919 + i * 104729 + 1); r0(); const ph = r0() * e.life, k = Math.floor((t - ph) / e.life), t0 = k * e.life + ph, age = t - t0;
    const r = rng(e.seed * 911 + i * 613 + (k + 900) * 7177 + 3); r(); r();
    const s = t0 >= e.a && t0 <= e.b ? e.at(t0, r) : null, big = 0.4 + r() * r() * 2.2;
    if (!s) { S[i * 2 + 1] = 0; S[i * 2] = 0; continue; }
    const u = age / e.life, dg = (1 - Math.exp(-1.1 * age)) / 1.1;
    P[i * 3] = s.p[0] + s.v[0] * dg; P[i * 3 + 1] = s.p[1] + s.v[1] * dg - 0.5 * (e.g ?? 9) * age * age * 0.8; P[i * 3 + 2] = s.p[2] + s.v[2] * dg;
    S[i * 2] = e.size * big * (0.6 + 1.5 * u); S[i * 2 + 1] = (e.op ?? 0.5) * Math.min(1, u * 8) * Math.pow(1 - u, 1.3) / (0.6 + 0.4 * big);
  }
  o.geometry.attributes.position.needsUpdate = o.geometry.attributes.aS.needsUpdate = true;
  return <primitive object={o} />;
};
