// Thumbnail scene (not in the video): rescuers over the glowing opening at the bottom of the pit.
import React from "react";
import { AbsoluteFill, registerRoot, Still } from "remotion";
import { useFont } from "../../fonts";
import { useHumans } from "../People";
import { CrushedTent, FLOOR, Halo, Look, LOOKS, Man, Pit, Puff, Cloud, h2, Rock, Rocks, SCam, Snowfall, SnowStage, Soldiers, V } from "./index";
const big: React.CSSProperties = { position: "absolute", left: 0, right: 0, textAlign: "center", fontFamily: "ThumbA", lineHeight: 1, paintOrder: "stroke fill", whiteSpace: "nowrap" };
const Words = () => <>
  <div style={{ ...big, top: 90, fontSize: 300, color: "#FFD400", WebkitTextStroke: "22px #06101f", textShadow: "0 0 60px rgba(255,138,0,.6)" }}>35 FEET</div>
  <div style={{ ...big, top: 420, fontSize: 142, color: "#fff", WebkitTextStroke: "17px #06101f" }}>BARAF KE NEECHE</div>
  <div style={{ position: "absolute", left: 0, right: 0, top: 1545, display: "flex", justifyContent: "center" }}><div style={{ fontFamily: "ThumbA", fontSize: 128, lineHeight: 1, color: "#fff", background: "#c81e26", padding: "22px 44px 26px", transform: "rotate(-2.5deg)", boxShadow: "0 12px 40px rgba(0,0,0,.6)", whiteSpace: "nowrap" }}>CHHATHE DIN ZINDA</div></div></>;
const L: Look = { ...LOOKS.night, amb: "#3a66b8", low: "#4a3a3a", ambI: 1.0, keyI: 1.5, key: "#8fb4ff", exp: 1.15, fogD: 0.012, fog: "#14284e" };
const chunks: Rock[] = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.283 + 0.2, r = 1.72 + 0.35 * h2(i, 3); return { p: [Math.cos(a) * r, FLOOR + 0.05, Math.sin(a) * r] as V, s: 0.13 + 0.16 * h2(i, 5), r: [i, i * 2, i * 3] as V, k: i }; }).filter((r) => r.p[2] < 1.2);
const Base = ({ cam, men, glow }: { cam: SCam; men: Man[]; glow: number }) => { useFont("ThumbA", "Anton-Regular.ttf"); const ok = useHumans(); if (!ok) return null;
  const mist: Puff[] = Array.from({ length: 16 }, (_, i) => ({ p: [(h2(i, 1) - 0.5) * 2, FLOOR + 0.1 + 1.3 * h2(i, 2), (h2(i, 3) - 0.6) * 1.8] as V, s: 0.8 + 1.1 * h2(i, 4), a: 0.10, r: h2(i, 6) }));
  return <AbsoluteFill style={{ background: "#06101f" }}><SnowStage t={2} cam={cam} look={L} ext={7} foc={[0, FLOOR, 0]} lamps={[{ p: [0, FLOOR - 0.35, 0.1], i: 30 * glow, d: 9, c: "#ffa040" }, { p: [0, FLOOR + 0.35, -0.3], i: 10 * glow, d: 7, c: "#ffb45a" }, { p: [0, FLOOR + 4.5, -1.2], i: 16, d: 9, c: "#6fa8ff" }]}>
    <Pit /><CrushedTent t={2} /><Rocks list={chunks} /><Soldiers men={men} /><Halo p={[0, FLOOR - 0.1, 0]} s={5.2} o={0.6 * glow} c="#ffb060" /><Cloud over list={mist} color="#ffc98a" dark="#d8803a" /><Snowfall t={7} amount={0.8} box={9} size={0.6} color="#ffe6c4" op={0.9} /></SnowStage>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 62% at 50% 60%, rgba(0,0,0,0) 48%, rgba(2,8,20,.7) 100%), linear-gradient(180deg, rgba(3,10,24,.72) 0%, rgba(3,10,24,.35) 28%, rgba(0,0,0,0) 40%)" }} /><Words /></AbsoluteFill>; };
