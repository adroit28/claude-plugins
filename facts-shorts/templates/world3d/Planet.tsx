// The globe with a dip or bulge in its surface, and a cut through the Earth: mantle, core, hot rock, a sinking sea floor.
// From gravity-hole v1 (27 Dec 2026). Guide: references/world3d.md, example: example-planet.tsx.
import * as THREE from "three";
import { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { applyLook, RIM, SHAPE_GLSL, useEarthMaterial } from "./Earth";
import { Cam, camPose, GLOBE_UP, H, ll, NEAR, W } from "./geo";
import type { WorldTex } from "./World";
THREE.ColorManagement.enabled = false;

export const DIP = { lat: 4.7, lon: 78.8 }, BUMP = { lat: -4, lon: 146 }, DEEP = 0.13;   // true depth is 0.0000166 radii: drawn about 8,000 times deeper
export type Place = { lat: number; lon: number };
export type Planet = {
  at?: Place; high?: Place; depth?: number;                                                    // centre of the dip and of the cut (default: south of India), of the bulge, depth in Earth radii at dent 1
  dent: number; bump?: number; grid?: number; rim?: number; cloud?: number; tint?: number; shell?: number;
  flow?: { a: number; c: "dip" | "bump"; r?: number }; ind?: { a: number; k: number };     // k 0 = India at home, 1 = laid over the dip
  pal?: number; shift?: number; teth?: { a: number; lat: [number, number] };                 // ancient map; shift = degrees India still has to travel
  cut?: number; rock?: number; rise?: number; slab?: number; slabOff?: number;                // cut 1 = open; rise = how far the hot rock has come up; slab = sunk length
};
const CamRig = ({ c }: { c: Cam }) => { const { camera } = useThree(), p = camPose(c), pc = camera as THREE.PerspectiveCamera;
  pc.fov = p.fov; pc.near = NEAR(c); pc.far = 100; pc.aspect = W / H; pc.position.copy(p.pos); pc.up.copy(p.up); pc.lookAt(p.target); pc.setViewOffset(W, H, 0, GLOBE_UP, W, H); pc.updateProjectionMatrix(); return null; };

const vsh = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const airF = `uniform vec3 uCam; varying vec3 vW; void main(){ vec3 d = normalize(vW - uCam); float t = -dot(uCam, d); float h = length(uCam + d * t); float g = h > 1.0 ? exp(-(h - 1.0) / 0.018) : exp(-(1.0 - h) / 0.03); gl_FragColor = vec4(vec3(0.38, 0.62, 1.0) * g * 0.9, g * 0.9); }`;
// the average sea level: a thin sheet of light left where the water used to be
const shellF = `${SHAPE_GLSL} uniform float uA, uT; uniform vec3 uE, uCutN; uniform float uCutOn; varying vec3 vW; void main(){ if (uCutOn > 0.5 && dot(vW, uCutN) > 0.0) discard; vec3 P = normalize(vW); float d = length(P - uDentC); if (dot(P, uDentC) < 0.0) discard; vec3 e2 = normalize(cross(uDentC, uE));
  vec2 g = vec2(asin(dot(P, uE)), asin(dot(P, e2))) / 0.0393; vec2 q = abs(fract(g - 0.5) - 0.5) / fwidth(g); float ln = 1.0 - smoothstep(0.5, 1.8, min(q.x, q.y));
  float m = smoothstep(0.40, 0.20, d); gl_FragColor = vec4(mix(vec3(0.75, 0.95, 1.0), vec3(1.0), ln), uA * m * (0.05 + 0.5 * smoothstep(0.008, 0.0, abs(d - 0.30)))); }`;

const faceF = /* glsl */ `
${SHAPE_GLSL}
uniform sampler2D uCoast; uniform vec3 uU, uR; uniform float uTime, uPal, uPalA, uRock, uRise, uSlab, uSlabOff, uA;
varying vec2 vQ;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * noise(p); p = mat2(0.8,0.6,-0.6,0.8) * p * 2.03; a *= 0.5; } return s; }
vec2 vor(vec2 p){ vec2 n = floor(p), f = fract(p); float a = 9.0, b = 9.0, id = 0.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = vec2(float(i), float(j)), o = vec2(hash(n + g), hash(n + g + 17.0)); float d = length(g + o - f); if (d < a) { b = a; a = d; id = hash(n + g + 5.0); } else if (d < b) b = d; } return vec2(b - a, id); }
vec2 bez(vec2 q, vec2 a, vec2 b, vec2 c, float s0, float s1){ float best = 9.0, at = 0.0; for (int i = 0; i <= 36; i++){ float s = mix(s0, s1, float(i) / 36.0); vec2 p = mix(mix(a, b, s), mix(b, c, s), s); float d = length(q - p); if (d < best) { best = d; at = s; } } return vec2(best, at); }
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
void main(){
  vec2 q = vQ; float r = length(q), phi = atan(q.x, q.y); vec3 D = normalize(uU * cos(phi) + uR * sin(phi));
  float surf = 1.0 + disp(D), dep = surf - r; float aa = fwidth(r) * 1.2; if (dep < 0.0) discard;
  // rock of the mantle: dark, layered, slowly creeping
  float n = fbm(vec2(phi * 7.0, r * 15.0) + vec2(uTime * 0.03, 0.0)), n2 = fbm(q * 34.0);
  float lay = fbm(vec2(phi * 2.6 + 2.0, r * 34.0 + 1.6 * n));
  vec3 up = vec3(0.36, 0.22, 0.19), lo = vec3(0.19, 0.105, 0.12);
  vec3 col = mix(lo, up, smoothstep(0.56, 0.95, r)) * (0.62 + 0.52 * lay + 0.32 * n2);
  col *= 1.0 - 0.28 * smoothstep(0.012, 0.0, abs(r - 0.896 + 0.006 * n)); // the 660 km boundary
  float core = smoothstep(0.546 + aa, 0.546 - aa, r); vec3 cc = mix(vec3(0.40, 0.19, 0.09), vec3(0.72, 0.46, 0.22), smoothstep(0.5, 0.1, r)) * (0.8 + 0.35 * fbm(q * 7.0 + vec2(uTime * 0.12, 0.0)));
  col = mix(col, cc, core * 0.9); col += vec3(0.55, 0.22, 0.05) * exp(-abs(r - 0.546) / 0.012) * 0.35;
  // light hot rock: a foot at the edge of the core, a stem, a wide head under the dip
  float rs = 0.02 * (fbm(q * 9.0 + vec2(0.0, -uTime * 0.18)) - 0.5) * 4.0;
  vec2 foot = vec2(-0.36, 0.44); float hy = mix(0.52, 0.795, uRise), hx = mix(-0.30, 0.0, uRise);
  vec2 st = bez(q, foot, mix(foot, vec2(-0.27, 0.70), uRise), vec2(hx, hy), 0.0, 1.0);
  vec2 hq = (q - vec2(hx, hy)); hq.y += 0.32 * hq.x * hq.x; float hd = (length(hq / vec2(mix(0.08, 0.31, uRise), mix(0.05, 0.075, uRise))) - 1.0) * mix(0.05, 0.075, uRise);
  float f = smin(smin(st.x - mix(0.05, 0.036, st.y), hd, 0.07), length((q - foot) / vec2(1.5, 0.75)) - 0.075, 0.06) + rs; f = max(f, 0.552 - r);
  vec2 v = vor(q * 26.0 + vec2(0.0, -uTime * 0.10) + 0.6 * n2); float cr = smoothstep(0.10, 0.02, v.x);
  vec3 hot = mix(vec3(0.70, 0.36, 0.22), vec3(0.93, 0.64, 0.42), 0.5 * v.y + 0.55 * n2) * (0.88 + 0.12 * sin(uTime * 2.2)); hot *= 0.72 + 0.62 * fbm(q * 60.0 + v.y * 9.0); hot = mix(hot, vec3(0.42, 0.20, 0.13), cr * 0.55); hot += vec3(0.30, 0.17, 0.07) * smoothstep(-0.014, 0.0, f);
  col = mix(col, vec3(1.0, 0.45, 0.14), uRock * 0.42 * exp(-max(f, 0.0) / 0.035) * step(0.0, f)); col = mix(col, hot, uRock * smoothstep(aa, -aa, f));
  // the old sea floor: a cold slab going down under Asia
  float latD = phi * 57.29578 + 4.7;
  if (uPal > 0.001) {
    vec2 b = bez(q, vec2(0.40, 0.905), vec2(0.38, 0.70), vec2(0.06, 0.585), uSlabOff, max(uSlab, uSlabOff + 0.001));
    float w = 0.024, m = smoothstep(w + aa, w - aa, b.x) * step(0.005, uSlab) * step(0.55, r); vec3 sc = mix(vec3(0.36, 0.55, 0.66), vec3(0.58, 0.76, 0.84), step(0.5, fract(b.y * 16.0 - uSlab * 9.0))) * (0.75 + 0.4 * n2);
    col = mix(col, vec3(0.10, 0.16, 0.22), uPal * 0.5 * exp(-max(b.x - w, 0.0) / 0.02) * step(0.005, uSlab)); col = mix(col, sc, m * uPal);
  }
  // skin: crust and sea (real coast on this cut, or the ancient one)
  vec2 uv = vec2(fract(atan(D.z, -D.x) / 6.2831853), asin(clamp(D.y, -1.0, 1.0)) / 3.14159265 + 0.5);
  float land = smoothstep(-0.3, 0.3, (textureLod(uCoast, uv, 0.0).r * 255.0 - 128.0) / 8.0), pd = degrees(uPalA);
  float ind = smoothstep(7.8 - pd, 8.4 - pd, latD) * smoothstep(33.6 - pd, 33.0 - pd, latD), asia = smoothstep(29.0, 29.6, latD); land = mix(land, max(ind, asia), uPal);
  float thick = mix(0.028, 0.040, land); vec3 crust = mix(vec3(0.30, 0.34, 0.38), vec3(0.62, 0.50, 0.34), land) * (0.75 + 0.5 * n2);
  if (uPal > 0.001) { float fl = smoothstep(33.0 - pd, 33.6 - pd, latD) * (1.0 - asia); crust = mix(crust, mix(vec3(0.36, 0.55, 0.66), vec3(0.58, 0.76, 0.84), step(0.5, fract(latD * 0.28 - uSlab * 9.0))), fl * uPal); }
  col = mix(crust, col, smoothstep(thick - aa, thick + aa, dep));
  col = mix(mix(vec3(0.05, 0.36, 0.60), vec3(0.20, 0.66, 0.86), smoothstep(0.014, 0.0, dep)), col, max(land, smoothstep(0.014 - aa, 0.014 + aa, dep)));
  col += vec3(0.5, 0.8, 1.0) * smoothstep(0.0045, 0.0, dep) * 0.5;
  gl_FragColor = vec4(col, uA);
}`;

export const PlanetShot = ({ tex, cam, t, p, opacity = 1 }: { tex: WorldTex | null; cam: Cam; t: number; p: Planet; opacity?: number }) => !tex?.earth || opacity <= 0.001 ? null :
  <div style={{ position: "absolute", inset: 0, opacity }}><ThreeCanvas width={W} height={H} gl={{ antialias: true, alpha: true }} style={{ position: "absolute" }}><Inside tex={tex} cam={cam} t={t} p={p} /></ThreeCanvas></div>;

const Inside = ({ tex, cam, t, p }: { tex: WorldTex; cam: Cam; t: number; p: Planet }) => {
  const E = tex.earth!, far = useMemo(() => new THREE.Vector3(5, 5, 5), []), mat = useEarthMaterial(E, far, far), u = mat.uniforms, c = camPose(cam), dir = c.pos.clone().normalize();
  // the cut faces the camera's heading, always through the deepest point
  const A = p.at ?? DIP, HI = p.high ?? BUMP, dp = p.depth ?? DEEP, U = ll(A.lat, A.lon), N0 = new THREE.Vector3(0, 1, 0).addScaledVector(U, -U.y).normalize(), Ea = new THREE.Vector3().crossVectors(N0, U).normalize(), h = cam.heading * Math.PI / 180;
  const F = N0.clone().multiplyScalar(Math.cos(h)).addScaledVector(Ea, Math.sin(h)), N = F.clone().negate(), R = new THREE.Vector3().crossVectors(F, U);
  const light = dir.clone().add(c.up.clone().multiplyScalar(0.45)).add(new THREE.Vector3().crossVectors(c.up, dir).multiplyScalar(-0.75)).normalize();
  applyLook(mat, { latA: 0, latB: 0, lineOn: 0, guide: 0, guideEnd: 0, head: 0, hi: [], haze: 0, hazeD: 1, cl: t, light, camPos: c.pos, time: t });
  const cut = p.cut ?? 0, pd = (p.shift ?? 0) * Math.PI / 180, on = cut > 0.001;
  Object.entries({ uDent: p.dent * dp, uBump: (p.bump ?? 0) * 0.09, uGrid: p.grid ?? 0, uRim: p.rim ?? 0, uCloud: p.cloud ?? 0.35, uTint: p.tint ?? 1, uFlowA: p.flow?.a ?? 0, uFlowR: p.flow?.r ?? RIM, uInd: p.ind?.a ?? 0, uIndA: (p.ind?.k ?? 0) * 17.6 * Math.PI / 180,
    uPal: p.pal ?? 0, uPalA: pd, uTeth: p.teth?.a ?? 0, uCut: on ? 1 : 0, uCutOff: 1.05 * (1 - cut) }).forEach(([k, v]) => { u[k].value = v; });
  u.uDentC.value.copy(U); u.uBumpC.value.copy(ll(HI.lat, HI.lon)); u.uE.value.copy(ll(0, A.lon + 90)); u.uFlowC.value.copy(p.flow?.c === "bump" ? u.uBumpC.value : U); u.uTethLat.value.set(...(p.teth?.lat ?? [27, 37])); u.uCutN.value.copy(N);
  const air = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { uCam: { value: new THREE.Vector3() } }, vertexShader: vsh, fragmentShader: airF }), []); air.uniforms.uCam.value.copy(c.pos);
  const shell = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uDentC: { value: U }, uBumpC: { value: U }, uDent: { value: 0 }, uBump: { value: 0 }, uE: { value: u.uE.value }, uA: { value: 0 }, uT: { value: 0 }, uCutN: { value: new THREE.Vector3() }, uCutOn: { value: 0 } }, vertexShader: vsh, fragmentShader: shellF }), []);
  shell.uniforms.uDentC.value = U; shell.uniforms.uE.value = u.uE.value; shell.uniforms.uA.value = p.shell ?? 0; shell.uniforms.uCutN.value.copy(N); shell.uniforms.uCutOn.value = on ? 1 : 0;
  const face = useMemo(() => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uCoast: { value: E.coast }, uU: { value: U }, uR: { value: new THREE.Vector3() }, uDentC: { value: U }, uBumpC: { value: ll(BUMP.lat, BUMP.lon) }, uDent: { value: 0 }, uBump: { value: 0 }, uTime: { value: 0 }, uPal: { value: 0 }, uPalA: { value: 0 }, uRock: { value: 0 }, uRise: { value: 1 }, uSlab: { value: 0 }, uSlabOff: { value: 0 }, uA: { value: 1 } },
    vertexShader: `varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: faceF }), [E]);
  const f = face.uniforms; f.uR.value.copy(R); f.uU.value = U; f.uDentC.value = U; Object.entries({ uDent: p.dent * dp, uTime: t, uPal: p.pal ?? 0, uPalA: pd, uRock: p.rock ?? 0, uRise: p.rise ?? 1, uSlab: p.slab ?? 0, uSlabOff: p.slabOff ?? 0 }).forEach(([k, v]) => { f[k].value = v; });
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, U, N));
  return <><CamRig c={cam} />
    <mesh material={mat}><sphereGeometry args={[1, 768, 384]} /></mesh>
    {on && <mesh material={face} quaternion={q}><planeGeometry args={[2.2, 2.2]} /></mesh>}
    <mesh material={air}><sphereGeometry args={[1.08, 96, 48]} /></mesh>
    {(p.shell ?? 0) > 0.001 && <mesh material={shell} renderOrder={5}><sphereGeometry args={[1.001, 256, 128]} /></mesh>}
  </>;
};

// planet camera keys [t, lat, lon, dist, tilt, heading, target radius]: like globePath, plus what the camera looks at
// (1 = the surface, 0.8 = inside the Earth, for a cut). With a cut open, heading turns the cut face too: 0 = seen from the south, -90 = seen from the east.
export type PlanetKey = [number, number, number, number, number, number, number];
export const planetPath = (K: PlanetKey[]) => (t: number): Cam => { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1] ?? K[i], x = Math.max(0, Math.min(1, (t - a[0]) / Math.max(1e-6, b[0] - a[0]))), u = x * x * (3 - 2 * x), f = (k: number) => a[k] + (b[k] - a[k]) * u;
  return { lat: f(1), lon: f(2), dist: Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * u), tilt: f(4), heading: f(5), tr: f(6) }; };
// how deep a place lies inside the dip, 0..1 (1 = its centre): label radius = 1 - depth * dent * dipAt(place)
export const dipAt = (q: Place, at: Place = DIP) => { const d = ll(q.lat, q.lon).distanceTo(ll(at.lat, at.lon)) / 0.19; return Math.exp(-d * d); };
