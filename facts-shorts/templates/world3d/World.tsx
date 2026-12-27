// Ready-made 3D layers for a Scene: <GlobeShot> (real-map Earth) and <SeaShot> (open sea). See references/world3d.md.
import * as THREE from "three";
import React, { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { Cam, W, H } from "./geo";
import { EarthTex, GlobeWorld } from "./Globe";
import { Look, SeaDef, seaCamera } from "./sea";
import { SkyDome, Water } from "./Water";
THREE.ColorManagement.enabled = false;

const load = (file: string, kind: "map" | "ids" | "data") => new Promise<THREE.Texture>((res, rej) =>
  new THREE.TextureLoader().load(staticFile(`world/${file}`), (t) => {
    t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping;
    if (kind === "map") { t.anisotropy = 16; t.minFilter = THREE.LinearMipmapLinearFilter; }
    else { t.generateMipmaps = false; t.minFilter = kind === "ids" ? THREE.NearestFilter : THREE.LinearFilter; if (kind === "ids") t.magFilter = THREE.NearestFilter; }
    res(t);
  }, undefined, () => rej(new Error(`missing texture world/${file}: run anim.py world <story>`))));

export type WorldTex = { earth: EarthTex | null; sky: Record<string, THREE.Texture> };
// Load only what the Short uses: useWorld({ earth: true, skies: ["overcast_soil"] }). null until loaded (the render waits).
export const useWorld = ({ earth = true, skies = [] }: { earth?: boolean; skies?: Look["sky"][] }): WorldTex | null => {
  const [tex, setTex] = useState<WorldTex | null>(null);
  const [handle] = useState(() => delayRender("world textures", { timeoutInMilliseconds: 240000 }));
  useEffect(() => { (async () => {
    const e = earth ? await Promise.all([load("earth_16k.jpg", "map"), load("countries_16k.png", "ids"), load("height_8k.png", "data"), load("borderdist_16k.png", "data"), load("coastsd_16k.png", "data")]) : null;
    const s = await Promise.all(skies.map((k) => load(`sky/${k}.jpg`, "map")));
    setTex({ earth: e && { map: e[0], ids: e[1], height: e[2], dist: e[3], coast: e[4] }, sky: Object.fromEntries(skies.map((k, i) => [k, s[i]])) });
    continueRender(handle);
  })().catch((err) => { throw err; }); }, [handle]);
  return tex;
};

type GlobeProps = Omit<React.ComponentProps<typeof GlobeWorld>, "tex">;
export const GlobeShot = ({ tex, opacity = 1, ...p }: GlobeProps & { tex: WorldTex | null; opacity?: number; cam: Cam }) =>
  !tex?.earth || opacity <= 0.001 ? null : (
    <div style={{ position: "absolute", inset: 0, opacity }}>
      <ThreeCanvas width={W} height={H} gl={{ antialias: true, alpha: true }} style={{ position: "absolute" }}><GlobeWorld tex={tex.earth} {...p} /></ThreeCanvas>
    </div>);

const Rig = ({ sea, t }: { sea: SeaDef; t: number }) => {
  const { camera } = useThree(), c = seaCamera(sea, t), p = camera as THREE.PerspectiveCamera;
  p.fov = c.fov; p.near = c.near; p.far = c.far; p.aspect = W / H; p.position.copy(c.position); p.quaternion.copy(c.quaternion); p.updateProjectionMatrix(); p.updateMatrixWorld(); return null;
};
// children = boats, people, <Spray>. id must differ per sea (a new sea gets a new canvas)
export const SeaShot = ({ id, sea, tex, t, opacity = 1, children }: { id: string; sea: SeaDef; tex: WorldTex | null; t: number; opacity?: number; children?: React.ReactNode }) => {
  const L = sea.look, sky = tex?.sky[L.sky];
  if (!tex || opacity <= 0.001) return null;
  if (!sky) throw new Error(`sky ${L.sky} not loaded: add it to useWorld({ skies: [...] })`);
  return <div style={{ position: "absolute", inset: 0, opacity }}>
    <ThreeCanvas key={id} width={W} height={H} flat linear gl={{ antialias: true }} style={{ position: "absolute" }}>
      <Rig sea={sea} t={t} /><SkyDome sea={sea} sky={sky} />
      <hemisphereLight args={["#dfeaf6", "#33505c", L.amb * 1.3]} />
      <directionalLight position={[L.sun[0] * 100, L.sun[1] * 100, L.sun[2] * 100]} intensity={L.keyI} color={L.key} />
      <directionalLight position={[-40, 60, 120]} intensity={0.8} color="#cfe0f0" />
      <Water sea={sea} sky={sky} t={t} />{children}
    </ThreeCanvas>
  </div>;
};