const m = (a: number, r: number, c: number, ph = 0.1, act: Man["a"] = "lean"): Man => ({ a: act, x: Math.cos(a) * r, z: Math.sin(a) * r, y: FLOOR + 0.02, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), ph, c });
const A = () => <Base glow={0.17} cam={{ pos: [0.1, FLOOR + 1.05, 1.0], to: [0, FLOOR + 0.42, -1.6], fov: 62 }} men={[m(-1.57, 1.95, 2), m(-2.5, 2.2, 7, 0.4), m(-0.62, 2.2, 9, 0.7)]} />;
// jagged ice close to the lens, all round the view
const EYE: V = [-0.12, FLOOR - 1.3, 0.5], AIM: V = [-0.06, FLOOR + 0.98, -1.0];
const rim: Rock[] = (() => { const d = [AIM[0] - EYE[0], AIM[1] - EYE[1], AIM[2] - EYE[2]], n = Math.hypot(...d), f = d.map((v) => v / n), rl = Math.hypot(f[2], f[0]), r = [-f[2] / rl, 0, f[0] / rl], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], D = 1.05;
  return Array.from({ length: 30 }, (_, i) => { const a = i / 30 * 6.283, k = 1 + 0.10 * (h2(i, 41) - 0.5), x = Math.cos(a) * 0.50 * k, y = Math.sin(a) * (Math.sin(a) < 0 ? 0.60 : 0.80) * k, s = 0.12 + 0.07 * h2(i, 42); return { p: [0, 1, 2].map((j) => EYE[j] + f[j] * D + r[j] * x + u[j] * y) as V, s, r: [i * 1.3, i * 2.1, i * 0.7] as V, k: i }; }); })();
// the view from under the ice, up the pit
const Up = () => { useFont("ThumbA", "Anton-Regular.ttf"); const ok = useHumans(); if (!ok) return null; const men: Man[] = [{ ...m(-1.57, 1.5, 2, 0.25, "reach"), y: FLOOR - 0.12 }, m(-2.18, 2.2, 7, 0.4), m(-0.96, 2.2, 9, 0.7), ...[0.3, 1.5, 2.6, 3.6, 4.6, 5.6].map((a, i): Man => ({ a: "stand", x: Math.cos(a) * 4.1, z: Math.sin(a) * 4.1, y: -7.1, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), ph: i * 0.2, c: i + 20 }))];
  return <AbsoluteFill style={{ background: "#06101f" }}><SnowStage t={2} cam={{ pos: EYE, to: AIM, fov: 64 }} look={{ ...LOOKS.day, zen: "#5fa8e8", hor: "#d8ecff", amb: "#5f9ae0", low: "#2a4a80", ambI: 0.9, keyI: 2.2, fogD: 0.012, fog: "#7fb0e0", exp: 1.0 }} ext={9} foc={[0, FLOOR, 0]} lamps={[{ p: [0, FLOOR - 0.5, 0.2], i: 0.12, d: 6, c: "#ffb060" }, { p: [0.0, FLOOR + 0.1, -0.35], i: 2.6, d: 5, c: "#ffc070" }, { p: [0, FLOOR + 2.6, -2.6], i: 5, d: 7, c: "#bfe0ff" }]}>
    <Pit /><Rocks list={rim} /><Soldiers men={men} /><Halo p={[0.55, FLOOR + 1.6, -2.3]} s={2.0} o={0.8} c="#ffe0a8" /><Snowfall t={7} amount={0.9} box={7} size={0.5} op={0.95} /></SnowStage>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 55% at 50% 55%, rgba(0,0,0,0) 45%, rgba(2,8,20,.78) 100%), linear-gradient(180deg, rgba(3,10,24,.6) 0%, rgba(3,10,24,.25) 28%, rgba(0,0,0,0) 40%)" }} /><Words /></AbsoluteFill>; };
registerRoot(() => <><Still id="A" component={A} width={1080} height={1920} /><Still id="B" component={Up} width={1080} height={1920} /></>);
