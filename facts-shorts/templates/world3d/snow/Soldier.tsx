// Men in padded winter suits (hood, goggles, face mask, gloves, boots): the library's CC0 body, smoothed and puffed into clothing,
// posed with two-bone IK, baked once per step of a cycle, drawn as instances. No face is ever visible. Needs useHumans().
import * as THREE from "three";
import React, { useMemo } from "react";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { kits } from "../People";
import { C, V, h2, mix, mix3, sst } from "./base";
export type Act = "stand" | "walk" | "dig" | "pick" | "drill" | "saw" | "lean" | "carry" | "haul" | "radio" | "salute" | "reach";
export type Man = { a: Act; ph: number; x: number; y: number; z: number; yaw: number; c?: number; pack?: boolean; s?: number };
const S = Math.sin, K = Math.cos, TAU = 2 * Math.PI, v3 = (a: V) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4();
const X = v3([1, 0, 0]), Y = v3([0, 1, 0]);
const P = (b: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
const turn = (b: THREE.Object3D, q: THREE.Quaternion) => { const p = b.parent!.getWorldQuaternion(Q()); b.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p)); b.updateMatrixWorld(true); };
const rot = (a: THREE.Vector3, r: number) => Q().setFromAxisAngle(a, r);
const aim = (b: THREE.Object3D, c: THREE.Object3D, to: THREE.Vector3) => { const o = P(b); turn(b, Q().setFromUnitVectors(P(c).sub(o).normalize(), to.clone().sub(o).normalize())); };
const ik = (U: THREE.Object3D, F: THREE.Object3D, H: THREE.Object3D, to: V, pole: V) => { const a = P(U), l1 = a.distanceTo(P(F)), l2 = P(F).distanceTo(P(H)), d3 = v3(to).sub(a), d = Math.min(d3.length(), (l1 + l2) * 0.997); d3.normalize();
  const u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)), n = v3(pole); n.addScaledVector(d3, -n.dot(d3)).normalize(); aim(U, F, a.clone().addScaledVector(d3, u).addScaledVector(n, h)); aim(F, H, a.clone().addScaledVector(d3, d)); };
