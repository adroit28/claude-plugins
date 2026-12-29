// Realistic men: MakeHuman models (CC0) made once in Blender, posed here. Same frame as before: y = 0 at the shoulders,
// facing +z, arms given as [elbow hint, wrist target]. Pure function of the props.
import * as THREE from "three";
import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
export type V3 = [number, number, number];
export type Arms = { L: [V3, V3]; R: [V3, V3]; curl?: number; bend?: number; palm?: number };
export type Kind = "man" | "young" | "elder" | "fisher" | "boy";
const SPEC: Record<Kind, { hair: string; brow: string; shirt?: string }> = { man: { hair: "short04", brow: "001" }, young: { hair: "short02", brow: "006", shirt: "06" }, elder: { hair: "short01", brow: "009", shirt: "01" }, fisher: { hair: "short04", brow: "011", shirt: "03" }, boy: { hair: "short02", brow: "006", shirt: "03" } };
type Kit = Record<Kind, { scene: THREE.Object3D; tex: Record<string, THREE.Texture> }>;
let KIT: Kit | null = null; export const kits = () => KIT;
const tex = async (f: string) => { const t = await new THREE.TextureLoader().loadAsync(staticFile(`people/${f}`)); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.anisotropy = 8; return t; };
export const useHumans = () => {
  const [k, setK] = useState<Kit | null>(KIT); const [h] = useState(() => delayRender("humans", { timeoutInMilliseconds: 120000 }));
  useEffect(() => { (async () => { if (!KIT) { const o = {} as Kit;
    for (const n of Object.keys(SPEC) as Kind[]) { const s = SPEC[n]; const [g, body, hair, brows, lashes, eyes, shirt] = await Promise.all([new GLTFLoader().loadAsync(staticFile(`people/${n}.glb`)), tex(`skin_${n}.jpg`), tex(`${s.hair}_diffuse.png`), tex(`eyebrow${s.brow}.png`), tex("lashes.png"), tex("eye.png"), s.shirt ? tex(`shirt${s.shirt}.png`) : null]);
      o[n] = { scene: g.scene, tex: { body, hair, brows, lashes, eyes, ...(shirt ? { shirt } : {}) } }; }
    KIT = o; } setK(KIT); continueRender(h); })().catch((e) => { throw e; }); }, [h]);
  return k;
};
const v = (a: V3) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
const pos = (b: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
const turn = (b: THREE.Object3D, q: THREE.Quaternion) => { const p = b.parent!.getWorldQuaternion(Q()); b.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p)); b.updateMatrixWorld(true); };
const aim = (b: THREE.Object3D, c: THREE.Object3D, to: THREE.Vector3) => { const o = pos(b); turn(b, Q().setFromUnitVectors(pos(c).sub(o).normalize(), to.clone().sub(o).normalize())); };
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), rot = (a: THREE.Vector3, r: number) => Q().setFromAxisAngle(a, r);
export type HumanP = { kind: Kind; t: number; ph?: number; tint?: string; skin?: string; pitch?: number; yaw?: number; tilt?: number; lean?: number; arms?: Arms; sink?: number; feet?: boolean; legs?: Legs; helmet?: string; lamp?: boolean };
// legs: [hip flex, knee flex, splay] in radians, hip forward and knee back are positive. Sitting = [1.5, 1.5], squat = [2.1, 2.3]
export type Leg = [number, number, number?]; export type Legs = { L: Leg; R: Leg };
const helm = (c: string, lamp: boolean) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.38 }), dome = new THREE.Mesh(new THREE.SphereGeometry(0.128, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), m), brim = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.148, 0.014, 32), m); dome.scale.set(0.95, 1, 1.12); brim.scale.set(0.95, 1, 1.18); brim.position.z = 0.012; g.add(dome, brim);
  if (lamp) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), new THREE.MeshBasicMaterial({ color: "#fffbe8" })); l.position.set(0, 0.05, 0.142); g.add(l); } g.traverse((x) => { x.castShadow = true; }); return g; };
