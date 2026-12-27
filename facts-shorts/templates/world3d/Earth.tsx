import * as THREE from "three";
import { useMemo } from "react";
import { ll, LON } from "./geo";

THREE.ColorManagement.enabled = false; // textures and colours pass through raw

export const MAX_HI = 4;

export type LineLook = {
  latA: number; latB: number; lineOn: number;  // solid line from latA (north) to the head latB
  guide: number; guideEnd: number;            // dashed guide from latA down to guideEnd
  head: number;                               // head marker amount
};
export type EarthLook = LineLook & {
  hi: { id: number; col: string; amt: number }[];
  disp?: number; haze?: number; hazeD?: number; ocean?: number; cold?: number;
  sea?: number;     // close-up sea detail (waves, glints)
  cl?: number; band?: number; coastR?: number; spots?: { c: THREE.Vector3; p: [number, number, number, number] }[]; storm?: number; stormC?: THREE.Vector3; dim?: number;
  mask?: number;    // hide the coarse raster islands under the 3D island meshes
  light: THREE.Vector3; camPos: THREE.Vector3; time: number;
};

// The meridian line + dashed guide + head marker, shared by the globe and the island meshes.
// P = unit direction of the surface point, wpp = world units per screen pixel.
export const LINE_GLSL = /* glsl */ `
uniform vec3 uMerN, uMerE, uEndA, uEndB;
uniform float uLatA, uLatB, uLineOn, uGuide, uGuideEnd, uHeadOn, uTime;
vec3 meridianLine(vec3 col, vec3 P, float wpp){
  float lat = asin(clamp(P.y, -1.0, 1.0)) * 57.29578;
  bool side = dot(P, uMerE) > 0.0;
  float dPlane = abs(dot(P, uMerN));
  if (uGuide > 0.001 && side && lat <= uLatA && lat >= uGuideEnd) {
    float dpx = dPlane / wpp;
    float dash = step(0.42, fract((uLatA - lat) * 0.62 - uTime * 0.9));
    col = mix(col, vec3(1.0), smoothstep(3.0, 1.4, dpx) * dash * uGuide * 0.85);
  }
  if (uLineOn > 0.001 && side) {
    float d = (lat <= uLatA && lat >= uLatB) ? dPlane : min(length(P - uEndA), length(P - uEndB));
    float dpx = d / wpp;
    col = mix(col, vec3(0.0), smoothstep(9.0, 4.0, dpx) * 0.35 * uLineOn);
    col += vec3(1.0, 0.72, 0.28) * exp(-dpx / 9.0) * 0.6 * uLineOn;
    col = mix(col, vec3(1.0, 0.96, 0.86), smoothstep(4.2, 2.6, dpx) * uLineOn);
  }
  if (uHeadOn > 0.001) {
    float hd = length(P - uEndB) / wpp;
    float pulse = fract(uTime * 1.1);
    float ring = smoothstep(2.5, 0.0, abs(hd - (16.0 + pulse * 30.0))) * (1.0 - pulse);
    col = mix(col, vec3(1.0, 0.75, 0.3), ring * 0.85 * uHeadOn);
    col = mix(col, vec3(1.0, 0.62, 0.2), smoothstep(14.0, 12.0, hd) * uHeadOn);
    col = mix(col, vec3(1.0), smoothstep(7.5, 6.0, hd) * uHeadOn);
  }
  return col;
}`;

export const lineUniforms = () => ({
  uMerN: { value: new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), ll(0, LON)).normalize() },
  uMerE: { value: ll(0, LON) },
  uEndA: { value: new THREE.Vector3() }, uEndB: { value: new THREE.Vector3() },
  uLatA: { value: 0 }, uLatB: { value: 0 }, uLineOn: { value: 0 }, uGuide: { value: 0 }, uGuideEnd: { value: 0 }, uHeadOn: { value: 0 }, uTime: { value: 0 },
});
export const applyLine = (u: Record<string, THREE.IUniform>, l: LineLook, time: number) => {
  u.uLatA.value = l.latA; u.uLatB.value = l.latB; u.uLineOn.value = l.lineOn; u.uGuide.value = l.guide; u.uGuideEnd.value = l.guideEnd;
  u.uHeadOn.value = l.head; u.uTime.value = time;
  (u.uEndA.value as THREE.Vector3).copy(ll(l.latA, LON)); (u.uEndB.value as THREE.Vector3).copy(ll(l.latB, LON));
};


