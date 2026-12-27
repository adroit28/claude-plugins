import * as THREE from "three";
import { useMemo } from "react";
import { SeaDef } from "./sea";
THREE.ColorManagement.enabled = false;

export const SKY_GLSL = /* glsl */ `
uniform sampler2D uSky; uniform float uRot, uGain; uniform vec3 uTint;
vec3 skyAt(vec3 d, float lod){ vec2 uv = vec2(fract(atan(d.x, -d.z) / 6.2831853 + 0.5 + uRot), clamp(0.5 + asin(clamp(d.y, -1.0, 1.0)) / 3.14159265, 0.503, 0.995));
  vec3 c = textureLod(uSky, uv, lod).rgb; return c * uTint * uGain * 1.25; }`;
const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
const mat2 R2 = mat2(0.8, 0.6, -0.6, 0.8);
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * noise(p); p = R2 * p * 2.03; a *= 0.5; } return s; }`;
const skyU = (s: SeaDef, sky: THREE.Texture) => ({ uSky: { value: sky }, uRot: { value: s.look.rot }, uGain: { value: s.look.gain }, uTint: { value: new THREE.Color(s.look.tint) } });

export const SkyDome = ({ sea, sky }: { sea: SeaDef; sky: THREE.Texture }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU(sea, sky),
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 4000.0 + cameraPosition, 1.0); gl_Position = p; }`,
    fragmentShader: `${SKY_GLSL} varying vec3 vD; void main(){ gl_FragColor = vec4(skyAt(normalize(vD), 0.0), 1.0); }` }), [sea, sky]);
  return <mesh material={mat} frustumCulled={false} renderOrder={-10}><sphereGeometry args={[1, 48, 32]} /></mesh>;
};

const NX = 380, NZ = 250;
const warp = (u: number) => 62 * u + 1700 * Math.pow(Math.abs(u), 7) * Math.sign(u);

