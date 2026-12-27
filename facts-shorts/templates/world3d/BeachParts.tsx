import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import React, { useMemo } from "react";
import { rng } from "./Models"; import { sst } from "./sea";
import { SKY_GLSL } from "./Water";
import { BUSHES, FISH, ground, h2, HOUSES, P, PALMS, pathX, TREES, TUFTS } from "./shore";
THREE.ColorManagement.enabled = false;
const cv = (w: number, h: number, f: (c: CanvasRenderingContext2D, r: () => number) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!, rng(w * 7 + h)); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const N = /* glsl */ `
float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * ns(p); p = mat2(0.8,0.6,-0.6,0.8) * p * 2.03; a *= 0.5; } return s; }`;
const warp = (u: number, l: number, f: number) => l * u + f * Math.pow(Math.abs(u), 5) * Math.sign(u);
// wet = height up to which the sand is still wet; glow = the lit path for the lesson
export const Terrain = ({ wet, glow = 0, night = false, sky, look }: { wet: number; glow?: number; night?: boolean; sky: THREE.Texture; look: { rot: number; gain: number; tint: string; fog: number } }) => {
  const geo = useMemo(() => { const nx = 300, nz = 360, P: number[] = [], A: number[] = [], I: number[] = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = warp(i / nx * 2 - 1, 100, 520), z = -45 - warp(j / nz * 2 - 1, 170, 330); P.push(x, ground(x, z), z); A.push(z < -52 ? Math.abs(x - pathX(z)) : Math.abs(x - 1) + 0.8); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1; I.push(a, b, c, b, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aP", new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); g.computeVertexNormals(); return g; }, []);
  const { mat, u } = useMemo(() => { const u = { uWet: { value: 0 }, uGlow: { value: 0 }, uSky: { value: sky }, uRot: { value: look.rot }, uGain: { value: look.gain }, uTint: { value: new THREE.Color(look.tint) }, uFog: { value: look.fog } };
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aP; varying float vP; varying vec3 vWp, vWn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = position; vWn = normal; vP = aP;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying float vP; varying vec3 vWp, vWn; uniform float uWet, uGlow, uFog; float gWet; ${SKY_GLSL}${N}`)
        .replace("#include <color_fragment>", `
        vec2 p = vWp.xz; float n1 = fb(p * 0.12), n2 = fb(p * 1.1), n3 = ns(p * 9.0), y = vWp.y;
        vec3 sand = mix(vec3(0.80,0.69,0.50), vec3(0.90,0.81,0.63), n1) * (0.88 + 0.16 * n2 + 0.07 * n3);
        vec3 bed = mix(vec3(0.47,0.39,0.28), vec3(0.60,0.51,0.37), n2) * (0.9 + 0.12 * n3);
        gWet = 1.0 - smoothstep(uWet - 0.25, uWet + 0.25, y + 0.35 * (n1 - 0.5));
        vec3 grass = mix(vec3(0.27,0.34,0.17), vec3(0.52,0.51,0.29), smoothstep(0.25, 0.75, 0.5 * fb(p * 0.35 + 9.0) + 0.5 * fb(p * 0.06))) * (0.72 + 0.35 * n2 + 0.22 * n3);
        vec3 dirt = mix(vec3(0.50,0.37,0.24), vec3(0.64,0.50,0.34), n2) * (0.9 + 0.12 * n3);
        float gr = smoothstep(2.0, 2.7, y + 1.1 * (n1 - 0.5));
        vec3 c = mix(mix(sand, bed, gWet), mix(grass, dirt, 0.55 * smoothstep(0.45, 0.62, n1) * (1.0 - smoothstep(5.0, 8.0, y))), gr);
        float pt = 1.0 - smoothstep(1.3, 2.3, vP + 1.3 * (n2 - 0.5)); c = mix(c, dirt * 1.13, pt * gr);
        diffuseColor.rgb = c;`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.96, 0.42, gWet);")
        .replace("#include <normal_fragment_maps>", `{ vec2 q = vWp.xz; float e = 0.05; float rp = gWet; vec2 k = q * vec2(1.1, 4.2); k.y += 1.5 * ns(q * 0.7);
          float a = fb(k), bx = fb(k + vec2(e * 1.1, 0.0)), bz = fb(k + vec2(0.0, e * 4.2)); vec3 dn = vec3(bx - a, 0.0, bz - a) / e * (0.05 + 0.03 * rp); normal = normalize(normal - (viewMatrix * vec4(dn, 0.0)).xyz * (1.0 / (1.0 + pow(length(cameraPosition - vWp) / 60.0, 2.0)))); }`)
        .replace("#include <emissivemap_fragment>", `{ vec3 V = normalize(cameraPosition - vWp); vec3 nn = normalize(vWn + vec3(0.10 * (ns(vWp.xz * 1.3) - 0.5), 0.0, 0.10 * (ns(vWp.xz * 1.3 + 7.0) - 0.5))); vec3 R = reflect(-V, nn); R.y = abs(R.y) + 0.02;
          float pool = smoothstep(0.46, 0.60, fb(vWp.xz * vec2(0.16, 0.30))); float fr = (0.05 + 0.95 * pow(1.0 - max(dot(nn, V), 0.0), 4.0)) * (0.35 + 0.65 * pool); diffuseColor.rgb *= 1.0 - 0.35 * gWet * pool; totalEmissiveRadiance += gWet * min(fr, 0.8) * skyAt(normalize(R), 2.0);
          totalEmissiveRadiance += uGlow * vec3(1.0, 0.72, 0.22) * (1.0 - smoothstep(0.6, 2.4, vP)) * step(vWp.z, -20.0) * 0.42; }`)
        .replace("#include <opaque_fragment>", `{ vec3 V = normalize(cameraPosition - vWp); vec3 hz = skyAt(normalize(vec3(-V.x, 0.05, -V.z)), 4.0); outgoingLight = mix(outgoingLight, hz, 1.0 - exp(-pow(length(cameraPosition - vWp) * uFog, 1.6))); }
        #include <opaque_fragment>`); };
    return { mat: m, u }; }, [sky, look]);
  u.uWet.value = wet; u.uGain.value = night ? 0.09 : look.gain; u.uGlow.value = glow;
  return <mesh geometry={geo} material={mat} receiveShadow frustumCulled={false} renderOrder={-5} />;
};

// ---- plants: leaf cards, so the edges look like leaves and not like balls
const leafTex = () => cv(256, 256, (c, r) => { for (let i = 0; i < 95; i++) { const a = r() * 6.28, d = 100 * Math.sqrt(r()), g = 95 + 90 * r(); c.save(); c.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); c.rotate(r() * 6.28); c.fillStyle = `rgb(${g * 0.62 | 0},${g | 0},${g * 0.36 | 0})`; c.beginPath(); c.ellipse(0, 0, 19, 7, 0, 0, 7); c.fill(); c.restore(); } });
const frondTex = () => cv(512, 128, (c, r) => { c.lineCap = "round"; for (let i = 0; i < 74; i++) { const x = 14 + i * 6.6, l = 58 * Math.min(1, (i + 6) / 16) * Math.min(1, (80 - i) / 22), g = 105 + 60 * r(); for (const s of [-1, 1]) { c.strokeStyle = `rgb(${g * 0.74 | 0},${g * 0.96 | 0},${g * 0.42 | 0})`; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x, 64); c.lineTo(x + 20, 64 + s * l); c.stroke(); } } c.strokeStyle = "#9a9a52"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 64); c.lineTo(506, 64); c.stroke(); });
const canopy = (n: number, seed: number) => { const r = rng(seed), G: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, el = Math.asin(-0.35 + 1.35 * r()), b = 0.72 + 0.34 * r(), lump = 1 + 0.24 * Math.sin(a * 3 + seed) + 0.12 * Math.sin(a * 5 + el * 4), d = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), g = new THREE.PlaneGeometry(1.35, 1.35);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.2, r() - 0.5).multiplyScalar(1.1)).normalize())); const c = d.clone().multiply(new THREE.Vector3(2.2, 1.55, 2.2)).multiplyScalar(b * lump); g.translate(c.x, c.y, c.z);
    const nn = g.attributes.normal, sh = 0.5 + 0.5 * sst(-1.3, 1.6, c.y), col = new Float32Array(12); for (let k = 0; k < 4; k++) { nn.setXYZ(k, d.x, Math.abs(d.y) * 0.8 + 0.35, d.z); col.set([sh, sh, sh], k * 3); } g.setAttribute("color", new THREE.BufferAttribute(col, 3)); G.push(g); } return mergeGeometries(G); };
