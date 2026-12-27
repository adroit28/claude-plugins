// The light crowd: the library's realistic men posed once per step of a run / walk cycle, baked to still meshes and drawn as instances.
// Women and children are the same bodies with a long skirt, a headscarf and other proportions. Made for small figures, mostly from behind.
import * as THREE from "three";
import React, { useMemo } from "react";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { kits } from "./People";
import { h2 } from "./shore";
type V = [number, number, number];
export type Model = "man" | "elder" | "woman" | "boy" | "girl";
export type Pose = "run" | "walk" | "stand" | "crouch" | "sit" | "tell";
export type Person = { m: Model; pose: Pose; ph: number; x: number; y: number; z: number; yaw: number; s?: number; c: number };
const STEPS = 20, S = Math.sin, C = Math.cos, X = new THREE.Vector3(1, 0, 0);
const SRC: Record<Model, "fisher" | "young" | "elder"> = { man: "fisher", elder: "elder", woman: "young", boy: "young", girl: "young" };
const SKIRT: Record<Model, boolean> = { man: false, elder: true, woman: true, boy: false, girl: true };
export const SIZE: Record<Model, number> = { man: 1, elder: 0.98, woman: 0.95, boy: 0.68, girl: 0.64 };
const P = (b: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
const turn = (b: THREE.Object3D, q: THREE.Quaternion) => { const p = b.parent!.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p)); b.updateMatrixWorld(true); };
const rx = (a: number) => new THREE.Quaternion().setFromAxisAngle(X, a);
const aim = (b: THREE.Object3D, c: THREE.Object3D, d: V) => turn(b, new THREE.Quaternion().setFromUnitVectors(P(c).sub(P(b)).normalize(), new THREE.Vector3(...d).normalize()));
const cache = new Map<string, THREE.BufferGeometry>();
// part ids: 0 skin, 1 top, 2 trousers / skirt, 3 hair, 4 scarf
const bake = (model: Model, pose: Pose, k: number) => {
  const key = `${model}|${pose}|${k}`, hit = cache.get(key); if (hit) return hit;
  const K = kits()!, g = clone(K[SRC[model]].scene) as THREE.Object3D, root = new THREE.Group(), B: Record<string, THREE.Object3D> = {}; root.add(g);
  g.traverse((o) => { if ((o as THREE.Bone).isBone) B[o.name] = o; }); root.updateMatrixWorld(true);
  const f = 2 * Math.PI * k / STEPS, run = pose === "run", go = run || pose === "walk", sit = pose === "sit" || pose === "tell", kid = model === "boy" || model === "girl";
  if (kid) { B.head.scale.setScalar(1.32); root.updateMatrixWorld(true); }
  const A = run ? 1 : 0.5;
  turn(B.spine_01, rx(run ? 0.17 : pose === "crouch" ? 0.75 : sit ? 0.16 : 0.03)); if (pose === "crouch") turn(B.neck_01, rx(0.2)); if (run) turn(B.neck_01, rx(-0.08));
  for (const s of ["l", "r"] as const) { const sd = s === "l" ? 1 : -1, q = f + (s === "l" ? 0 : Math.PI);
    let th = 0, kn = 0.05, up = 0, el = 0.25, out = 0.2;
    if (go) { th = (run ? 0.30 : 0.08) + A * 0.68 * S(q); kn = (run ? 0.28 : 0.1) + (run ? 1.35 : 0.75) * Math.pow(Math.max(0, C(q + 0.3)), 1.3); up = -A * 0.85 * S(q); el = run ? 1.35 : 0.35; }
    if (pose === "crouch") { th = 1.75; kn = 2.25; up = 1.1; el = 0.2; } if (sit) { th = 1.45; kn = 2.2; up = 0.55; el = 0.9; }
    turn(B[`thigh_${s}`], rx(-th)); if (sit) turn(B[`thigh_${s}`], new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sd * 0.75)); 
    turn(B[`calf_${s}`], sit ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(C(sd * 0.75), 0, -S(sd * 0.75)), kn) : rx(kn)); if (sit) { aim(B[`calf_${s}`], B[`foot_${s}`], [-sd * 0.92, -0.10, -0.18]); aim(B[`foot_${s}`], B[`ball_${s}`], [-sd * 0.5, -0.1, 0.8]); } if (go) turn(B[`foot_${s}`], rx(Math.max(0, kn - th - 0.3) * 0.5)); if (pose === "crouch") turn(B[`foot_${s}`], rx(-0.45));
    if (pose === "tell" && s === "r") { const w = k / (STEPS - 1), d: V = [-0.42 + 0.25 * w, -0.85 + 1.3 * w, 0.3 + 0.75 * w], e: V = [-0.1 + 0.02 * w, -0.35 + 0.95 * w, 0.95]; aim(B.upperarm_r, B.lowerarm_r, d); aim(B.lowerarm_r, B.hand_r, e); aim(B.hand_r, B.middle_01_r, e); continue; }
    if (false as boolean) { aim(B.upperarm_l, B.lowerarm_l, [0.85, 0.42, -0.25]); aim(B.lowerarm_l, B.hand_l, [0.85, 0.5, -0.3]); aim(B.hand_l, B.middle_01_l, [0.85, 0.5, -0.3]); continue; }
    aim(B[`upperarm_${s}`], B[`lowerarm_${s}`], [sd * out, -C(up), S(up)]); aim(B[`lowerarm_${s}`], B[`hand_${s}`], [-sd * (run ? 0.25 : 0.05), -C(up + el), S(up + el)]); aim(B[`hand_${s}`], B[`middle_01_${s}`], [-sd * 0.1, -C(up + el), S(up + el)]);
  }
  root.updateMatrixWorld(true);
  const pos: number[] = [], part: number[] = [], idx: number[] = [], v = new THREE.Vector3(); let lo = 1e9;
  g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; const n = (m.material as THREE.Material).name.split(".")[0]; if (!["body", "shirt", "hair"].includes(n)) return; if (n === "hair" && (model === "woman" || model === "girl")) return;
    m.skeleton?.update(); const a = m.geometry.attributes.position, b0 = pos.length / 3; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const y0 = a.getY(i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z); lo = Math.min(lo, v.y); part.push(n === "body" ? 0 : n === "hair" ? 3 : y0 > 0.93 ? 1 : 2); }
    const ix = m.geometry.index!; for (let i = 0; i < ix.count; i++) idx.push(b0 + ix.getX(i)); });
  const loft = (rings: { c: V; a: number; b: number }[], id: number, cap = false) => { const n = 20, b0 = pos.length / 3; rings.forEach((r) => { for (let i = 0; i < n; i++) { const w = i / n * 2 * Math.PI, fo = 1 + 0.05 * S(w * 7); pos.push(r.c[0] + r.a * C(w) * fo, r.c[1], r.c[2] + r.b * S(w) * fo); part.push(id); } }); for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = b0 + j * n + i, b = b0 + j * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); } if (cap) { for (let i = 1; i < n - 1; i++) idx.push(b0, b0 + i + 1, b0 + i); } };
  if (SKIRT[model] && !sit && pose !== "crouch") { const pl = P(B.thigh_l), pr = P(B.thigh_r), kl = P(B.calf_l), kr = P(B.calf_r), fl = P(B.foot_l), fr = P(B.foot_r), at = (h: number, L: boolean) => { const [a, b, c] = L ? [pl, kl, fl] : [pr, kr, fr]; return h < 1 ? a.clone().lerp(b, h) : b.clone().lerp(c, h - 1); };
    loft([-0.25, 0, 0.4, 0.8, 1.1, 1.4, model === "girl" ? 1.5 : 1.72].map((h) => { const l = at(Math.max(0, h), true), r = at(Math.max(0, h), false), c = l.clone().add(r).multiplyScalar(0.5); return { c: [c.x, c.y + (h < 0 ? 0.17 : 0), c.z] as V, a: (h < 0 ? 0.165 : 0.2) + 0.012 * h, b: Math.abs(l.z - r.z) / 2 + (h < 0 ? 0.125 : 0.155) }; }), 2); }
  if (model === "woman" || model === "girl") { const hd = P(B.head), nk = P(B.neck_01), q = B.head.getWorldQuaternion(new THREE.Quaternion()); void q; const z = kid ? 1.22 : 1, y = hd.y;
    loft([{ c: [hd.x, y + 0.205 * z, hd.z + 0.0], a: 0.02, b: 0.02 }, { c: [hd.x, y + 0.19 * z, hd.z + 0.005], a: 0.062 * z, b: 0.07 * z }, { c: [hd.x, y + 0.13 * z, hd.z + 0.01], a: 0.093 * z, b: 0.11 * z }, { c: [hd.x, y + 0.05 * z, hd.z - 0.005], a: 0.1 * z, b: 0.112 * z }, { c: [hd.x, y - 0.03, hd.z - 0.012], a: 0.09 * z, b: 0.092 * z }, { c: [nk.x, nk.y + 0.02, nk.z + 0.005], a: 0.115, b: 0.1 }, { c: [nk.x, nk.y - 0.09, nk.z - 0.01], a: 0.2, b: 0.135 }, { c: [nk.x, nk.y - 0.24, nk.z - 0.02], a: 0.215, b: 0.16 }], 4, true); }
  const lift = run ? 0.05 * (0.5 + 0.5 * C(2 * f)) : 0; for (let i = 1; i < pos.length; i += 3) pos[i] += lift - lo;
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("aP", new THREE.Float32BufferAttribute(part, 1)); o.setIndex(idx); o.computeVertexNormals(); cache.set(key, o); return o;
};
const TOP = ["#c9483a", "#e8e2d2", "#2f6f8f", "#d99a2b", "#3f7d58", "#8a4d86", "#d9774a", "#4d5f9a", "#b8c7cc", "#a33b52"], LOW = ["#34383f", "#5b4634", "#27435a", "#6e2f3c", "#4a5a3a", "#3c3350"], SC = ["#e9dfcb", "#cf8f9a", "#7fb0b5", "#e0b860", "#9a7fb5", "#f0f0ea"];
const OHAIR = ["#17110d", "#1d1510", "#3a332c"], OTOP = ["#6b4a34", "#a08a66", "#4b4a44", "#7a5a48", "#c0ae8a"], OLOW = ["#4a3524", "#5b3b34", "#3a3a36"];
const mat = () => { const m = new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aP; attribute vec3 iT, iL, iS; varying vec3 vC;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvC = aP < 0.5 ? vec3(0.56, 0.37, 0.26) : aP < 1.5 ? iT : aP < 2.5 ? iL : aP < 3.5 ? vec3(0.06, 0.05, 0.045) : iS;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vC;").replace("#include <color_fragment>", "diffuseColor.rgb = vC;"); }; return m; };
export const Folk = ({ people, old = false }: { people: Person[]; old?: boolean }) => {
  const st = useMemo(() => ({ g: new THREE.Group(), M: new Map<string, THREE.InstancedMesh>(), mat: mat() }), []);
  const by = new Map<string, Person[]>();
  people.forEach((p) => { const go = p.pose === "run" || p.pose === "walk", k = p.pose === "tell" ? Math.round(Math.max(0, Math.min(1, p.ph)) * (STEPS - 1)) : go ? ((Math.floor(p.ph * STEPS) % STEPS) + STEPS) % STEPS : 0, key = `${p.m}|${p.pose}|${k}`; by.set(key, [...(by.get(key) ?? []), p]); });
  st.M.forEach((m) => { m.count = 0; m.visible = false; });
  const T = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  by.forEach((L, key) => { let m = st.M.get(key); if (!m) { const [a, b, k] = key.split("|"), g = new THREE.BufferGeometry().copy(bake(a as Model, b as Pose, +k)); for (const n of ["iT", "iL", "iS"]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(60 * 3), 3)); m = new THREE.InstancedMesh(g, st.mat, 60); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; st.M.set(key, m); st.g.add(m); }
    m.count = Math.min(60, L.length); m.visible = true;
    L.slice(0, 60).forEach((p, i) => { const s = (p.s ?? 1) * SIZE[p.m] * (0.95 + 0.1 * h2(p.c, 3)); q.setFromAxisAngle(Y, p.yaw); T.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(s, s, s)); m!.setMatrixAt(i, T);
      const pick = (A: string[], n: number) => A[Math.floor(h2(p.c, n) * A.length) % A.length], set = (n: string, v: string) => { c.set(v); (m!.geometry.attributes[n] as THREE.BufferAttribute).setXYZ(i, c.r, c.g, c.b); }; set("iT", pick(old ? OTOP : TOP, 11)); set("iL", pick(old ? OLOW : LOW, 12)); set("iS", pick(old ? OHAIR : SC, 13)); });
    m.instanceMatrix.needsUpdate = true; for (const n of ["iT", "iL", "iS"]) m.geometry.attributes[n].needsUpdate = true; });
  return <primitive object={st.g} />;
};
void React;