export const DENT_W = 0.19, RIM = 0.157;   // dip profile width; 0.157 Earth radii = 1,000 km (dip about 2,000 km across)
export const SHAPE_GLSL = /* glsl */ `
uniform vec3 uDentC, uBumpC; uniform float uDent, uBump;
float prof(vec3 n){ float d = length(n - uDentC) / 0.19; return exp(-d * d); }
float disp(vec3 n){ float b = length(n - uBumpC) / 0.24; return -uDent * prof(n) + uBump * exp(-b * b); }`;
const vert = /* glsl */ `
uniform sampler2D uHeight; uniform float uDisp;
varying vec2 vUv; varying vec3 vP; varying vec3 vW;
${SHAPE_GLSL}
void main(){
  vUv = uv;
  float h = texture2D(uHeight, uv).r;
  vec3 p = position * (1.0 + h * uDisp + disp(normalize(position)));
  vP = normalize(position);
  vW = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const frag = /* glsl */ `
uniform sampler2D uMap, uIds, uDist, uCoast;
uniform float uHi[${MAX_HI}]; uniform vec3 uHiCol[${MAX_HI}]; uniform float uHiAmt[${MAX_HI}];
uniform vec3 uLight, uCamPos;
uniform float uHaze, uHazeD, uOcean, uCold, uSea, uMask;
uniform vec3 uIsA, uIsS;
uniform vec3 uSpot[5]; uniform vec4 uSpotP[5]; // amt, radius, arc 0..1, heat
uniform float uCl, uBand, uCoastR; uniform vec3 uStormC; uniform float uStorm, uDim;
varying vec2 vUv; varying vec3 vP; varying vec3 vW;
${LINE_GLSL}
${SHAPE_GLSL}
uniform vec3 uE; uniform float uTint, uGrid, uCloud, uRim, uFlowA, uFlowR, uInd, uIndA, uPal, uPalA, uTeth, uCut, uCutOff, uPull; uniform vec3 uFlowC, uCutN; uniform vec2 uTethLat;
vec3 north(vec3 P, float a){ return P * cos(a) - cross(uE, P) * sin(a) + uE * dot(uE, P) * (1.0 - cos(a)); }   // turn a point north along the 78.8 E meridian
vec2 uvOf(vec3 P){ return vec2(fract(atan(P.z, -P.x) / 6.2831853), asin(clamp(P.y, -1.0, 1.0)) / 3.14159265 + 0.5); }
vec2 gfix(vec2 d){ if (d.x > 0.5) d.x -= 1.0; if (d.x < -0.5) d.x += 1.0; return d; }
float idAt(vec2 uv){ return floor(texture2D(uIds, uv).r * 255.0 + 0.5); }
int hiIndex(float id){
  if (id < 0.5) return -1;
  for (int i = 0; i < ${MAX_HI}; i++) if (uHiAmt[i] > 0.001 && abs(uHi[i] - id) < 0.5) return i;
  return -1;
}
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }

void main(){
  if (uCut > 0.5 && dot(vW, uCutN) > uCutOff) discard;
  vec2 dx = gfix(dFdx(vUv)), dy = gfix(dFdy(vUv));
  vec3 col = textureGrad(uMap, vUv, dx, dy).rgb;
  vec2 px = vec2(max(abs(dx.x), abs(dy.x)), max(abs(dx.y), abs(dy.y)));
  float wpp = max(length(fwidth(vP)), 1e-9);

  float tpp = max(max(px.x * 16384.0, px.y * 8192.0), 1e-3);
  float sdT = (texture2D(uCoast, vUv).r * 255.0 - 128.0) / 8.0;
  float land = smoothstep(-0.6 * tpp - 0.3, 0.6 * tpp + 0.3, sdT);

  // the two islands are drawn as 3D meshes in close-ups: the raster blobs become sea there
  if (uMask > 0.001) {
    float mA = 1.0 - smoothstep(0.0012, 0.0034, length(vP - uIsA));
    float mS = 1.0 - smoothstep(0.0008, 0.0026, length(vP - uIsS));
    float m = max(mA, mS) * uMask;
    vec3 sea = 0.5 * (texture2D(uMap, vUv + vec2(0.0, 0.0024)).rgb + texture2D(uMap, vUv - vec2(0.0, 0.0024)).rgb);
    col = mix(col, sea, m); land *= 1.0 - m;
  }
  float bd = texture2D(uDist, vUv).r * 32.0;
  float halfW = max(1.0 * tpp, 0.6);
  float id = idAt(vUv);

  // ancient map: India and its neighbours leave the present map, India is drawn further south, the old sea lies between
  float oldM = 0.0;
  if (uPal > 0.001) {
    float g = step(abs(id - 9.0), 0.4) + step(abs(id - 176.0), 0.4) + step(abs(id - 158.0), 0.4) + step(abs(id - 124.0), 0.4) + step(abs(id - 141.0), 0.4) + step(abs(id - 31.0), 0.4);
    float lat0 = asin(clamp(vP.y, -1.0, 1.0)) * 57.29578, lon0 = atan(vP.z, -vP.x) * 57.29578 - 180.0;
    g = max(clamp(g, 0.0, 1.0), step(lat0, 29.0) * step(-70.0, lat0) * step(abs(dot(vP, uE)), 0.34) * step(0.0, dot(vP, uDentC)));
    vec3 seaC = vec3(0.035, 0.17, 0.30) * (0.8 + 0.5 * fbm(vP * 14.0));
    col = mix(col, seaC, g * uPal); land *= 1.0 - g * uPal; sdT = mix(sdT, -90.0, g * uPal);
    vec3 S = north(vP, uPalA); vec2 su = uvOf(S); float sid = idAt(su), sc = (textureLod(uCoast, su, 0.0).r * 255.0 - 128.0) / 8.0;
    float on = max(step(abs(sid - 9.0), 0.4), step(abs(sid - 176.0), 0.4)) * smoothstep(-0.5, 0.5, sc);
    col = mix(col, textureLod(uMap, su, 1.0).rgb * 1.12, on * uPal); land = mix(land, 1.0, on * uPal); if (on > 0.5) { sdT = mix(sdT, sc, uPal); id = 9.0; }
    oldM = g * (1.0 - on);
  }
  if (uTeth > 0.001) {   // the old sea between India and Asia
    float la = asin(clamp(vP.y, -1.0, 1.0)) * 57.29578, x = dot(vP, uE) / 0.30;
    float b = smoothstep(uTethLat.x - 1.5, uTethLat.x + 2.0, la) * smoothstep(uTethLat.y + 1.5, uTethLat.y - 2.0, la) * smoothstep(1.0, 0.55, abs(x)) * step(0.0, dot(vP, uDentC));
    float w = fbm(vP * 26.0 + vec3(uTime * 0.25, 0.0, 0.0)), cr = pow(0.5 + 0.5 * sin(la * 2.1 + w * 7.0 - uTime * 2.0), 5.0);
    col = mix(col, vec3(0.10, 0.58, 0.78) * (0.75 + 0.5 * w) + cr * 0.35, b * uTeth * 0.85);
  }
  // close-up sea: swell + chop that drift, small glints
  if (uSea > 0.001) {
    float sw = fbm(vec3(vP.x * 2600.0 + uTime * 0.05, vP.y * 2600.0, vP.z * 2600.0 - uTime * 0.04));
    float ch = fbm(vec3(vP.x * 7000.0 - uTime * 0.18, vP.y * 7000.0 + uTime * 0.1, vP.z * 7000.0));
    vec3 deep = vec3(0.03, 0.12, 0.24), mid = vec3(0.07, 0.25, 0.42);
    vec3 s = mix(deep, mid, smoothstep(0.35, 0.8, sw * 0.75 + ch * 0.3));
    s += vec3(0.6, 0.75, 0.9) * pow(smoothstep(0.66, 0.9, ch), 2.0) * 0.12;
    col = mix(col, s, (1.0 - land) * uSea);
  }
  // wide-shot ocean shimmer ("sirf paani")
  if (uOcean > 0.001) {
    float sh = 0.75 + 0.25 * sin(uTime * 3.0 + fbm(vP * 18.0) * 9.0);
    col = mix(col, vec3(0.25, 0.75, 1.0) * (0.6 + 0.5 * sh), (1.0 - land) * uOcean * 0.38);
  }

  // countries: light tint keeping the terrain
  int hi = hiIndex(id);
  float lineB = 1.0 - smoothstep(halfW, halfW + tpp, bd);
  float landBorder = (1.0 - uPal) * lineB * smoothstep(0.4, 1.4, abs(sdT) - bd) * land;
  float coastLine = (1.0 - smoothstep(halfW, halfW + tpp, abs(sdT)));
  col = mix(col, vec3(1.0), 0.22 * landBorder);
  if (hi >= 0) {
    float ha = uHiAmt[hi];
    float amt = min(ha, 1.5) * land;
    float lum = dot(col, vec3(0.3, 0.55, 0.15));
    col = mix(col, uHiCol[hi] * (0.2 + lum * 1.5), 0.22 * amt);
    col += uHiCol[hi] * exp(-min(bd, abs(sdT)) / (8.0 * tpp)) * 0.16 * amt;
    vec3 lc = mix(uHiCol[hi], vec3(1.0), 0.45);
    col = mix(col, lc, coastLine * min(ha, 1.0) * 0.55 * smoothstep(-1.0, 0.5, sdT));
  }

  col = meridianLine(col, vP, wpp);


  // storm spiral over the Horn (L4): grey cloud arms that turn, darker sea under them
  if (uStorm > 0.001) {
    vec3 e1 = normalize(cross(uStormC, vec3(0.0, 1.0, 0.0))), e2 = cross(uStormC, e1);
    vec2 q = vec2(dot(vP - uStormC, e1), dot(vP - uStormC, e2));
    float r = length(q), a = atan(q.y, q.x);
    float a2 = a + 4.2 * exp(-r * 7.0) + uTime * 0.12;
    vec3 sq = vec3(cos(a2) * r * 22.0, sin(a2) * r * 22.0, uTime * 0.10 + 3.0);
    float n = fbm(sq + 1.6 * vec3(fbm(sq + 5.0), fbm(sq + 9.0), 0.0));
    float arms = 0.5 + 0.5 * sin(a2 * 2.0 + r * 16.0 + n * 3.0);
    float fall = 1.0 - smoothstep(0.08, 0.26 * (0.6 + 0.4 * uStorm), r);
    float cover = smoothstep(0.38, 0.62, n * 0.8 + arms * 0.35) * fall * uStorm;
    col *= 1.0 - 0.45 * fall * uStorm;
    vec3 cl = mix(vec3(0.42, 0.46, 0.55), vec3(0.82, 0.85, 0.9), smoothstep(0.5, 0.8, n));
    col = mix(col, cl, cover * 0.9);
  }
  // waves that run round Antarctica in the land-free belt: moving crests, a glowing head start
  if (uBand > 0.001) {
    float la = asin(clamp(vP.y, -1.0, 1.0)) * 57.29578, lo = atan(vP.z, -vP.x);
    float belt = smoothstep(-65.0, -61.5, la) * smoothstep(-51.5, -55.0, la) * (1.0 - land);
    float wv = fbm(vP * 22.0);
    float cr = pow(0.5 + 0.5 * sin(lo * 26.0 + uTime * 5.0 + wv * 3.4 + (la + 58.0) * 0.18), 5.0);
    col = mix(col, vec3(0.16, 0.62, 0.86), belt * 0.42 * uBand);
    col = mix(col, vec3(0.94, 0.99, 1.0), belt * cr * 0.85 * uBand);
  }
  // the dip: deeper colour, a sagging grid, its rim, India laid over it, water running
  vec3 e1 = uE, e2 = normalize(cross(uDentC, uE)); float dd = length(vP - uDentC), sag = prof(vP) * uDent / 0.13;
  col = mix(col, vec3(0.13, 0.05, 0.48), 0.72 * sag * uTint * (1.0 - 0.45 * land));
  col += vec3(0.16, 0.10, 0.55) * 0.55 * pow(sag, 1.6) * uTint * (1.0 - 0.6 * land);
  { float hi2 = exp(-pow(length(vP - uBumpC) / 0.24, 2.0)) * uBump / 0.09; col = mix(col, vec3(0.95, 0.42, 0.10), 0.42 * hi2 * uTint); }
  if (uGrid > 0.001) {
    vec2 g = vec2(asin(clamp(dot(vP, e1), -1.0, 1.0)), asin(clamp(dot(vP, e2), -1.0, 1.0))) / 0.0393; vec2 gw = fwidth(g), q = abs(fract(g - 0.5) - 0.5) / gw;
    float ln = 1.0 - smoothstep(0.6, 2.0, min(q.x, q.y)); col = mix(col, vec3(0.45, 0.93, 1.0), ln * uGrid * (0.55 + 0.35 * sag) * smoothstep(0.46, 0.18, dd) * step(0.0, dot(vP, uDentC)));
  }
  if (uInd > 0.001) {
    vec3 S = north(vP, uIndA); vec2 su = uvOf(S); float on = step(abs(idAt(su) - 9.0), 0.4) * step(0.0, dot(vP, uDentC)), bb = min(texture2D(uDist, su).r * 32.0, abs((textureLod(uCoast, su, 0.0).r * 255.0 - 128.0) / 8.0));
    col = mix(col, vec3(0.98, 0.70, 0.20) * (0.75 + 0.45 * dot(col, vec3(0.33))), on * uInd * 0.72); col = mix(col, vec3(1.0, 0.93, 0.62), on * uInd * (1.0 - smoothstep(1.2 + tpp, 2.2 + 2.2 * tpp, bb)));
  }
  if (uFlowA > 0.001) {
    vec3 f1 = normalize(cross(vec3(0.0, 1.0, 0.0), uFlowC)), f2 = cross(uFlowC, f1); float d = length(vP - uFlowC), an = atan(dot(vP - uFlowC, f1), dot(vP - uFlowC, f2)) / 6.2831853 * 72.0;
    float k = floor(an), h1 = hash(vec3(k, 3.0, 7.0)), ph = fract(uTime * 0.55 + h1), e = 1.0 - (1.0 - ph) * (1.0 - ph), hd = uFlowR + 0.34 * (1.0 - e);
    float ln = smoothstep(0.34, 0.08, abs(fract(an) - 0.5)) * smoothstep(hd + 0.13, hd, d) * step(hd, d) * smoothstep(0.0, 0.12, ph) * smoothstep(1.0, 0.82, ph);
    col = mix(col, vec3(0.80, 0.97, 1.0), ln * uFlowA * 0.9 * step(0.0, dot(vP, uFlowC)));
  }
  if (uRim > 0.001) { float w = max(2.6 * wpp, 0.0035), a = abs(dd - 0.157), hz = exp(-a / 0.02) * 0.35; col = mix(col, vec3(0.62, 0.97, 1.0), clamp(smoothstep(w, w * 0.4, a) + hz, 0.0, 1.0) * uRim * 0.9); }
  float spotMask = 0.0; vec3 spotCol = vec3(0.0);
  for (int i = 0; i < 5; i++) if (uSpotP[i].x > 0.001) {
    float d = length(vP - uSpot[i]), R = uSpotP[i].y, w = max(3.2 * wpp, R * 0.045);
    vec3 sc = mix(vec3(1.0, 0.62, 0.16), vec3(1.0, 0.16, 0.12), uSpotP[i].w);
    vec3 e1 = normalize(cross(vec3(0.0, 1.0, 0.0), uSpot[i])), e2 = cross(uSpot[i], e1);
    float an = fract(atan(dot(vP - uSpot[i], e1), dot(vP - uSpot[i], e2)) / 6.2831853 + 1.0);
    float on = step(an, uSpotP[i].z), ring = smoothstep(w, w * 0.45, abs(d - R));
    float pu = fract(uTime * 0.7 + float(i) * 0.2), wave = smoothstep(w * 1.4, 0.0, abs(d - R * (0.2 + 0.8 * pu))) * (1.0 - pu) * step(0.999, uSpotP[i].z);
    float gl = exp(-max(d - R * 0.6, 0.0) / (R * 0.35)) * 0.55 * (0.85 + 0.15 * sin(uTime * 4.0 + float(i)));
    float m = clamp(ring * mix(0.22, 1.0, on) + wave * 0.55 + gl, 0.0, 1.0) * uSpotP[i].x;
    spotCol = mix(spotCol, mix(sc, vec3(1.0, 0.95, 0.9), ring * on * 0.35), step(spotMask, m)); spotMask = max(spotMask, m);
  }
  col *= 1.0 - 0.5 * uDim;
  // light, atmosphere rim, aerial haze
  vec3 L = normalize(uLight), V = normalize(uCamPos - vW);
  float nl = dot(vP, L), day = smoothstep(-0.18, 0.42, nl);
  float gl = pow(max(dot(reflect(-L, vP), V), 0.0), 26.0) * (1.0 - land);
  col = mix(col, col * vec3(0.70, 0.86, 1.0), 1.0 - land);
  // slope shading of the (exaggerated) dip
  { vec3 t1 = normalize(cross(vP, vec3(0.13, 0.9, 0.2))), t2 = cross(vP, t1); float e = 0.004, d0 = disp(vP); vec3 gr = t1 * (disp(normalize(vP + t1 * e)) - d0) / e + t2 * (disp(normalize(vP + t2 * e)) - d0) / e;
    vec3 N = normalize(vP * (1.0 + d0) - gr); float k = dot(N, L) - dot(vP, L); col *= clamp(1.0 + 2.3 * k, 0.25, 1.9); }
  // cloud decks: warped noise, stretched along the parallels, with a soft shadow under them
  vec3 cp = vec3(vP.x * 5.0, vP.y * 9.0, vP.z * 5.0) + vec3(uCl * 0.012, 0.0, 0.0);
  vec3 wq = vec3(fbm(cp + 3.1), fbm(cp + 7.7), fbm(cp + 11.3));
  float cn = fbm(cp * 1.6 + wq * 2.6), cs = fbm(cp * 1.6 + wq * 2.6 + L * 0.10);
  float fine = fbm(cp * 9.0 + wq * 4.0);
  float ca = smoothstep(0.50, 0.74, cn + 0.16 * (fine - 0.5));
  col *= 1.0 - 0.35 * uCloud * smoothstep(0.50, 0.74, cs); ca *= uCloud;
  col = mix(col, vec3(0.96, 0.97, 1.0) * (0.80 + 0.25 * fine), ca * 0.80);
  col += vec3(1.0, 0.86, 0.62) * gl * 0.24 * (1.0 - ca);
  col *= mix(vec3(0.07, 0.09, 0.16), vec3(1.10, 1.06, 1.0), day);
  col += vec3(1.0, 0.45, 0.18) * 0.10 * smoothstep(-0.18, 0.05, nl) * (1.0 - smoothstep(0.05, 0.35, nl));
  float rim = pow(1.0 - max(dot(V, vP), 0.0), 3.0);
  col = mix(col, vec3(0.45, 0.68, 1.0), rim * 0.60 * (0.15 + 0.85 * day));
  col = mix(col, spotCol, spotMask * 0.88);
  col += vec3(1.0, 0.12, 0.06) * uCoastR * exp(-abs(sdT) / (9.0 * tpp + 3.0)) * exp(-pow(length(vP - uSpot[4]) / 0.16, 2.0)) * 0.9;
  float vd = length(uCamPos - vW);
  col = mix(col, vec3(0.62, 0.74, 0.88), uHaze * smoothstep(uHazeD * 0.8, uHazeD * 3.0, vd));
  col = mix(col, col * vec3(0.82, 0.92, 1.12) + vec3(0.02, 0.04, 0.08), uCold);
  gl_FragColor = vec4(col, 1.0);
}`;

export const useEarthMaterial = (tex: { map: THREE.Texture; ids: THREE.Texture; height: THREE.Texture; dist: THREE.Texture; coast: THREE.Texture }, isA: THREE.Vector3, isS: THREE.Vector3) =>
  useMemo(() => new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag,
    uniforms: {
      uMap: { value: tex.map }, uIds: { value: tex.ids }, uHeight: { value: tex.height }, uDist: { value: tex.dist }, uCoast: { value: tex.coast },
      uDisp: { value: 0 },
      uHi: { value: new Array(MAX_HI).fill(0) }, uHiCol: { value: Array.from({ length: MAX_HI }, () => new THREE.Color()) },
      uHiAmt: { value: new Array(MAX_HI).fill(0) },
      uLight: { value: new THREE.Vector3(0, 1, 0) }, uCamPos: { value: new THREE.Vector3() },
      uHaze: { value: 0 }, uHazeD: { value: 1 }, uOcean: { value: 0 }, uCold: { value: 0 }, uSea: { value: 0 }, uMask: { value: 0 },
      uIsA: { value: isA }, uIsS: { value: isS },
      uStormC: { value: new THREE.Vector3(1, 0, 0) }, uStorm: { value: 0 }, uDim: { value: 0 }, uCl: { value: 0 }, uBand: { value: 0 }, uCoastR: { value: 0 }, uSpot: { value: Array.from({ length: 5 }, () => new THREE.Vector3()) }, uSpotP: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) },
      ...lineUniforms(),
      uDentC: { value: ll(4.7, 78.8) }, uBumpC: { value: ll(-4, 146) }, uDent: { value: 0 }, uBump: { value: 0 }, uE: { value: ll(0, 168.8) },
      uTint: { value: 1 }, uGrid: { value: 0 }, uCloud: { value: 1 }, uRim: { value: 0 }, uFlowA: { value: 0 }, uFlowR: { value: RIM }, uFlowC: { value: ll(4.7, 78.8) }, uInd: { value: 0 }, uIndA: { value: 0 },
      uPal: { value: 0 }, uPalA: { value: 0 }, uTeth: { value: 0 }, uTethLat: { value: new THREE.Vector2(27, 37) }, uCut: { value: 0 }, uCutOff: { value: 0 }, uCutN: { value: new THREE.Vector3(0, -1, 0) }, uPull: { value: 0 },
    },
  }), [tex, isA, isS]);

export const applyLook = (m: THREE.ShaderMaterial, l: EarthLook) => {
  const u = m.uniforms;
  for (let i = 0; i < MAX_HI; i++) {
    const h = l.hi[i];
    u.uHi.value[i] = h ? h.id : 0; u.uHiAmt.value[i] = h ? h.amt : 0;
    if (h) (u.uHiCol.value[i] as THREE.Color).set(h.col);
  }
  u.uDisp.value = l.disp ?? 0; u.uHaze.value = l.haze ?? 0; u.uHazeD.value = l.hazeD ?? 1;
  u.uOcean.value = l.ocean ?? 0; u.uCold.value = l.cold ?? 0; u.uSea.value = l.sea ?? 0; u.uMask.value = l.mask ?? 0;
  u.uStorm.value = l.storm ?? 0; u.uDim.value = l.dim ?? 0; if (l.stormC) u.uStormC.value.copy(l.stormC);
  u.uLight.value.copy(l.light); u.uCamPos.value.copy(l.camPos);
  u.uCl.value = l.cl ?? 0; u.uBand.value = l.band ?? 0; u.uCoastR.value = l.coastR ?? 0; (l.spots ?? []).forEach((q, i) => { u.uSpot.value[i].copy(q.c); u.uSpotP.value[i].set(...q.p); });
  applyLine(u, l, l.time);
};