// parts: 0 jacket, 1 trousers, 2 gloves, 3 boots, 4 mask, 5 goggle frame, 6 lens, 7 pack, 8 rope, 9 wood, 10 metal, 11 ice, 12 orange tool, 13 radio light
type Rest = { n: number; p: Float32Array; j: Uint16Array; w: Float32Array; part: Uint8Array; idx: number[]; add: { g: THREE.BufferGeometry; bone: string; part: number }[] };
let REST: Rest | null = null;
const body = (g: THREE.Object3D) => { let m: THREE.SkinnedMesh | null = null; g.traverse((o) => { const s = o as THREE.SkinnedMesh; if (s.isSkinnedMesh && (s.material as THREE.Material).name.startsWith("body")) m = s; }); return m! as THREE.SkinnedMesh; };
const loft = (rows: V[][]) => { const n = rows[0].length, p: number[] = [], ix: number[] = []; rows.forEach((r) => r.forEach((q) => p.push(...q))); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
const ring = (n: number, f: (a: number) => V) => Array.from({ length: n }, (_, i) => f(i / n * TAU));
const makeRest = (): Rest => {
  if (REST) return REST; const m = body(kits()!.man.scene), a = m.geometry.attributes, N = a.position.count, id = new Map<string, number>(), map = new Int32Array(N), p: number[] = [], j: number[] = [], w: number[] = [], part: number[] = [], it: number[] = [];
  const bn = m.skeleton.bones.map((b) => b.name);
  for (let i = 0; i < N; i++) { const x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i), k = `${Math.round(x * 5e3)},${Math.round(y * 5e3)},${Math.round(z * 5e3)}`; let u = id.get(k);
    if (u === undefined) { u = p.length / 3; id.set(k, u); p.push(x, y, z); let bw = 0, bj = 0; for (let q = 0; q < 4; q++) { const jj = a.skinIndex.getComponent(i, q), ww = a.skinWeight.getComponent(i, q); j.push(jj); w.push(ww); if (ww > bw) { bw = ww; bj = jj; } }
      const b = bn[bj], hand = /hand|index|middle|ring|pinky|thumb/.test(b), arm = /arm|clavicle/.test(b), foot = /foot|ball/.test(b) || (/calf/.test(b) && y < 0.34), head = /head/.test(b) || (/neck/.test(b) && y > 1.46);
      part.push(hand ? 2 : foot ? 3 : head ? 4 : !arm && y < 0.95 ? 1 : 0); it.push(hand ? 1 : foot ? 26 : head ? 16 : 9); } map[i] = u; }
  const n = p.length / 3, idx: number[] = [], nb: Set<number>[] = Array.from({ length: n }, () => new Set()), g0 = m.geometry.index!;
  for (let i = 0; i < g0.count; i += 3) { const A = map[g0.getX(i)], B = map[g0.getX(i + 1)], D = map[g0.getX(i + 2)]; if (A === B || B === D || A === D) continue; idx.push(A, B, D); nb[A].add(B).add(D); nb[B].add(A).add(D); nb[D].add(A).add(B); }
  let cur = Float32Array.from(p); for (let k = 0; k < 26; k++) { const o = cur.slice(); for (let i = 0; i < n; i++) if (it[i] > k && nb[i].size) { let x = 0, y = 0, z = 0; nb[i].forEach((q) => { x += cur[q * 3]; y += cur[q * 3 + 1]; z += cur[q * 3 + 2]; }); const s = nb[i].size; o[i * 3] = mix(cur[i * 3], x / s, 0.6); o[i * 3 + 1] = mix(cur[i * 3 + 1], y / s, 0.6); o[i * 3 + 2] = mix(cur[i * 3 + 2], z / s, 0.6); } cur = o; }
  const t = new THREE.BufferGeometry(); t.setAttribute("position", new THREE.BufferAttribute(cur, 3)); t.setIndex(idx); t.computeVertexNormals(); const nr = t.attributes.normal, out = new Float32Array(n * 3), PUFF = [0.05, 0.043, 0.011, 0.034, 0.016];
  for (let i = 0; i < n; i++) { const x = cur[i * 3], y = cur[i * 3 + 1], z = cur[i * 3 + 2], cloth = part[i] < 2 ? 1 : 0, f = cloth * (0.0065 * S(y * 62 + 2.5 * S(x * 17 + z * 9)) + 0.005 * S(Math.abs(x) * 74 + 3 * S(z * 21 + y * 13)) * (Math.abs(x) > 0.22 ? 1 : 0)), d = PUFF[part[i]] + f;
    out[i * 3] = x + nr.getX(i) * d; out[i * 3 + 1] = y + nr.getY(i) * d; out[i * 3 + 2] = z + nr.getZ(i) * d; }
  const add: Rest["add"] = [], hc: V = [0, 1.612, 0.05];
  const hood = (al: number, k = 1): V[] => ring(40, (b) => { const w0 = 1 + 0.025 * S(b * 5 + al * 6), low = S(b) < 0 ? 1 + 0.16 * -S(b) * sst(0.6, 2, al) : 1; return [hc[0] + S(al) * K(b) * 0.142 * k * w0, hc[1] + S(al) * S(b) * 0.165 * k * w0 * low + 0.006, hc[2] + K(al) * 0.15 * k * w0]; });
  add.push({ g: loft([hood(0.86, 0.86), hood(0.80, 0.98), hood(0.82, 1.1), hood(0.93, 1.14), hood(1.04, 1.08), ...[1.15, 1.4, 1.7, 2.0, 2.3, 2.6, 2.85, 3.1].map((q) => hood(q))]), bone: "head", part: 0 });
  const vis = (rx: number, hh: number, dz: number) => { const R: V[][] = []; for (let k = 0; k <= 6; k++) R.push(ring(28, (b) => { const e = Math.pow(1 - k / 6, 0.5), q = (Math.sign(K(b)) * Math.pow(Math.abs(K(b)), 0.6)) * 1.18 * e, yy = Math.sign(S(b)) * Math.pow(Math.abs(S(b)), 0.6) * hh * e; return [S(q) * rx, 1.594 + yy, 0.088 + K(q) * (rx + dz) + 0.004 * k / 6]; })); return loft(R); };
  add.push({ g: vis(0.083, 0.043, 0.006), bone: "head", part: 5 }, { g: vis(0.081, 0.033, 0.016), bone: "head", part: 6 });
  const el = (y: number, a0: number, b0: number, z: number) => ring(32, (q) => [K(q) * a0 * (1 + 0.02 * S(q * 6)), y, z + S(q) * b0 * (1 + 0.02 * S(q * 6))] as V);
  add.push({ g: loft([el(1.03, 0.185, 0.15, 0.03), el(0.97, 0.205, 0.168, 0.03), el(0.9, 0.215, 0.18, 0.03), el(0.83, 0.222, 0.187, 0.03), el(0.815, 0.21, 0.175, 0.03)]), bone: "pelvis", part: 0 });
  add.push({ g: loft([el(1.55, 0.09, 0.09, 0.02), el(1.52, 0.125, 0.12, 0.022), el(1.47, 0.14, 0.13, 0.02), el(1.42, 0.13, 0.12, 0.02)]), bone: "neck_01", part: 0 });
  const tor = (y: number) => { const R: V[][] = []; for (let k = 0; k <= 6; k++) { const q = k / 6 * TAU; R.push(ring(36, (b) => { const r = 1 + 0.07 * K(q); return [K(b) * 0.2 * r, y + 0.013 * S(q), 0.03 + S(b) * 0.168 * r]; })); } return loft(R); };
  add.push({ g: tor(1.0), bone: "spine_01", part: 8 }, { g: tor(1.03), bone: "spine_01", part: 8 });
  return (REST = { n, p: out, j: Uint16Array.from(j), w: Float32Array.from(w), part: Uint8Array.from(part), idx, add });
};
type PoseT = { y: number; z?: number; lean: number; tw?: number; head?: number; hy?: number; fL: V; fR: V; tL?: number; tR?: number; hL: V; hR: V; tool?: "shovel" | "pick" | "drill" | "saw" | "block" | "radio"; curl?: number };
const legs = (f: number) => { const w = f * TAU, g = (q: number): V => [0, 0.09 + 0.13 * Math.max(0, K(q)) , 0.34 * S(q)]; const l = g(w), r = g(w + Math.PI); return { fL: [0.11, l[1], l[2]] as V, fR: [-0.11, r[1], r[2]] as V, tL: 0.35 * Math.max(0, -S(w)), tR: 0.35 * Math.max(0, S(w)), y: -0.07 + 0.02 * K(2 * w) }; };
const pose = (a: Act, f: number): PoseT => {
  const w = f * TAU, st = { fL: [0.15, 0.09, 0.1] as V, fR: [-0.15, 0.09, -0.12] as V };
  switch (a) {
    case "walk": { const l = legs(f); return { ...l, lean: 0.12, hL: [0.3, 0.92, 0.1 - 0.24 * S(w)], hR: [-0.3, 0.92, 0.1 + 0.24 * S(w)], tw: 0.1 * S(w) }; }
    case "carry": { const l = legs(f); return { ...l, lean: -0.05, hL: [0.2, 0.93, 0.44], hR: [-0.2, 0.93, 0.44], tool: "block" }; }
    case "dig": { const up = sst(0.3, 0.55, f) * (1 - sst(0.78, 1, f)), th = sst(0.55, 0.7, f) * (1 - sst(0.8, 1, f)), dn = sst(0.0, 0.25, f) * (1 - sst(0.3, 0.45, f)); return { fL: [0.2, 0.09, 0.22], fR: [-0.18, 0.09, -0.2], y: -0.16 + 0.07 * up, lean: 0.78 - 0.42 * up + 0.08 * dn, tw: 0.7 * th, head: -0.2, hR: mix3(mix3([-0.2, 0.92, 0.22], [-0.16, 0.78, 0.36], dn), [-0.02, 1.0, 0.18], up), hL: mix3(mix3([0.08, 0.6, 0.55], [0.1, 0.44, 0.68], dn), mix3([0.12, 0.95, 0.62], [0.5, 1.12, 0.42], th), up), tool: "shovel" }; }
    case "pick": { const up = f < 0.55 ? sst(0, 0.5, f) : 1 - sst(0.55, 0.72, f); return { fL: [0.2, 0.09, 0.2], fR: [-0.18, 0.09, -0.2], y: -0.13 + 0.07 * up, lean: 0.62 - 0.72 * up, head: 0.05, hR: mix3([-0.03, 0.82, 0.38], [-0.04, 1.6, 0.16], up), hL: mix3([0.04, 0.7, 0.62], [0.05, 1.82, 0.02], up), tool: "pick" }; }
    case "drill": { const k = 0.006 * S(w * 8), d = -0.05 * (0.5 - 0.5 * K(w)); return { ...st, y: -0.12 + d, lean: 0.45, head: 0.1, hL: [0.17, 0.98 + d + k, 0.46], hR: [-0.17, 0.98 + d - k, 0.46], tool: "drill" }; }
    case "saw": { const o = 0.07 * S(w), k = 0.003 * S(w * 11); return { fL: [0.17, 0.09, 0.34], fR: [-0.13, 0.1, -0.4], tR: 1.0, y: -0.42, lean: 0.42, head: 0.25, hR: [-0.1, 0.56 + k, 0.36 + o], hL: [0.1, 0.62 + k, 0.56 + o], tool: "saw" }; }
    case "lean": return { fL: [0.15, 0.1, -0.42], fR: [-0.15, 0.1, -0.42], tL: 1.0, tR: 1.0, y: -0.5, lean: 1.02 + 0.05 * S(w), head: -0.1, hL: [0.27, 0.1, 0.66], hR: [-0.27, 0.1 + 0.05 * Math.max(0, S(w)), 0.68 + 0.03 * S(w)], curl: 0.3 };
    case "reach": return { fL: [0.17, 0.1, -0.42], fR: [-0.17, 0.1, -0.42], tL: 1.0, tR: 1.0, y: -0.5, lean: 1.2 + 0.03 * S(w), head: -0.45, hL: [0.46, 0.14, 0.5], hR: [-0.34, -0.25 + 0.04 * S(w), 1.05], curl: 0.16 };
    case "haul": return { fL: [0.16, 0.09, 0.24], fR: [-0.16, 0.09, -0.24], y: -0.12, lean: -0.1 + 0.12 * S(w), hL: [0.05, 1.06, 0.42 + 0.16 * S(w)], hR: [-0.05, 1.02, 0.42 - 0.16 * S(w)], head: 0.15 };
    case "radio": { const k = sst(0, 1, f); return { ...st, y: -0.03, lean: 0.06, tw: 0.12 * k, head: 0.34 - 0.18 * k, hy: 0.42 * (1 - k), hL: mix3([0.26, 0.9, 0.16], [0.1, 1.3, 0.28], k * 0.6), hR: mix3([-0.13, 1.1, 0.36], [-0.12, 1.4, 0.25], k), tool: "radio" }; }
    case "salute": return { fL: [0.09, 0.09, 0], fR: [-0.09, 0.09, 0], y: -0.01, lean: 0, head: 0.28, hL: [0.27, 0.86, 0.03], hR: [-0.27, 0.86, 0.03] };
    default: return { ...st, y: -0.02 + 0.004 * S(w), lean: 0.04 + 0.012 * S(w), hy: 0.12 * S(w), hL: [0.29, 0.88, 0.1], hR: [-0.29, 0.88, 0.1] };
  }
};
const STEP: Record<Act, number> = { stand: 40, walk: 32, dig: 48, pick: 40, drill: 32, saw: 32, lean: 40, carry: 32, haul: 40, radio: 48, salute: 1, reach: 40 };
const LOOP = (a: Act) => a !== "radio";
const cache = new Map<string, THREE.BufferGeometry>();
let RIG: { root: THREE.Group; g: THREE.Object3D; m: THREE.SkinnedMesh; B: Record<string, THREE.Object3D>; rest: [THREE.Object3D, THREE.Quaternion][]; inv: Record<string, THREE.Matrix4> } | null = null;
const bake = (a: Act, k: number, pack: boolean) => {
  const key = `${a}|${k}|${pack ? 1 : 0}`, hit = cache.get(key); if (hit) return hit; const R = makeRest();
  if (!RIG) { const g = clone(kits()!.man.scene) as THREE.Object3D, root = new THREE.Group(), B: Record<string, THREE.Object3D> = {}, rest: [THREE.Object3D, THREE.Quaternion][] = []; root.add(g); g.traverse((o) => { if ((o as THREE.Bone).isBone) { B[o.name] = o; rest.push([o, o.quaternion.clone()]); } }); root.updateMatrixWorld(true); const inv: Record<string, THREE.Matrix4> = {}; Object.keys(B).forEach((n) => { inv[n] = B[n].matrixWorld.clone().invert(); }); RIG = { root, g, m: body(g), B, rest, inv }; }
  const { root, g, m, B, rest, inv } = RIG, L = LOOP(a), o = pose(a, L ? k / STEP[a] : k / Math.max(1, STEP[a] - 1)); rest.forEach(([b, q]) => b.quaternion.copy(q)); g.position.set(0, 0, 0); root.updateMatrixWorld(true);
  const fq = { l: B.foot_l.getWorldQuaternion(Q()), r: B.foot_r.getWorldQuaternion(Q()) }; g.position.set(0, o.y, (o.z ?? 0) - 0.16 * Math.max(0, o.lean - 0.3)); root.updateMatrixWorld(true);
  turn(B.pelvis, rot(X, o.lean * 0.42)); turn(B.spine_01, rot(X, o.lean * 0.33).multiply(rot(Y, (o.tw ?? 0) * 0.5))); turn(B.spine_03, rot(X, o.lean * 0.25).multiply(rot(Y, (o.tw ?? 0) * 0.5)));
  turn(B.neck_01, rot(Y, (o.hy ?? 0) * 0.4).multiply(rot(X, (o.head ?? 0) * 0.4))); turn(B.head, rot(Y, (o.hy ?? 0) * 0.6).multiply(rot(X, (o.head ?? 0) * 0.6)));
  for (const s of ["l", "r"] as const) { const sd = s === "l" ? 1 : -1, F = s === "l" ? o.fL : o.fR; ik(B[`thigh_${s}`], B[`calf_${s}`], B[`foot_${s}`], F, [sd * 0.12, 0.1, 1]); const ft = B[`foot_${s}`]; ft.quaternion.copy(ft.parent!.getWorldQuaternion(Q()).invert().multiply(rot(X, (s === "l" ? o.tL : o.tR) ?? 0).multiply(s === "l" ? fq.l : fq.r))); ft.updateMatrixWorld(true);
    const hd = B[`hand_${s}`], mi = B[`middle_01_${s}`], side = P(B[`index_01_${s}`]).sub(P(B[`pinky_01_${s}`])).normalize(), fw = P(mi).sub(P(hd)).normalize(), palm = side.clone().cross(fw).multiplyScalar(sd).normalize(); if (palm.y > 0) palm.negate(); const hg = fw.clone().cross(palm).normalize(), cu = o.curl ?? (o.tool ? 1.15 : 0.55);
    for (const q of ["index", "middle", "ring", "pinky"]) for (const e of [1, 2, 3]) turn(B[`${q}_0${e}_${s}`], rot(hg, cu)); turn(B[`thumb_02_${s}`], rot(hg, cu * 0.5));
    ik(B[`upperarm_${s}`], B[`lowerarm_${s}`], hd, s === "l" ? o.hL : o.hR, [sd * 0.75, -0.7, -0.35]); }
  root.updateMatrixWorld(true); const pos = new Float32Array(R.n * 3), MM = m.skeleton.bones.map((b, i) => M4().multiplyMatrices(m.matrixWorld, M4().multiplyMatrices(m.bindMatrixInverse, M4().multiplyMatrices(b.matrixWorld, M4().multiplyMatrices(m.skeleton.boneInverses[i], m.bindMatrix)))).elements);
  for (let i = 0; i < R.n; i++) { const x = R.p[i * 3], y = R.p[i * 3 + 1], z = R.p[i * 3 + 2]; let a0 = 0, b0 = 0, c0 = 0; for (let q = 0; q < 4; q++) { const w = R.w[i * 4 + q]; if (!w) continue; const e = MM[R.j[i * 4 + q]]; a0 += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); b0 += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); c0 += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); } pos[i * 3] = a0; pos[i * 3 + 1] = b0; pos[i * 3 + 2] = c0; }
  const PP: number[] = Array.from(pos), part: number[] = Array.from(R.part), idx = R.idx.slice(), t = new THREE.Vector3();
  const put = (q: THREE.BufferGeometry, M: THREE.Matrix4, id: number) => { const b0 = PP.length / 3, A = q.attributes.position; for (let i = 0; i < A.count; i++) { t.fromBufferAttribute(A, i).applyMatrix4(M); PP.push(t.x, t.y, t.z); part.push(id); } if (q.index) for (let i = 0; i < q.index.count; i++) idx.push(b0 + q.index.getX(i)); else for (let i = 0; i < A.count; i++) idx.push(b0 + i); };
  R.add.forEach((e) => put(e.g, M4().multiplyMatrices(B[e.bone].matrixWorld, inv[e.bone]), e.part));
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d).toNonIndexed();
  if (pack) { const g1 = new THREE.SphereGeometry(1, 20, 14); const A = g1.attributes.position; for (let i = 0; i < A.count; i++) { const f = (q: number) => Math.sign(q) * Math.pow(Math.abs(q), 0.45); A.setXYZ(i, f(A.getX(i)) * 0.155, 1.23 + f(A.getY(i)) * 0.23, -0.19 + f(A.getZ(i)) * 0.095); } put(g1, M4().multiplyMatrices(B.spine_03.matrixWorld, inv.spine_03), 7); }
  // tools hang between the two hands
  const grip = (s: string) => P(B[`hand_${s}`]).lerp(P(B[`middle_01_${s}`]), 0.9), hl = grip("l"), hr = grip("r"), ax = hl.clone().sub(hr).normalize(), fr = (o0: THREE.Vector3, d: THREE.Vector3) => M4().compose(o0, Q().setFromUnitVectors(Y, d), v3([1, 1, 1])), cyl = (r: number, y0: number, y1: number) => new THREE.CylinderGeometry(r, r, y1 - y0, 9).translate(0, (y0 + y1) / 2, 0).toNonIndexed();
  if (o.tool === "shovel") { const M = fr(hr, ax); put(cyl(0.016, -0.15, 1.0), M, 9); put(box(0.13, 0.03, 0.03).translate(0, -0.15, 0), M, 10); put(box(0.26, 0.34, 0.012).translate(0, 1.14, 0.02), M, 10); }
  if (o.tool === "pick") { const M = fr(hr, ax); put(cyl(0.018, -0.12, 0.72), M, 9); const h = box(0.03, 0.035, 0.56).translate(0, 0.72, 0), A = h.attributes.position; for (let i = 0; i < A.count; i++) A.setY(i, A.getY(i) - 0.9 * A.getZ(i) * A.getZ(i)); put(h, M, 10); }
  const mid = hl.clone().add(hr).multiplyScalar(0.5);
  if (o.tool === "drill") { const M = M4().setPosition(mid); put(cyl(0.018, -0.0, 0.001).rotateZ(Math.PI / 2), M, 10); put(box(0.42, 0.035, 0.035), M, 10); put(box(0.15, 0.36, 0.15).translate(0, -0.2, 0), M, 12); put(cyl(0.02, -1.1, -0.36), M, 10); put(cyl(0.032, -1.1, -0.8), M, 10); }
  if (o.tool === "saw") { const M = fr(hr, v3([0.12, -0.16, 1]).normalize()); put(box(0.12, 0.3, 0.17).translate(0.03, 0.12, 0.02), M, 12); put(box(0.022, 0.58, 0.085).translate(0.03, 0.54, 0.03), M, 10); put(cyl(0.016, 0.1, 0.3).translate(0.03, 0, -0.12), M, 10); }
  if (o.tool === "block") { const h = new THREE.IcosahedronGeometry(0.27, 1), A = h.attributes.position; for (let i = 0; i < A.count; i++) { const f = (q: number) => Math.max(-0.19, Math.min(0.17, q)); A.setXYZ(i, f(A.getX(i)) * 1.15, f(A.getY(i)), f(A.getZ(i))); } put(h, M4().setPosition(mid.clone().add(v3([0, 0.1, 0.12]))), 11); }
  if (o.tool === "radio") { const M = M4().setPosition(hr.clone().add(v3([0, 0.05, 0.02]))); put(box(0.065, 0.17, 0.045), M, 5); put(cyl(0.006, 0.08, 0.3).translate(-0.02, 0, 0), M, 5); put(box(0.045, 0.03, 0.05).translate(0, 0.045, 0), M, 13); }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(PP, 3)); out.setAttribute("aP", new THREE.Float32BufferAttribute(part, 1)); out.setIndex(idx); out.computeVertexNormals(); cache.set(key, out); return out;
};
const JK = ["#e3e8ec", "#d6dde3", "#eef1f3", "#cfd6d8", "#e6e4dc"], TR = ["#dfe4e8", "#c9d0d5", "#8d938c", "#e6eaed", "#a9aea6"];
const mat = (glow: { value: number }) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uGlow = glow;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aP; attribute vec3 iT, iL; varying vec3 vC; varying float vP; varying vec3 vWN, vO;").replace("#include <begin_vertex>", `#include <begin_vertex>
  vP = aP; vO = position; vWN = normalize(mat3(instanceMatrix) * normal);
  vC = aP < 0.5 ? iT : aP < 1.5 ? iL : aP < 2.5 ? vec3(0.018, 0.02, 0.024) : aP < 3.5 ? vec3(0.05, 0.042, 0.034) : aP < 4.5 ? vec3(0.13, 0.155, 0.19) : aP < 5.5 ? vec3(0.012) : aP < 6.5 ? vec3(0.16, 0.085, 0.03) : aP < 7.5 ? vec3(0.20, 0.215, 0.13) : aP < 8.5 ? vec3(0.62, 0.13, 0.03) : aP < 9.5 ? vec3(0.22, 0.12, 0.05) : aP < 10.5 ? vec3(0.2, 0.22, 0.24) : aP < 11.5 ? vec3(0.45, 0.68, 0.85) : aP < 12.5 ? vec3(0.7, 0.2, 0.02) : vec3(0.1, 0.9, 0.3);`);
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vC; varying float vP; varying vec3 vWN, vO; uniform float uGlow; float hh(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9, 78.2, 37.7))) * 43758.5); }")
    .replace("#include <color_fragment>", "float du = smoothstep(0.45, 0.95, vWN.y) * (0.45 + 0.55 * hh(vO * 60.0)); diffuseColor.rgb = mix(vC, vec3(0.82, 0.88, 0.95), (vP < 1.5 || (vP > 6.5 && vP < 7.5)) ? du * 0.75 : 0.0); if (vP < 1.5 && abs(fract(vO.y * 5.4) - 0.5) < 0.018) diffuseColor.rgb *= 0.72;")
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vP > 5.5 && vP < 6.5 ? 0.12 : (vP > 9.5 && vP < 11.5) ? 0.35 : roughness;")
    .replace("#include <emissivemap_fragment>", "if (vP > 12.5) totalEmissiveRadiance += vec3(0.05, 0.9, 0.25) * uGlow; if (vP > 5.5 && vP < 6.5) totalEmissiveRadiance += vec3(0.05, 0.035, 0.015);"); }; return m; };
const MAX = 40;
export const Soldiers = ({ men, glow = 0 }: { men: Man[]; glow?: number }) => {
  const st = useMemo(() => { const gl = { value: 0 }; return { g: new THREE.Group(), M: new Map<string, THREE.InstancedMesh>(), gl, mat: mat(gl) }; }, []); st.gl.value = glow;
  const by = new Map<string, Man[]>(); men.forEach((p) => { const n = STEP[p.a], k = LOOP(p.a) ? ((Math.round(p.ph * n) % n) + n) % n : Math.round(Math.max(0, Math.min(1, p.ph)) * (n - 1)), key = `${p.a}|${k}|${p.pack ? 1 : 0}`; by.set(key, [...(by.get(key) ?? []), p]); });
  st.M.forEach((m) => { m.count = 0; m.visible = false; }); const T = M4(), q = Q();
  by.forEach((L, key) => { let m = st.M.get(key); if (!m) { const [a, k, b] = key.split("|"), g = new THREE.BufferGeometry().copy(bake(a as Act, +k, b === "1")); for (const n of ["iT", "iL"]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3)); m = new THREE.InstancedMesh(g, st.mat, MAX); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; st.M.set(key, m); st.g.add(m); }
    m.count = Math.min(MAX, L.length); m.visible = true; L.slice(0, MAX).forEach((p, i) => { const c = p.c ?? 0, s = (p.s ?? 1) * (0.97 + 0.06 * h2(c, 3)); T.compose(v3([p.x, p.y, p.z]), q.setFromAxisAngle(Y, p.yaw), v3([s, s, s])); m!.setMatrixAt(i, T); const a = C(JK[Math.floor(h2(c, 11) * 5)]), b = C(TR[Math.floor(h2(c, 12) * 5)]); (m!.geometry.attributes.iT as THREE.BufferAttribute).setXYZ(i, a.r, a.g, a.b); (m!.geometry.attributes.iL as THREE.BufferAttribute).setXYZ(i, b.r, b.g, b.b); });
    m.instanceMatrix.needsUpdate = true; for (const n of ["iT", "iL"]) m.geometry.attributes[n].needsUpdate = true; });
  return <primitive object={st.g} />;
};
void React;