const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; return o; };
const put = (o: THREE.InstancedMesh, L: P[], y: number, sy = 1) => { const q = new THREE.Quaternion(), M = new THREE.Matrix4(), C = new THREE.Color(); L.forEach((p, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.r); M.compose(new THREE.Vector3(p.x, ground(p.x, p.z) + y * p.s, p.z), q, new THREE.Vector3(p.s, p.s * sy, p.s)); o.setMatrixAt(i, M); const k = 0.72 + 0.45 * h2(i, 77); o.setColorAt(i, C.setRGB(k * (0.9 + 0.3 * h2(i, 78)), k, k * 0.92)); }); o.instanceMatrix.needsUpdate = true; return o; };
const flat = <T extends THREE.Material>(m: T) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); }; return m; };
const bladeTex = () => cv(128, 128, (c, r) => { for (let i = 0; i < 46; i++) { const o = (r() + r() + r()) / 3 * 2 - 1, x = 64 + 62 * o, g = 150 + 80 * r(), h = (45 + 75 * r()) * (1 - 0.75 * Math.abs(o)); c.strokeStyle = `rgb(${g * 0.68 | 0},${g * 0.74 | 0},${g * 0.38 | 0})`; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, 128); c.quadraticCurveTo(x, 128 - h * 0.6, x + 34 * (r() - 0.5), 128 - h); c.stroke(); } });
export const Plants = ({ t, front }: { t: number; front: number | null }) => {
  const o = useMemo(() => { const lm = flat(new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, vertexColors: true })), bark = new THREE.MeshStandardMaterial({ color: "#6d5a45", roughness: 0.9 });
    const trunk = new THREE.CylinderGeometry(0.16, 0.3, 5, 6); trunk.translate(0, 2.2, 0);
    const third = Math.floor(TREES.length / 2), A = TREES.slice(0, third), B = TREES.slice(third);
    const cr = (L: P[], s: number) => { const g = canopy(80, s); g.scale(1.35, 1.35, 1.35); return put(inst(g, lm, L.length), L, 5.6); };
    const fr: THREE.BufferGeometry[] = []; for (let i = 0; i < 17; i++) { const g = new THREE.PlaneGeometry(4.6, 1.5, 8, 2), p = g.attributes.position, up = 0.75 - 0.085 * i, a = i * 2.4; for (let k = 0; k < p.count; k++) { const u = (p.getX(k) + 2.3) / 4.6, v = p.getY(k), th = up - 1.75 * u; let x = 0, y = 0; for (let m = 0; m < 6; m++) { const w = up - 1.75 * u * m / 6; x += Math.cos(w) * u * 4.6 / 6; y += Math.sin(w) * u * 4.6 / 6; } void th; const dr = -0.5 * Math.abs(v); p.setXYZ(k, x * Math.cos(a) - v * Math.sin(a), y + dr, x * Math.sin(a) + v * Math.cos(a)); } g.computeVertexNormals(); const nn = g.attributes.normal; for (let k = 0; k < nn.count; k++) nn.setXYZ(k, nn.getX(k) * 0.3, 1, nn.getZ(k) * 0.3); fr.push(g); }
    const cur = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.6, 0), new THREE.Vector3(0.1, 5, 0), new THREE.Vector3(1.5, 9.4, 0)), tg = new THREE.TubeGeometry(cur, 12, 0.2, 7), crown = mergeGeometries(fr); crown.translate(1.5, 9.3, 0);
    const pt = inst(tg, new THREE.MeshStandardMaterial({ color: "#8b7a63", roughness: 0.9 }), PALMS.length), pc = inst(crown, flat(new THREE.MeshStandardMaterial({ map: frondTex(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6 })), PALMS.length);
    const tu = mergeGeometries([0, 1.05, 2.1].map((a) => { const g = new THREE.PlaneGeometry(1.5, 0.85); g.translate(0, 0.38, 0); g.rotateY(a); const n = g.attributes.normal; for (let k = 0; k < 4; k++) n.setXYZ(k, 0, 1, 0); return g; })), tm = put(inst(tu, flat(new THREE.MeshStandardMaterial({ map: bladeTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 })), TUFTS.length), TUFTS, 0); tm.castShadow = false;
    return { st: [tm, cr(A, 5), cr(B, 31), put(inst(trunk, bark, TREES.length), TREES, 0), put(inst(canopy(46, 8), lm, BUSHES.length), BUSHES, 0.9)], pt, pc }; }, []);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  PALMS.forEach((p, i) => { const hit = front === null ? 0 : sst(0, 9, p.z - front), b = 0.025 * Math.sin(t * 1.4 + i * 1.7); e.set(-0.42 * hit + b, p.r, b * 0.7, "XYZ"); q.setFromEuler(e); M.compose(new THREE.Vector3(p.x, ground(p.x, p.z), p.z), q, new THREE.Vector3(p.s, p.s, p.s)); o.pt.setMatrixAt(i, M); o.pc.setMatrixAt(i, M); });
  o.pt.instanceMatrix.needsUpdate = o.pc.instanceMatrix.needsUpdate = true;
  return <>{o.st.map((m, i) => <primitive key={i} object={m} />)}<primitive object={o.pt} /><primitive object={o.pc} /></>;
};

