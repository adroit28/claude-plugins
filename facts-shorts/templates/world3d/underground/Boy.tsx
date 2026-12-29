// A calm, clothed child of about 11 (MakeHuman, no real person's likeness). Everything is given from the FLOOR he sits on, in his own frame (he faces +z).
import * as THREE from "three";
import { useMemo } from "react";
import { Arms, Human, Legs, Tube } from "..";
import { RB } from "./Site";
import { V3 } from "./Shaft";
export type BoyP = { t: number; at: V3; face?: number; mode?: "sit" | "squat" | "stand"; hands?: { L: V3; R: V3 }; pitch?: number; yaw?: number; lean?: number; curl?: number; bend?: number; palm?: number; tint?: string };
const MODE: Record<string, { drop: number; legs?: Legs }> = { sit: { drop: 0.6, legs: { L: [2.0, 2.1, 0.12], R: [1.9, 2.0, 0.16] } }, squat: { drop: 0.5, legs: { L: [2.05, 2.45, 0.42], R: [2.05, 2.45, 0.42] } }, stand: { drop: 0 } };
export const Boy = ({ t, at, face = 0, mode = "sit", hands, pitch = 0, yaw = 0, lean = 0, curl = 0.3, bend = 0.75, palm = 0, tint = "#fff0d8" }: BoyP) => { const { drop, legs } = MODE[mode], up = (p: V3): V3 => [p[0], p[1] + drop, p[2]];
  const arms: Arms | undefined = hands && { L: [up([-0.42, 0.25, -0.05]), up(hands.L)], R: [up([0.42, 0.25, -0.05]), up(hands.R)], curl, bend, palm };
  return <group position={[at[0], at[1] - drop, at[2]]} rotation={[0, face, 0]}><Human kind="boy" feet t={t} ph={2} arms={arms} legs={legs} pitch={pitch} yaw={yaw} lean={lean} tint={tint} skin="#f6d6bd" /></group>; };
// carried out: lying on a stretcher under a blanket, awake. at = middle of the stretcher; his head points to +x
export const Stretcher = ({ t, at }: { t: number; at: V3 }) => { const q = useMemo(() => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0))), []);
  const g = useMemo(() => { const p = new THREE.PlaneGeometry(1.08, 0.78, 60, 50), P = p.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getY(i), u = Math.min(1, Math.abs(z) / 0.36), body = 0.17 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(z) / 0.27, 2.4) || 0)); P.setXYZ(i, x, Math.max(0.03, body * (0.75 + 0.25 * Math.min(1, (x + 0.54) * 2.4))) + 0.007 * Math.sin(x * 23 + z * 9) + 0.006 * Math.sin(z * 31 - x * 8) - 0.05 * Math.max(0, u - 0.85), z); } p.computeVertexNormals(); return p; }, []);
  return <group position={at}><group position={[-0.68, 0.1, 0]} quaternion={q}><Human kind="boy" feet t={t} ph={2} lean={0.6} pitch={0.05} yaw={0.98} arms={{ L: [[-0.34, 0.82, 0.05], [-0.08, 0.8, 0.12]], R: [[0.34, 0.82, 0.05], [0.09, 0.73, 0.12]], curl: 0.35, bend: 0.8 }} tint="#fff0d8" skin="#f6d6bd" /></group>
    <mesh geometry={g} position={[-0.2, 0.05, 0]} castShadow receiveShadow><meshStandardMaterial color="#b9c6cf" roughness={0.95} side={THREE.DoubleSide} /></mesh>
    <RB p={[0, 0, 0]} s={[1.75, 0.05, 0.62]} c="#d9772e" ro={0.85} /><RB p={[0.42, 0.17, 0]} rot={[0, 0, 0.5]} s={[0.5, 0.15, 0.46]} c="#e9e6dc" r={0.04} ro={0.95} />{[-0.3, 0.3].map((z) => <Tube key={z} a={[-1.2, 0.01, z]} b={[1.2, 0.01, z]} r={0.02} c="#c3c9ce" />)}</group>; };
