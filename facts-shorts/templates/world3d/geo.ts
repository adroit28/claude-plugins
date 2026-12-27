import * as THREE from "three";

export const D2R = Math.PI / 180;

// lat/lon (deg) -> point on a sphere, matching three's SphereGeometry + an equirect texture.
export const ll = (lat: number, lon: number, r = 1) => {
  const phi = (lon + 180) * D2R, c = Math.cos(lat * D2R);
  return new THREE.Vector3(-Math.cos(phi) * c * r, Math.sin(lat * D2R) * r, Math.sin(phi) * c * r);
};

export type Cam = { lat: number; lon: number; dist: number; tilt: number; heading: number; fov?: number; tr?: number };
export const W = 1080, H = 1920;

// Camera looking at (lat, lon) from `dist` (earth radii), tilted `tilt` deg from straight down,
// screen-up pointing `heading` deg east of north.
export const camPose = (c: Cam) => {
  const T = ll(c.lat, c.lon, c.tr ?? 1);
  const U = T.clone().normalize();
  const north = new THREE.Vector3(0, 1, 0).sub(U.clone().multiplyScalar(U.y)).normalize();
  const east = new THREE.Vector3().crossVectors(north, U).normalize();
  const h = c.heading * D2R, t = c.tilt * D2R;
  const F = north.clone().multiplyScalar(Math.cos(h)).add(east.clone().multiplyScalar(Math.sin(h)));
  const pos = T.clone().add(U.clone().multiplyScalar(Math.cos(t)).sub(F.clone().multiplyScalar(Math.sin(t))).multiplyScalar(c.dist));
  const up = F.clone().multiplyScalar(Math.cos(t)).add(U.clone().multiplyScalar(Math.sin(t)));
  return { pos, up, target: T, fov: c.fov ?? 30 };
};

// the globe sits this many px above the middle, clear of the captions
export const GLOBE_UP = 120;
export const NEAR = (c: Cam) => Math.max(0.00005, Math.min(0.0005, c.dist * 0.1));

export const makeCamera = (c: Cam) => {
  const p = camPose(c);
  const cam = new THREE.PerspectiveCamera(p.fov, W / H, NEAR(c), 100);
  cam.position.copy(p.pos); cam.up.copy(p.up); cam.lookAt(p.target);
  cam.setViewOffset(W, H, 0, GLOBE_UP, W, H); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  return cam;
};

// screen position of a lat/lon for HTML labels (null when on the far side)
export const project = (cam: THREE.PerspectiveCamera, lat: number, lon: number, r = 1.0) => {
  const p = ll(lat, lon, r);
  const toCam = cam.position.clone().sub(p);
  if (toCam.dot(p.clone().normalize()) < -1e-6) return null;
  const v = p.clone().project(cam);
  if (v.z > 1) return null;
  return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H };
};

// the meridian the optional route line runs along (applyLook latA/latB/lineOn)
export const LON = 77.5513;

// smooth globe camera through keys [t, lat, lon (unwrapped), dist, tilt, heading]; distance eases in log space so a zoom feels even
export type Key = [number, number, number, number, number, number];
export const globePath = (K: Key[]) => (t: number): Cam => {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1] ?? K[i], u = Math.max(0, Math.min(1, (t - a[0]) / Math.max(1e-6, b[0] - a[0]))), e = u * u * (3 - 2 * u);
  const f = (k: number) => a[k] + (b[k] - a[k]) * e;
  return { lat: f(1), lon: f(2), dist: Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * e), tilt: f(4), heading: f(5) };
};