// ---- houses: 1907 = wood on stilts with palm thatch, 2004 = painted walls with metal roofs
const plank = () => cv(256, 256, (c, r) => { for (let i = 0; i < 16; i++) { const k = 150 + 70 * r(); c.fillStyle = `rgb(${k},${k * 0.95},${k * 0.88})`; c.fillRect(i * 16, 0, 15, 256); c.fillStyle = "rgba(30,20,10,.55)"; c.fillRect(i * 16 + 14.5, 0, 1.6, 256); } });
const metal = () => cv(256, 256, (c, r) => { for (let i = 0; i < 32; i++) { const g = c.createLinearGradient(i * 8, 0, i * 8 + 8, 0); g.addColorStop(0, "#8f8f8f"); g.addColorStop(0.5, "#f2f2f2"); g.addColorStop(1, "#8f8f8f"); c.fillStyle = g; c.fillRect(i * 8, 0, 8, 256); } for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(120,62,30,${0.05 + 0.18 * r()})`; c.fillRect(r() * 256, r() * 200, 6 + 20 * r(), 20 + 70 * r()); } });
const thatch = () => cv(256, 256, (c, r) => { c.fillStyle = "#8d7750"; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const k = 90 + 100 * r(); c.strokeStyle = `rgba(${k * 1.1 | 0},${k * 0.92 | 0},${k * 0.62 | 0},.7)`; const x = r() * 256, y = Math.floor(r() * 7) * 38 + r() * 12; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5 * (r() - 0.5), y + 30); c.stroke(); } for (let k = 0; k < 7; k++) { c.fillStyle = "rgba(30,20,8,.28)"; c.fillRect(0, k * 38 + 36, 256, 5); } });
const gable = (W: number, D: number, h: number, ov: number) => { const g = new THREE.BufferGeometry(), a = W / 2 + ov, d = D / 2 + ov, th = 0.14, y0 = -ov * h / (D / 2), P = [-a, y0, d, a, y0, d, a, h, 0, -a, h, 0, a, y0, -d, -a, y0, -d, -a, h, 0, a, h, 0].map((v, i) => v + (i % 3 === 1 ? th : 0)), U = [0, 0, 2, 0, 2, 1, 0, 1, 0, 0, 2, 0, 2, 1, 0, 1]; g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); g.computeVertexNormals(); return g; };
const tri = (W: number, D: number, h: number) => { const g = new THREE.BufferGeometry(), a = W / 2 - 0.02, d = D / 2; g.setAttribute("position", new THREE.Float32BufferAttribute([a, 0, d, a, 0, -d, a, h, 0, -a, 0, -d, -a, 0, d, -a, h, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 0.5, 0, 0, 1, 0, 0.5, 0.5], 2)); g.computeVertexNormals(); return g; };
const TX: Record<string, THREE.Texture> = {}; const once = (k: string, f: () => THREE.Texture) => TX[k] ?? (TX[k] = f());
const WALL = ["#b9d0c8", "#e6d9b4", "#d9a88c", "#c5cfdb", "#dcdccf", "#a9c0a2"], ROOF = ["#d08a6c", "#c9cdce", "#b8806a", "#a8b8be", "#d0a880"];
export const House = ({ i, old, lit = 0 }: { i: number; old: boolean; lit?: number }) => {
  const m = useMemo(() => { const W = 6.4, D = 5, wl = 2.7, h = old ? 2.9 : 1.75, base = old ? 1.25 : 0.35; return { W, D, wl, base, h, roof: gable(W, D, h, old ? 0.8 : 0.75), tri: tri(W, D, h), tx: { p: once("p", plank), r: old ? once("t", thatch) : once("m", metal) } }; }, [old]);
  const wall = old ? ["#8a6a48", "#7d6145", "#977551"][i % 3] : WALL[i % 6], dark = old ? "#3b2a1b" : ["#5a3b26", "#2f5a63", "#6b2f28"][i % 3], win = lit ? "#ffcf7a" : "#26323a";
  const B = ({ p, s, c, map }: { p: [number, number, number]; s: [number, number, number]; c: string; map?: THREE.Texture }) => <mesh position={p} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} map={map} roughness={0.85} /></mesh>;
  return <group>
    {old ? [-2.8, 0, 2.8].map((x) => [-2.1, 2.1].map((z) => <B key={x + "" + z} p={[x, 0.3, z]} s={[0.24, 2, 0.24]} c="#4b3826" />)) : <B p={[0, 0.05, 0]} s={[m.W + 0.3, 0.7, m.D + 0.3]} c="#9b9488" />}
    <B p={[0, m.base + m.wl / 2, 0]} s={[m.W, m.wl, m.D]} c={wall} map={m.tx.p} />
    <group position={[0, m.base + m.wl, 0]}><mesh geometry={m.roof} castShadow receiveShadow><meshStandardMaterial map={m.tx.r} color={old ? "#d8c7a0" : ROOF[i % 5]} side={THREE.DoubleSide} roughness={old ? 1 : 0.55} metalness={old ? 0 : 0.15} /></mesh><mesh geometry={m.tri} castShadow><meshStandardMaterial map={m.tx.p} color={wall} side={THREE.DoubleSide} /></mesh></group>
    {[1, -1].map((s) => <React.Fragment key={s}><B p={[0.3, m.base + 1.05, s * (m.D / 2 + 0.03)]} s={[1, 2.1, 0.1]} c={dark} />{[-1.9, 2.2].map((x) => <React.Fragment key={x}><B p={[x, m.base + 1.5, s * (m.D / 2 + 0.03)]} s={[1.25, 1.15, 0.1]} c={dark} /><mesh position={[x, m.base + 1.5, s * (m.D / 2 + 0.09)]}><planeGeometry args={[1, 0.9]} /><meshBasicMaterial color={win} side={THREE.DoubleSide} /></mesh></React.Fragment>)}</React.Fragment>)}
    <B p={[0, m.base - 0.02, m.D / 2 + 0.9]} s={[m.W * 0.8, 0.14, 1.8]} c={old ? "#6d5338" : "#a59d90"} />
  </group>; };
// after the wave reaches a house it lifts, turns and goes with the water
export const Village = ({ old, hitAt, t, surf, lit = 0 }: { old: boolean; lit?: number; hitAt: ((z: number) => number) | null; t: number; surf: (x: number, z: number) => number }) => <>{HOUSES.map((h, i) => {
  const u = hitAt ? Math.max(0, t - hitAt(h.z) - 0.12) : 0, k = sst(0, 1.3, u), dz = -5.5 * u * k, x = h.x + (h2(i, 8) - 0.5) * 4 * k * u, z = h.z + dz, y0 = ground(h.x, h.z), y = u ? y0 + (Math.max(y0, surf(x, z)) - y0 - 2.6 - 0.45 * u) * k : y0;
  return <group key={i + (old ? "o" : "n")} position={[x, y, z]} scale={h.s} rotation={[(h2(i, 5) - 0.7) * 0.55 * k, h.r + (h2(i, 6) - 0.5) * 1.5 * k, (h2(i, 7) - 0.5) * 0.8 * k]}><House i={i} old={old} lit={lit && i % 3 !== 1 ? 1 : 0} /></group>; })}</>;

// ---- fish left on the wet sand (drawn bigger than life so they read on a phone)
export const Fish = ({ t, vis }: { t: number; vis: (z: number) => number }) => {
  const o = useMemo(() => { const b = new THREE.SphereGeometry(1, 36, 20), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 1 - 0.62 * Math.pow(Math.max(0, -x), 1.4); p.setXYZ(i, x * 0.42, p.getY(i) * 0.16 * k, p.getZ(i) * 0.075 * k); }
    const c: number[] = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.16, x = p.getX(i), up = sst(0.05, 0.6, y), eye = Math.hypot(x - 0.3, p.getY(i) - 0.035) < 0.032, gill = Math.abs(x - 0.2 + 1.5 * y * y * 0.03) < 0.013, bar = up * (0.75 + 0.25 * Math.sin(x * 42)), k = eye ? 0.03 : gill ? 0.38 : 0.74 - 0.46 * bar + 0.05 * Math.sin(x * 90) * Math.sin(y * 14); c.push(k * (1 - 0.22 * up), k * (1 - 0.04 * up), k * (1 + 0.04 * up)); } b.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); b.computeVertexNormals();
    const fin = (pts: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pts.length / 3 * 2).fill(0), 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(pts.length).fill(0.5), 3)); g.computeVertexNormals(); return g; };
    const g = mergeGeometries([b.toNonIndexed(), fin([-0.34, 0, 0, -0.62, 0.17, 0, -0.52, 0, 0, -0.34, 0, 0, -0.52, 0, 0, -0.62, -0.17, 0, 0.1, 0.13, 0, -0.14, 0.11, 0, -0.08, 0.23, 0])]);
    return inst(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05, side: THREE.DoubleSide, emissive: new THREE.Color("#4d5a62"), emissiveIntensity: 0.3 }), FISH.length); }, []);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  FISH.forEach((f, i) => { const k = (t * (0.55 + 0.5 * h2(i, 41)) + h2(i, 42) * 5) % 1.7, j = k < 0.42 ? Math.sin(k / 0.42 * Math.PI) : 0, w = Math.sin(k * 34) * j, s = Math.max(1e-4, f.s * vis(f.z)); e.set(Math.PI / 2 + 0.5 * w, 0, f.r + 0.6 * w + 0.35 * Math.floor((t * (0.55 + 0.5 * h2(i, 41)) + h2(i, 42) * 5) / 1.7), "XYZ"); q.setFromEuler(e); M.compose(new THREE.Vector3(f.x, ground(f.x, f.z) + 0.07 + 0.26 * j, f.z), q, new THREE.Vector3(s, s, s)); o.setMatrixAt(i, M); });
  o.instanceMatrix.needsUpdate = true; return <primitive object={o} />;
};
