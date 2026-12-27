import * as THREE from "three";
import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Cam, camPose, ll, NEAR, GLOBE_UP, W, H } from "./geo";
import { applyLook, EarthLook, useEarthMaterial } from "./Earth";
import { clamp01 } from "./sea";
THREE.ColorManagement.enabled = false;

const CamRig = ({ c }: { c: Cam }) => { const { camera } = useThree(), p = camPose(c), pc = camera as THREE.PerspectiveCamera;
  pc.fov = p.fov; pc.near = NEAR(c); pc.far = 100; pc.aspect = W / H; pc.position.copy(p.pos); pc.up.copy(p.up); pc.lookAt(p.target); pc.setViewOffset(W, H, 0, GLOBE_UP, W, H); pc.updateProjectionMatrix(); return null; };

const Atmosphere = ({ cam, amt }: { cam: THREE.Vector3; amt: number }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { uCam: { value: new THREE.Vector3() }, uAmt: { value: 1 } },
    vertexShader: `varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uCam; uniform float uAmt; varying vec3 vW; void main(){ vec3 d = normalize(vW - uCam); float t = -dot(uCam, d); float h = length(uCam + d * t); float g = h > 1.0 ? exp(-(h - 1.0) / 0.018) : 0.9; gl_FragColor = vec4(vec3(0.38, 0.62, 1.0) * g * 0.9 * uAmt, 1.0); }` }), []);
  mat.uniforms.uCam.value.copy(cam); mat.uniforms.uAmt.value = amt;
  return <mesh material={mat}><sphereGeometry args={[1.08, 128, 64]} /></mesh>;
};

// a cyclone lying on the globe: spiral cloud arms round a dark eye (south of the equator it turns the other way)
const cycFrag = `uniform float uT, uA, uS; varying vec2 vU;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * noise(p); p *= 2.05; a *= 0.5; } return s; }
void main(){ vec2 q = (vU - 0.5) * 2.0; q.x *= uS; float r = length(q), a = atan(q.y, q.x) + uT * 1.3;
  float sp = a + log(r + 0.05) * 1.9; vec2 sq = vec2(cos(sp), sin(sp)) * (0.8 + r * 2.2);
  float n = fbm(sq * 2.4 + 7.0), arms = 0.5 + 0.5 * sin(sp * 2.0 + n * 3.0);
  float c = smoothstep(0.30, 0.75, n * 0.75 + arms * 0.5 - 0.08 + 0.42 * exp(-r * 3.2)) * smoothstep(1.0, 0.35, r);
  float eye = smoothstep(0.035, 0.085, r); vec3 col = mix(vec3(0.62, 0.70, 0.80), vec3(1.0), clamp(n * 0.9 + 0.35 * arms, 0.0, 1.0));
  col = mix(vec3(0.05, 0.10, 0.18), col, eye); gl_FragColor = vec4(col, uA * max(c, (1.0 - eye) * 0.85)); }`;
export const Cyclone = ({ lat, lon, r, a, t }: { lat: number; lon: number; r: number; a: number; t: number }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: 1 }, uS: { value: 1 } }, vertexShader: `varying vec2 vU; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vec3 p = normalize(w.xyz) * 1.006; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, fragmentShader: cycFrag }), []);
  if (a <= 0.002) return null;
  m.uniforms.uT.value = t; m.uniforms.uA.value = a; m.uniforms.uS.value = lat < 0 ? -1 : 1;
  const p = ll(lat, lon), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), p);
  return <mesh position={p} quaternion={q} material={m} renderOrder={4}><planeGeometry args={[r * 2, r * 2, 12, 12]} /></mesh>;
};
// a glowing ring on the map. amt 0..1, r = radius (Earth radii, 0.10 = a sea), arc 0..1 = part of the ring lit, heat 0 = amber, 1 = red. At most 5.
export type Spot = { lat: number; lon: number; amt: number; r?: number; arc?: number; heat?: number };
export type EarthTex = { map: THREE.Texture; ids: THREE.Texture; height: THREE.Texture; dist: THREE.Texture; coast: THREE.Texture };
export type Storm = { lat: number; lon: number; r?: number; a: number };
export const GlobeWorld = ({ tex, cam, t, spots = [], storms = [], look = {}, children }: { tex: EarthTex; cam: Cam; t: number; spots?: Spot[]; storms?: Storm[]; look?: Partial<EarthLook>; children?: React.ReactNode }) => {
  const far = useMemo(() => new THREE.Vector3(5, 5, 5), []);
  const mat = useEarthMaterial(tex, far, far), p = camPose(cam), dir = p.pos.clone().normalize();
  const light = dir.clone().add(p.up.clone().multiplyScalar(0.45)).add(new THREE.Vector3().crossVectors(p.up, dir).multiplyScalar(-0.75)).normalize();
  const all = Array.from({ length: 5 }, (_, i) => { const q = spots[i]; return { c: ll(q?.lat ?? 0, q?.lon ?? 0), p: [q?.amt ?? 0, q?.r ?? 0.1, q?.arc ?? 1, q?.heat ?? 0] as [number, number, number, number] }; });
  applyLook(mat, { latA: 0, latB: 0, lineOn: 0, guide: 0, guideEnd: 0, head: 0, hi: [], haze: 0.4 * clamp01((1.3 - cam.dist) / 0.6), hazeD: cam.dist, cl: t, light, camPos: p.pos, time: t, ...look, spots: all });
  return <>
    <CamRig c={cam} />
    <mesh material={mat}><sphereGeometry args={[1, 768, 384]} /></mesh>
    {storms.map((s, i) => <Cyclone key={i} lat={s.lat} lon={s.lon} r={s.r ?? 0.08} a={s.a} t={t + i} />)}
    <Atmosphere cam={p.pos} amt={clamp01((cam.dist - 0.06) / 0.12)} />
    {children}
  </>;
};