const surfFrag = /* glsl */ `
${SKY_GLSL}${NOISE}
uniform vec3 uDeep, uShallow, uSun, uKey; uniform float uDrift, uTime, uFog, uFlow, uStreak;
varying vec3 vW, vN; varying float vF; varying vec2 vD;
void main(){
  if (vD.x < -0.02) discard;
  vec3 V = normalize(cameraPosition - vW); float dist = length(cameraPosition - vW);
  float lodf = 1.0 / (1.0 + pow(dist / 260.0, 2.0));
  vec2 p = vW.xz - vec2(0.0, vD.y > 0.02 ? uDrift : 0.0); float e = 0.12;
  // wind ripples: gradient of moving noise at three scales
  vec2 q1 = p * vec2(0.32, 0.22) + vec2(-uTime * 0.55 * uFlow, uTime * 0.12), q2 = p * vec2(0.95, 0.7) + vec2(-uTime * 0.9 * uFlow, -uTime * 0.25), q3 = p * 2.6 + vec2(uTime * 0.8, uTime * 0.6);
  float a0 = noise(q1), b0 = noise(q2), c0 = noise(q3);
  vec2 g = 0.75 * vec2(noise(q1 + vec2(e,0)) - a0, noise(q1 + vec2(0,e)) - a0) / e * 0.42
         + 0.75 * vec2(noise(q2 + vec2(e,0)) - b0, noise(q2 + vec2(0,e)) - b0) / e * 0.30
         + vec2(noise(q3 + vec2(e,0)) - c0, noise(q3 + vec2(0,e)) - c0) / e * 0.13;
  float near = 1.0 - smoothstep(9.0, 38.0, dist);
  if (near > 0.0) { vec2 q4 = p * vec2(6.4, 5.2) + vec2(-uTime * 1.3 * uFlow, uTime * 0.9), q5 = p * 15.0 + vec2(uTime * 1.6, -uTime * 1.2); float d0 = noise(q4), e0 = noise(q5);
    g += near * (vec2(noise(q4 + vec2(e,0)) - d0, noise(q4 + vec2(0,e)) - d0) / e * 0.11 + vec2(noise(q5 + vec2(e,0)) - e0, noise(q5 + vec2(0,e)) - e0) / e * 0.06); }
  vec3 N = normalize(normalize(vN) - vec3(g.x, 0.0, g.y) * lodf);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02;
  float fr = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0); fr = min(fr, 0.82);
  vec3 refl = skyAt(normalize(R), 2.5);
  float slope = 1.0 - clamp(vN.y, 0.0, 1.0);
  float lit = max(dot(N, normalize(uSun)), 0.0);
  // body: deep in the flats, light coming through thin steep faces and crests
  float thin = smoothstep(2.0, 20.0, vW.y) * 0.55 + smoothstep(0.02, 0.35, slope) * 0.6;
  float back = pow(max(dot(V, -normalize(uSun * vec3(1.0, 0.25, 1.0))), 0.0), 2.0);
  vec3 body = mix(uDeep, uShallow, clamp(0.10 + 0.22 * lit + thin * (0.45 + 0.55 * back), 0.0, 1.0));
  body = mix(body, vec3(0.20, 0.66, 0.66), 0.62 * exp(-max(vD.x, 0.0) * 0.42));
  body = mix(body, mix(vec3(0.27,0.23,0.17), vec3(0.45,0.40,0.31), clamp(0.35 * lit + thin * 0.6, 0.0, 1.0)), vD.y);
  body *= 0.72 + 0.5 * lit;
  vec3 col = mix(body, refl, fr);
  col += uKey * pow(max(dot(normalize(R), normalize(uSun)), 0.0), 160.0) * 0.9;
  // foam: warped cells that break up, denser where vF is high; wind streaks on the open water
  vec2 pf = p; vec2 fp = pf * vec2(0.20, 0.34) + vec2(-uTime * (vD.x > 90.0 ? 0.35 : 0.12) * uFlow, 0.0) + vec2(0.0, vW.y * (vD.x > 90.0 ? 0.16 : 0.05));
  float w1 = fbm(fp * 1.6 + 2.2 * fbm(fp * 0.8 + 3.0)), w2 = fbm(fp * 6.5 + 1.4 * w1);
  float web = 1.0 - abs(2.0 * w1 - 1.0) * 1.3;
  float tx = web * 0.62 + w2 * 0.42;
  if (near > 0.0) tx += near * 0.34 * (fbm(pf * vec2(5.5, 7.5) + 2.0 * w1 + vec2(-uTime * 0.3, 0.0)) - 0.5);
  float foam = smoothstep(1.02 - vF * 0.85, 1.22 - vF * 0.75, tx + 0.18);
  float streak = smoothstep(0.64, 0.86, fbm(p * vec2(0.035, 0.42) + vec2(0.0, uTime * 0.05)) + 0.12 * w2) * uStreak;
  foam = clamp(foam + streak * (0.4 + w2) * lodf * (1.0 - 0.75 * near), 0.0, 0.96);
  vec3 fc = mix(uTint, vec3(1.0), 0.55) * (0.52 + 0.42 * lit + 0.18 * w2);
  col = mix(col, fc, foam);
  // haze into the horizon sky, so the sea meets the sky without a line
  vec3 hz = skyAt(normalize(vec3(-V.x, 0.035, -V.z)), 4.0);
  col = mix(col, hz, 1.0 - exp(-pow(dist * uFog, 1.6)));
  gl_FragColor = vec4(col, vD.x > 90.0 ? 1.0 : mix(smoothstep(-0.02, 0.9, vD.x) * 0.85 + 0.15 * smoothstep(0.0, 0.1, vD.x), 1.0, max(foam, vD.y)));
}`;
export const Water = ({ sea, sky, t, clock, drift = 0 }: { sea: SeaDef; sky: THREE.Texture; t: number; clock?: number; drift?: number }) => {
  const L = sea.look;
  const { geo, xs, zs } = useMemo(() => {
    const G = sea.grid, nx = G?.nx ?? NX, nz = G?.nz ?? NZ, xs = new Float32Array(nx + 1), zs = new Float32Array(nz + 1);
    for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1; xs[i] = G ? G.lx * u + 1700 * Math.pow(Math.abs(u), 7) * Math.sign(u) : warp(u); };
    for (let j = 0; j <= nz; j++) { const u = 1 - j / nz * 2; zs[j] = G ? G.cz + G.lz * u + 1700 * Math.pow(Math.abs(u), 7) * Math.sign(u) : warp(u); };
    const n = (nx + 1) * (nz + 1), g = new THREE.BufferGeometry();
    const mk = (k: number) => { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute("position", mk(3)); g.setAttribute("normal", mk(3)); g.setAttribute("aF", mk(1)); g.setAttribute("aD", mk(2));
    const idx = new Uint32Array(nx * nz * 6); let k = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.set([a, b, c, b, d, c], k); k += 6; }
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return { geo: g, xs, zs };
  }, []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: !!sea.depth,
    uniforms: { ...skyU(sea, sky), uDeep: { value: new THREE.Color(L.deep) }, uShallow: { value: new THREE.Color(L.shallow) }, uSun: { value: new THREE.Vector3(...L.sun).normalize() }, uKey: { value: new THREE.Color(L.key) }, uTime: { value: 0 }, uDrift: { value: 0 }, uFog: { value: L.fog }, uFlow: { value: L.flow ?? 1 }, uStreak: { value: L.streak ?? 0.32 } },
    vertexShader: `attribute float aF; attribute vec2 aD; varying vec2 vD; varying vec3 vW, vN; varying float vF; void main(){ vW = position; vN = normal; vF = aF; vD = aD; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: surfFrag }), [sea, sky]);
  // height field on the CPU: one function drives the water, the boats and the labels
  const f = sea.height, fo = sea.foam, nx = xs.length, nz = zs.length;
  const P = geo.attributes.position.array as Float32Array, Nn = geo.attributes.normal.array as Float32Array, F = geo.attributes.aF.array as Float32Array, Dd = geo.attributes.aD.array as Float32Array;
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const y = f(xs[i], zs[j], t); P[k * 3] = xs[i]; P[k * 3 + 1] = y; P[k * 3 + 2] = zs[j]; F[k] = fo(xs[i], zs[j], t, y); Dd[k * 2] = sea.depth ? sea.depth(xs[i], zs[j], y) : 99; Dd[k * 2 + 1] = sea.mud ? sea.mud(xs[i], zs[j], t) : 0;
  }
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const l = i ? k - 1 : k, r = i < nx - 1 ? k + 1 : k, u = j ? k - nx : k, d = j < nz - 1 ? k + nx : k;
    const sx = (P[r * 3 + 1] - P[l * 3 + 1]) / (P[r * 3] - P[l * 3]), sz = (P[d * 3 + 1] - P[u * 3 + 1]) / (P[d * 3 + 2] - P[u * 3 + 2]), q = 1 / Math.hypot(sx, 1, sz);
    Nn[k * 3] = -sx * q; Nn[k * 3 + 1] = q; Nn[k * 3 + 2] = -sz * q;
  }
  geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.aF.needsUpdate = geo.attributes.aD.needsUpdate = true;
  mat.uniforms.uTime.value = clock ?? t; mat.uniforms.uDrift.value = drift;
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
};
