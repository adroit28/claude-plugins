// Procedural earth / rock / plaster material (no textures): colour, layers, bump and holes are all computed from the world position,
// so shaft, pit, tunnel and yard match where they meet. Reusable for any underground story.
import * as THREE from "three";
import { useMemo } from "react";
export type Hole = { bore?: [number, number, number]; pit?: [number, number, number]; tun?: { y: number; r: number; x0: number; x1: number } };
export type RockP = { a: string; b: string; c?: string; scale?: number; bump?: number; layers?: number; rough?: number; wet?: number; day?: number; dayK?: number; hole?: Hole; side?: THREE.Side; ribs?: number };
const NOISE = `
float h3(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return .5*n3(p)+.25*n3(p*2.03+7.1)+.125*n3(p*4.1+3.3)+.0625*n3(p*8.3+1.7)+.03125*n3(p*16.7); }
varying vec3 vWp; uniform vec3 uA, uB, uC, uBore, uPit; uniform vec4 uTun; uniform float uS, uBump, uLay, uWet, uDay, uDayK, uRib;`;
export const useRock = (p: RockP) => {
  const m = useMemo(() => {
    const u = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uBore: { value: new THREE.Vector3() }, uPit: { value: new THREE.Vector3() }, uTun: { value: new THREE.Vector4() }, uS: { value: 1 }, uBump: { value: 1 }, uLay: { value: 0 }, uWet: { value: 0 }, uDay: { value: 0 }, uDayK: { value: 5 }, uRib: { value: 0 } };
    const mt = new THREE.MeshStandardMaterial({ color: "#ffffff", side: p.side ?? THREE.FrontSide }); mt.userData.u = u;
    mt.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + NOISE)
        .replace("#include <color_fragment>", `#include <color_fragment>
          if (uBore.z > 0. && distance(vWp.xz, uBore.xy) < uBore.z && vWp.y > -1.) discard;
          if (uPit.z > 0. && distance(vWp.xz, uPit.xy) < uPit.z && vWp.y > -.6) discard;
          if (uTun.y > 0. && vWp.x > uTun.z && vWp.x < uTun.w && length(vec2(vWp.z, (vWp.y - uTun.x))) < uTun.y) discard;
          float nn = fb(vWp * uS), big = fb(vWp * uS * .23 + 4.), lay = uLay * (.5 + .5 * sin(vWp.y * 5.2 + big * 9. + vWp.x * .25)) * (.5 + .5 * sin(vWp.y * 1.7 + 2.));
          vec3 cc = mix(uA, uB, smoothstep(.26, .68, nn * .55 + big * .5)); cc = mix(cc, uC, clamp(lay, 0., 1.) * .75); cc *= .66 + .62 * nn; float wetm = uWet * smoothstep(.38, .62, big); cc *= 1. - .42 * wetm; diffuseColor.rgb = cc;`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .5, wetm);")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          { float hh = nn + uLay * .10 * lay + uRib * sin(vWp.y * 34.); vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), R1 = cross(dpy, normal), R2 = cross(normal, dpx); float dt = dot(dpx, R1); vec3 gr = sign(dt) * (dFdx(hh) * R1 + dFdy(hh) * R2); normal = normalize(abs(dt) * normal - (uBump / uS) * gr); }`)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uDay * exp(min(vWp.y, 0.) / uDayK);"); };
    return mt; }, [p.side]);
  const u = m.userData.u, h = p.hole; u.uA.value.set(p.a); u.uB.value.set(p.b); u.uC.value.set(p.c ?? p.b); u.uS.value = p.scale ?? 1; u.uBump.value = p.bump ?? 1; u.uLay.value = p.layers ?? 0; u.uWet.value = p.wet ?? 0; u.uDay.value = p.day ?? 0; u.uDayK.value = p.dayK ?? 5; u.uRib.value = p.ribs ?? 0;
  u.uBore.value.set(...(h?.bore ?? [0, 0, 0])); u.uPit.value.set(...(h?.pit ?? [0, 0, 0])); u.uTun.value.set(h?.tun?.y ?? 0, h?.tun?.r ?? 0, h?.tun?.x0 ?? 0, h?.tun?.x1 ?? 0); m.roughness = p.rough ?? 0.95; m.metalness = 0;
  return m;
};
export const wob = (a: number, y: number, k = 0) => Math.sin(a * 3 + y * 1.3 + k) * 0.5 + Math.sin(a * 5 - y * 2.1 + k * 2) * 0.3 + Math.sin(a * 9 + y * 3.7) * 0.2;
// a tube round the y axis, radius given per height and angle. Drawn from inside only: the near wall vanishes when the camera stands outside it
export const tubeGeo = (r: (y: number, a: number) => number, y0: number, y1: number, rows: number, n = 64) => { const P: number[] = [], I: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * j / rows, a = i / n * Math.PI * 2, q = r(y, i === n ? 0 : a); P.push(q * Math.cos(a), y, q * Math.sin(a)); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
