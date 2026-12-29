// Worked example (not imported): the whole rahul-borewell v2 scene. It needs that Short's words.json.
import React from "react";
import { AbsoluteFill } from "remotion";
import { at, Bed as Bed0, lineStart, ramp, Sfx as Sfx0 } from "../../kit";
import { DURATION_S } from "../../timing";
import { useHumans, useWorld } from "..";
import { AirPipe, Bucket, BucketCam, Callers, Cam, dayNo, downY, Drops, FillShot, FLOOR, Food, Hammer, Hang, Loop, mix, NightPit, Out, Room, TFLOOR, TUN, TunnelShot, V3, Worker } from ".";
import { From0, O, Opening, TOP } from "./example-opening";
export const BACKGROUND = "#060403"; export const LIVE_BG = false;
// one master level for all the sounds, so the voice stays on top
const MIX = 0.78, Bed = (p: React.ComponentProps<typeof Bed0>) => <Bed0 {...p} vol={(x) => MIX * p.vol(x)} />, Sfx = (p: React.ComponentProps<typeof Sfx0>) => <Sfx0 {...p} vol={MIX * (p.vol ?? 0.5)} />;
const F = FLOOR, L = (n: number) => lineStart(`L${n}`), smooth = (x: number) => x * x * (3 - 2 * x), S = Math.sin;
const C = { l2: L(2) - 0.12, l3: L(3) - 0.12, l4: L(4) - 0.1, l5: L(5) - 0.08, alone: at("L5", "aur", 2) - 0.12, l6: L(6) - 0.1, l7: L(7) - 0.1, l8: L(8) - 0.1, l9: L(9) - 0.06, l10: L(10) - 0.1, close: at("L10", "aakhri") - 0.35, l11: L(11) - 0.1, l12: L(12) - 0.1 };
const T = { feet: at("L1", "60"), din: at("L1", "4"), oxy: at("L3", "oxygen"), rope: at("L3", "rassi"), log: at("L6", "500"), rock: at("L9", "chattaan"), three: at("L9", "3"), day: at("L10", "ek"), zinda: at("L11", "zinda"), full: at("L12", "taaki") - 0.1, back: DURATION_S - 1.3 };
// footsteps while he runs (two per stride), and the moment the camera passes each storey
const STEPS = [0.02, 0.34, 0.66, 0.98, ...[-0.46, -0.14].map((x) => O.slip1 + x), ...[1, 2, 3, 4, 5, 6, 7].map((i) => O.slip2 - 0.32 * i - 0.04)].filter((x) => x < O.map || (x > O.run && x < O.dive) || x > O.play);
const FLOORT = [1, 2, 3, 4, 5, 6].map((n) => { let x = O.down; while (downY(x, O.down, O.end + 0.1) > -n * 2.75 + 0.6 && x < O.end - 0.05) x += 0.02; return x; });
// hammer blows: steady, a little uneven, off the key words
const HITS = Array.from({ length: 11 }, (_, i) => C.l10 + 0.55 + i * 0.66 + 0.06 * S(i * 2.3));
const swing = (t: number, off = 0) => { const h = HITS.map((x) => x + off), n = h.findIndex((x) => x > t), a = n <= 0 ? h[0] - 0.66 : h[n - 1], b = n < 0 ? h[h.length - 1] : n === 0 ? h[0] : h[n], u = Math.min(1, Math.max(0, (t - a) / (b - a || 1))); return n < 0 ? Math.max(0.25, 1 - (t - b) * 2) : u < 0.55 ? 1 - smooth(u / 0.55) : u < 0.78 ? 0 : Math.pow((u - 0.78) / 0.22, 2); };
// worker frame (faces -x): local x -> world z*-1..., helper from world to his own frame
const loc = (w: V3, p: V3, face: number): V3 => { const dx = p[0] - w[0], dz = p[2] - w[2], c = Math.cos(face), s = S(face); return [dx * c - dz * s, p[1] - (w[1] - 0.56), dx * s + dz * c]; };
const Label = ({ t, a, b, big, small, top = 250 }: { t: number; a: number; b: number; big: string; small?: string; top?: number }) => { const o = ramp(t, a, a + 0.22) * (1 - ramp(t, b - 0.25, b)); return o <= 0.001 ? null : <div style={{ position: "absolute", left: 0, right: 0, top: top + 26 * (1 - ramp(t, a, a + 0.35)), textAlign: "center", opacity: o, fontFamily: "Anton", color: "#fff4dc", textShadow: "0 4px 26px rgba(0,0,0,.9), 0 2px 5px rgba(0,0,0,.9)" }}><div style={{ fontSize: 132, lineHeight: 1.08, letterSpacing: 2 }}>{big}</div>{small && <div style={{ fontSize: 58, letterSpacing: 5, color: "#ffcf7d" }}>{small}</div>}<div style={{ margin: "14px auto 0", height: 6, borderRadius: 3, background: "#ffb949", width: 330 * ramp(t, a + 0.1, a + 0.6) }} /></div>; };
const CamFrame = ({ t }: { t: number }) => <AbsoluteFill><div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 74% 62% at 50% 44%, transparent 55%, rgba(0,0,0,.82) 100%)" }} /><div style={{ position: "absolute", inset: 0, opacity: 0.13, background: "repeating-linear-gradient(0deg, #000 0 3px, transparent 3px 8px)", backgroundPositionY: (t * 34) % 8 }} />
  {[[70, 190, "8px 0 0 8px"], [890, 190, "8px 8px 0 0"], [70, 1500, "0 0 8px 8px"], [890, 1500, "0 8px 8px 0"]].map(([x, y, w], i) => <div key={i} style={{ position: "absolute", left: x as number, top: y as number, width: 120, height: 120, borderStyle: "solid", borderColor: "#e9f2ec", borderWidth: w as string, opacity: 0.8 }} />)}
  <div style={{ position: "absolute", left: 104, top: 226, display: "flex", alignItems: "center", gap: 20, fontFamily: "Barlow", fontSize: 58, letterSpacing: 4, color: "#eef5f0", textShadow: "0 2px 10px #000" }}><div style={{ width: 32, height: 32, borderRadius: 16, background: "#ff3b30", opacity: 0.35 + 0.65 * (0.5 + 0.5 * S(t * 5)) }} />RESCUE CAMERA</div></AbsoluteFill>;
const keyCam = (t: number, K: [number, Cam][], e = smooth): Cam => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ramp(t, K[i][0], K[i + 1][0], 0, 1, e)); };
export const Overlays = ({ t }: { t: number }) => { const tex = useWorld({ earth: true, skies: ["kloppenheim_06", "qwantani_dusk_2"] }), men = useHumans(); if (!tex || !men) return null;
  const on = (a: number, b: number) => t >= a && t < b;
  // L7 water and bucket
  const wx = 0.31, water = ramp(t, C.l7, C.l8, 0.025, 0.12, (x) => x), by = F + 0.06 + 1.55 * (1 - ramp(t, at("L7", "upar") - 0.5, C.l8 - 0.15, 0, 1, smooth)), B: V3 = [wx, by, 0.0];
  // L9-L10 tunnel
  const drilling = on(C.l9, T.rock), see = ramp(t, T.three - 0.55, T.three + 0.25) * (1 - ramp(t, C.l10 - 0.02, C.l10)), wear = ramp(t, C.l10, C.l11, 1.72, 1.28, (x) => x), face = t < C.l10 ? 1.72 : wear;
  const dw: V3 = [face + 1.42, TFLOOR, -0.3], df = -Math.PI / 2;
  const driller: Worker = { kind: "young", at: dw, face: df, lean: 0.3, pitch: -0.05, yaw: -0.2, arms: { L: loc(dw, [face + 0.98, TUN.y - 0.16, -0.2], df), R: loc(dw, [face + 1.18, TUN.y + 0.03, -0.2], df) } as never };
  driller.arms = { L: [[-0.5, 0.95, 0.1], loc(dw, [face + 0.94, TUN.y - 0.1, -0.16], df)], R: [[0.5, 0.95, 0], loc(dw, [face + 1.2, TUN.y + 0.06, -0.22], df)], curl: 1.0, bend: 0.1 };
  const pair = [[0.36, 0], [-0.4, 0.33]].map(([z, off], i) => { const w: V3 = [face + 1.02 + 0.12 * i, TFLOOR, z], sw = swing(t, off), tip: V3 = [face + 0.17, TUN.y + 0.06 - 0.16 * i, z * 0.3], ch: V3 = [tip[0] + 0.24, tip[1] + 0.03, tip[2] + 0.02], grip: V3 = [ch[0] + 0.27, ch[1] + 0.02 + 0.2 * (1 - sw), ch[2]], hold: V3 = [ch[0] - 0.05, ch[1] - 0.005, ch[2]], sideHold = i === 0;
    const A = sideHold ? { L: [[-0.55, 1.0, 0], loc(w, grip, df)], R: [[0.55, 0.9, 0.1], loc(w, hold, df)] } : { L: [[-0.55, 1.0, 0], loc(w, hold, df)], R: [[0.55, 0.9, 0.1], loc(w, grip, df)] };
    return { w: { kind: "young", at: w, face: df, lean: 0.26 + 0.05 * sw, pitch: 0.05, arms: { ...A, curl: 1.1, bend: 0.1 } } as Worker, ph: i * 2, tool: <Hammer key={i} grip={grip} swing={sw} chisel={ch} tip={tip} />, tip }; });
  // L12 -> frame 0: the filled hole dissolves into the open one, same framing
  const loop = ramp(t, T.back + 0.45, DURATION_S - 0.12, 0, 1, smooth);
  return <AbsoluteFill>
    {t < C.l3 && <Opening t={t} tex={tex} />}
    {on(C.l3, C.l4) && <Room t={t} look={[-0.16 - 0.1 * ramp(t, T.rope, T.rope + 0.6), 0.1 + 0.3 * ramp(t, T.rope + 0.2, T.rope + 1)]} cam={mix({ pos: [0.02, F + 1.45, 1.42], to: [-0.01, F + 0.72, -0.2], fov: 58 }, { pos: [0.03, F + 1.36, 1.28], to: [-0.01, F + 0.72, -0.2], fov: 57 }, ramp(t, C.l3, C.l4, 0, 1, smooth))}><AirPipe t={t} /><Food t={t} y={F + 0.86 + 1.9 * (1 - ramp(t, C.l3 + 0.5, at("L3", "kele") + 0.25, 0, 1, smooth))} /></Room>}
    {on(C.l4, C.l5) && <Room t={t} look={[-0.06 + 0.1 * ramp(t, at("L4", "lekin"), at("L4", "lekin") + 0.8), 0.6 * ramp(t, C.l4 + 0.7, C.l4 + 1.5) - 0.75 * ramp(t, at("L4", "lekin"), at("L4", "lekin") + 1)]} cam={mix({ pos: [-0.12, F + 1.32, 1.32], to: [0.07, F + 0.7, -0.2], fov: 56 }, { pos: [-0.08, F + 1.24, 1.18], to: [0.08, F + 0.7, -0.2], fov: 55 }, ramp(t, C.l4, C.l5, 0, 1, smooth))}><AirPipe t={t} /><Loop t={t} t0={at("L4", "kheenchne")} y={F + 0.6 + 1.9 * (1 - ramp(t, C.l4, at("L4", "kheenchne") + 0.5, 0, 1, smooth))} /></Room>}
    {on(C.l5, C.alone) && <Callers t={t} cam={mix({ pos: [0.03, -1.75, 0.04], to: [0, 0.4, 0], fov: 50 }, { pos: [0.02, -2.5, 0.03], to: [0, 0.4, 0], fov: 50 }, ramp(t, C.l5, C.alone, 0, 1, smooth))} />}
    {on(C.alone, C.l6) && <Room t={t} lamp={0.72} look={[0.06, 0.1]} cam={mix({ pos: [0.36, F + 1.12, 1.12], to: [0.0, F + 0.55, -0.28], fov: 50 }, { pos: [0.3, F + 1.02, 0.84], to: [0, F + 0.62, -0.28], fov: 45 }, ramp(t, C.alone, C.l6, 0, 1, smooth))}><AirPipe t={t} /></Room>}
    {on(C.l6, C.l7) && <NightPit t={t} tex={tex} depth={ramp(t, C.l6 + 0.2, C.l7 - 0.5, 3, 18.6, smooth)} cam={mix({ pos: [1.5, 13, 17], to: [6.6, -1, 0], fov: 62 }, { pos: [3.2, 14.5, 11.5], to: [8.2, -6, 0], fov: 62 }, ramp(t, C.l6, C.l7, 0, 1, smooth))} />}
    {on(C.l7, C.l8) && <Room t={t} water={water} look={[0.02 - 0.2 * ramp(t, 35.5, 36.2), 0.1 + 0.35 * ramp(t, 35.6, 36.4)]} cam={mix({ pos: [0.2, F + 1.3, 1.28], to: [0.02, F + 0.36, -0.12], fov: 56 }, { pos: [0.18, F + 1.42, 1.2], to: [0.04, F + 0.42, -0.1], fov: 55 }, ramp(t, C.l7, C.l8, 0, 1, smooth))}><Drops t={t} /><Bucket p={B} /><Hang end={[B[0], B[1] + 0.35, B[2]]} t={t} top={7} sway={0.015} r={0.008} /></Room>}
    {on(C.l8, C.l9) && <><BucketCam t={t} t0={C.l8 + 0.1} cam={mix({ pos: [0.1, F + 1.78, 0.74], to: [0.09, F + 0.22, 0.07], fov: 62 }, { pos: [0.1, F + 1.64, 0.7], to: [0.09, F + 0.23, 0.07], fov: 59 }, ramp(t, C.l8, C.l9, 0, 1, smooth))} /><CamFrame t={t} /></>}
    {on(C.l9, C.l10) && <TunnelShot t={t} face={face} op={1 - 0.62 * see} drill={drilling ? 2 : 1} workers={see > 0.02 ? [] : [{ w: driller, ph: 1 }]} hits={drilling ? Array.from({ length: 9 }, (_, i) => C.l9 + i * 0.15) : Array.from({ length: 9 }, (_, i) => C.l9 + i * 0.15)} hitAt={() => [face + 0.15, TUN.y - 0.06, -0.2]} cam={keyCam(t, [[C.l9, { pos: [5.0, TUN.y + 0.26, 0.42], to: [1.7, TUN.y - 0.08, -0.2], fov: 58 }], [T.three + 0.4, { pos: [3.35, TUN.y + 0.16, 0.2], to: [1.2, TUN.y - 0.08, 0], fov: 52 }], [C.l10, { pos: [3.15, TUN.y + 0.15, 0.17], to: [1.2, TUN.y - 0.08, 0], fov: 52 }]])} />}
    {on(C.l10, C.l11) && <TunnelShot t={t} face={face} drill={-1} workers={pair} hits={HITS} hitAt={() => pair[0].tip} cam={mix({ pos: [face + 3.3, TUN.y + 0.3, 0.16], to: [face + 0.2, TUN.y - 0.08, 0], fov: 50 }, { pos: [face + 2.35, TUN.y + 0.34, -0.06], to: [face + 0.2, TUN.y - 0.06, 0], fov: 50 }, ramp(t, C.l10, C.l11, 0, 1, smooth))}>{pair.map((p) => p.tool)}</TunnelShot>}
    {on(C.l11, C.l12) && <Out t={t} t0={C.l11} tz={T.zinda} tex={tex} cam={(() => { const x = 7.6 + 0.58 * (t - C.l11), P = F - 0.28; return mix({ pos: [x + 5.6, P + 2.9, 3.0], to: [x + 0.2, P + 1.0, 0], fov: 50 }, { pos: [x + 0.32, P + 2.0, 2.55], to: [x + 0.28, P + 1.12, 0], fov: 50 }, ramp(t, C.l11 + 0.3, T.zinda + 0.5, 0, 1, smooth)); })()} />}
    {t >= C.l12 && loop < 1 && <FillShot t={t} t0={C.l12 - 0.2} t1={T.full} tex={tex} cam={mix({ pos: [0.75, 2.3, 2.5], to: [0, 0.25, -0.35], fov: 50 }, TOP, ramp(t, C.l12, T.back + 0.8, 0, 1, smooth))} />}
    {loop > 0 && <div style={{ position: "absolute", inset: 0, opacity: loop }}><From0 t={t - DURATION_S} tex={tex} /></div>}
    <Label t={t} a={O.map + 0.08} b={O.run} big="CHHATTISGARH" top={250} />
    {on(O.dive, O.days) && <Label t={t} a={O.dive - 0.2} b={O.days} big={`${Math.round(ramp(t, O.dive, O.land + 0.25, 0, 60, (x) => x))} FEET`} small="NEECHE" top={210} />}
    {on(O.days, O.four) && <Label t={t} a={O.days - 0.3} b={O.four + 0.24} big={`DIN ${dayNo(t, O.days)}`} top={620} />}<Label t={t} a={O.four} b={O.play - 0.05} big="4 DIN SE ZYADA" top={620} />
    <Label t={t} a={T.oxy} b={T.rope + 0.1} big="OXYGEN" top={210} /><Label t={t} a={T.log} b={T.log + 2} big="500+ LOG" top={230} />
    <Label t={t} a={T.three} b={C.l10} big="SIRF 3 FEET" top={210} /><Label t={t} a={T.day} b={T.day + 1.7} big="LAGBHAG EK DIN" top={210} /><Label t={t} a={T.zinda} b={C.l12} big="ZINDA" top={210} />
    {/* sound */}
    <Bed src="yard" at={0} b={O.dive + 0.4} vol={(x) => 0.42 * (x > O.map && x < O.run ? 0.3 : 1) * (1 - ramp(x, O.dive, O.dive + 0.4))} />
    {STEPS.map((x, i) => <Sfx key={i} at={x} src={`step${1 + (i % 3)}`} vol={0.3} />)}<Sfx at={O.map - 0.15} src="whoosh" vol={0.18} /><Sfx at={O.slip1} src="soilslip" vol={0.3} /><Sfx at={O.dive - 0.05} src="revwhoosh" vol={0.12} />
    <Bed src="shaft" at={O.dive} b={O.play + 0.1} vol={(x) => 0.45 * ramp(x, O.dive, O.dive + 0.6) * (1 - ramp(x, O.play - 0.2, O.play + 0.1))} />{[0, 1, 2, 3].map((i) => <Sfx key={i} at={O.days + 0.42 * i} src="tick2" vol={0.18} />)}
    <Bed src="yard" at={O.play - 0.05} b={O.down} vol={(x) => (x > O.under ? 0.16 : 0.42) * (1 - ramp(x, O.slip2, O.down))} /><Sfx at={O.slip2 - 0.05} src="soilslip" vol={0.32} />
    <Bed src="shaft" at={O.down - 0.1} b={C.l5 + 0.2} vol={(x) => 0.42 * ramp(x, O.down - 0.1, O.down + 0.6) * (1 - ramp(x, C.l5 - 0.1, C.l5 + 0.2))} />{FLOORT.map((x, i) => <Sfx key={i} at={x} src="tick2" vol={0.17} />)}
    <Sfx at={T.oxy - 0.3} src="airhiss" vol={0.16} /><Sfx at={T.rope} src="creak" vol={0.14} /><Sfx at={C.l4 + 0.2} src="creak" vol={0.16} />
    <Sfx at={C.l5 - 0.05} src="callsfar" vol={0.3} /><Bed src="shaft" at={C.alone} b={C.l6} vol={() => 0.09} />
    <Bed src="digger" at={C.l6} b={C.l7} vol={(x) => 0.34 * ramp(x, C.l6, C.l6 + 0.5) * (1 - ramp(x, C.l7 - 0.5, C.l7))} />
    <Bed src="shaft" at={C.l7 - 0.1} b={C.l9} vol={() => 0.22} /><Bed src="trickle" at={C.l7} b={C.l9} vol={(x) => x < C.l8 ? 0.34 : 0.2} /><Sfx at={C.l7 + 0.8} src="drip1" vol={0.25} /><Sfx at={C.l7 + 2.2} src="drip2" vol={0.22} /><Sfx at={C.l8 - 0.35} src="splash" vol={0.12} />
    {[0, 1].map((i) => <Sfx key={i} at={C.l8 + 0.1 + 1.5 * i + 0.72} src="pourwater" vol={0.36} />)}
    <Sfx at={C.l9 - 0.1} src="rockdrill" vol={0.24} /><Sfx at={T.rock - 0.05} src="slam" vol={0.14} /><Bed src="shaft" at={C.l9 + 1} b={C.l11} vol={() => 0.26} />
    {HITS.map((h, i) => <Sfx key={i} at={h} src={`chisel${1 + (i % 3)}`} vol={t < C.close ? 0.2 : 0.24} />)}
    <Bed src="relief" at={T.zinda - 2.9} b={C.l12 + 0.2} vol={(x) => 0.32 * (1 - ramp(x, C.l12 - 0.4, C.l12 + 0.2))} /><Sfx at={T.zinda - 1.1} src="air" vol={0.12} />
    <Bed src="yard" at={C.l12 - 0.1} b={DURATION_S} vol={() => 0.32} /><Bed src="soil" at={C.l12} b={T.full + 0.4} vol={(x) => 0.34 * (1 - ramp(x, T.full - 0.1, T.full + 0.4))} />
  </AbsoluteFill>; };