export const Human = ({ kind, t, ph = 0, tint, skin = "#ffffff", pitch = 0, yaw = 0, tilt = 0, lean = 0, arms, sink = 0, feet = false, legs, helmet, lamp = false }: HumanP) => {
  const kit = KIT; if (!kit) throw new Error('Human: load the men first. In the scene: const men = useHumans(); if (!men) return null;');
  if (feet && kind === "man") throw new Error('Human: kind "man" has no trousers, only for a man in the water. Standing: young, elder, fisher');
  const o = useMemo(() => { if (!kit) return null; const { scene, tex: T } = kit[kind], g = clone(scene) as THREE.Object3D, root = new THREE.Group(), B: Record<string, THREE.Object3D> = {}, rest: [THREE.Object3D, THREE.Quaternion][] = [];
    root.add(g); g.traverse((x) => { if ((x as THREE.Bone).isBone) { B[x.name] = x; rest.push([x, x.quaternion.clone()]); }
      const m = x as THREE.Mesh; if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; const n = (m.material as THREE.Material).name.split(".")[0];
      const map = T[n] ?? T.body; m.material = n === "body" ? new THREE.MeshStandardMaterial({ map, color: skin, roughness: 0.46 }) : n === "eyes" ? new THREE.MeshStandardMaterial({ map, roughness: 0.12, color: "#d8d2cc" })
        : n === "shirt" ? new THREE.MeshStandardMaterial({ map, color: tint ?? "#ffffff", roughness: 0.62, side: THREE.DoubleSide }) : n === "hair" ? new THREE.MeshStandardMaterial({ map, color: kind === "young" ? "#5a5350" : kind === "elder" ? "#a8a4a0" : "#8a8684", alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.42 })
        : new THREE.MeshStandardMaterial({ map, color: "#4a403a", alphaTest: 0.12, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.8 }); if (n === "body") m.renderOrder = 1; if (n === "brows" || n === "lashes") m.renderOrder = 2; });
    root.updateMatrixWorld(true); const sh = pos(B.upperarm_l).add(pos(B.upperarm_r)).multiplyScalar(0.5); if (!feet) g.position.set(-sh.x, -sh.y, -sh.z);
    const hat = helmet ? helm(helmet, lamp) : null; if (hat) root.add(hat); root.updateMatrixWorld(true); const hq0 = B.head.getWorldQuaternion(Q()).invert();
    return { root, g, B, rest, hat, hq0, y0: g.position.y }; }, [kit, kind, tint, skin, feet, helmet, lamp]);
  if (!o) return null;
  const S = Math.sin, { root, B } = o, par = root.parent; root.parent = null; o.rest.forEach(([b, q]) => b.quaternion.copy(q));
  o.g.position.y = o.y0 + (feet ? 0 : 0.016 * S(t * 1.5 + ph * 2) - sink); root.updateMatrixWorld(true);
  turn(B.spine_01, rot(X, lean + 0.015 * S(t * 2 + ph)).multiply(rot(Z, 0.035 * S(t * 0.9 + ph * 1.7))));
  if (legs) for (const s of ["l", "r"] as const) { const [h, kn, sp = 0] = legs[s === "l" ? "R" : "L"], sg = s === "l" ? 1 : -1; turn(B[`thigh_${s}`], rot(X, -h)); turn(B[`thigh_${s}`], rot(Y, sp * sg)); turn(B[`calf_${s}`], rot(X.clone().applyAxisAngle(Y, sp * sg), kn)); turn(B[`foot_${s}`], rot(X.clone().applyAxisAngle(Y, sp * sg), h - kn)); }
  const p = pitch + 0.05 * S(t * 0.8 + ph), y = yaw + 0.09 * S(t * 0.55 + ph * 3), hq = (k: number) => rot(Y, y * k).multiply(rot(X, p * k)).multiply(rot(Z, tilt * k));
  turn(B.neck_01, hq(0.45)); turn(B.head, hq(0.55));
  for (const s of ["l", "r"] as const) { const sd = s === "l" ? 1 : -1, U = B[`upperarm_${s}`], F = B[`lowerarm_${s}`], H = B[`hand_${s}`], M = B[`middle_01_${s}`];
    const [hint, wr] = arms ? arms[s === "l" ? "R" : "L"] : [[sd * 0.5, -0.3 + pos(U).y, -0.1] as V3, [sd * 0.27, -0.5 + pos(U).y, 0.08] as V3];
    // curl the fingers first, round the hinge given by the palm in the rest pose
    const side = pos(B[`index_01_${s}`]).sub(pos(B[`pinky_01_${s}`])).normalize(), fw = pos(M).sub(pos(H)).normalize(), palm = side.clone().cross(fw).multiplyScalar(sd).normalize(); if (palm.y > 0) palm.negate();
    const hinge = fw.clone().cross(palm).normalize(), curl = arms?.curl ?? 0.6;
    for (const f of ["index", "middle", "ring", "pinky"]) for (const k of [1, 2, 3]) turn(B[`${f}_0${k}_${s}`], rot(hinge, curl * (k === 1 ? 0.8 : 1)));
    turn(B[`thumb_02_${s}`], rot(hinge, curl * 0.5));
    const a = pos(U), l1 = a.distanceTo(pos(F)), l2 = pos(F).distanceTo(pos(H)), dv = v(wr).sub(a), d = Math.min(dv.length(), (l1 + l2) * 0.995); dv.normalize();
    const u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)), pole = v(hint).sub(a); pole.addScaledVector(dv, -pole.dot(dv)).normalize();
    aim(U, F, a.clone().addScaledVector(dv, u).addScaledVector(pole, h)); aim(F, H, a.clone().addScaledVector(dv, d));
    // palm down, then bend the hand over whatever it holds
    const f2 = pos(M).sub(pos(H)).normalize(), s2 = pos(B[`index_01_${s}`]).sub(pos(B[`pinky_01_${s}`])).normalize(); let n2 = s2.clone().cross(f2).normalize(); if (palm.dot(side.clone().cross(fw)) < 0) n2.negate();
    const want = Y.clone().negate().addScaledVector(f2, f2.y).normalize(), ang = Math.atan2(n2.clone().cross(want).dot(f2), n2.dot(want)) + sd * Math.PI * 0.85 * (arms?.palm ?? 0);
    if (arms) { turn(F, rot(f2, ang * 0.45)); turn(H, rot(f2, ang * 0.55)); turn(H, rot(f2.clone().cross(Y.clone().negate()).normalize(), arms.bend ?? 0.45)); }
  }
  if (o.hat) { const q = B.head.getWorldQuaternion(Q()).multiply(o.hq0), sc = kind === "boy" ? 0.9 : 1; o.hat.quaternion.copy(q); o.hat.position.copy(pos(B.head)).add(new THREE.Vector3(0, 0.105 * sc, 0.022).applyQuaternion(q)); }
  root.parent = par; root.updateMatrixWorld(true);
  return <primitive object={root} />;
};
