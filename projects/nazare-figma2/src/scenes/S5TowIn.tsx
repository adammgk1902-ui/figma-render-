// S5 TOW-IN (Helper C). A rescue jet ski (rider = CC0 Innerscene body in wetsuit + vest) tows a surfer on a rope along
// the base of a rising 26 m Nazaré wave, swings out to slingshot him onto the face, he lets go and drops down the face.
// Camera: opens behind the jet ski with the rising peak ahead (match on the peak from S4), chase-cam behind the surfer,
// then orbits 90° out to the side into a tracking shot that runs with the surfer down the face as the lip starts to throw.
// Full frame, no text, no audio. Duration-agnostic in pacing: phases key off p = frame / dur (dur in frames).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Atmosphere, Ocean, CamRig, SKY, SkyPreset} from '../kit/Ocean';
import {BigWave, waveHole, facePoint, WaveProps, Puffs, Puff} from '../kit/BigWave';
import {Surfer} from '../naz/Surfer';
import {Surfboard, JetSki, SKI_SEAT, SKI_TOW} from '../naz/Props';
import {cl, sm, mix, rng, basisQuat, handheld, PresetEnv, gerstJS, springK, V3} from '../naz/util';
import {mono, ease, pathTab, tabP, tabN, tabV, tabA} from '../kit/motion';

const PRE: SkyPreset = {...SKY.storm, deep: '#06222a', scatter: '#147466'};
const H = 26, W = 300, TRAVEL = 30, P0 = 0.18, P1 = 0.66;
const T = 12; // reference length (s) of the choreography; the scene time is mapped onto it so any dur works
const REL = 5.0; // release moment (reference seconds) ≈ 0.42 of the scene
const ROPE = 12;
const AMP = 0.55; // calmer swell in the trough in front of the wave

// smooth keyframe interpolation (cosine between keys: zero velocity at keys → weighty, never linear)
// keyframe interpolation: monotone C1 cubic through the keys (velocity carries through each key, eases to rest only at
// turning points), replacing the cosine-per-segment keys that stopped the riders dead at every key (stop-go stutter)
const _mk = new Map<[number, number][], (x: number) => number>();
const keys = (k: [number, number][], x: number) => { let f = _mk.get(k); if (!f) { f = mono(k.map((q) => q[0]), k.map((q) => q[1]), true, true); _mk.set(k, f); } return f(x); };
const smax = (a: number, b: number, w = 0.8) => 0.5 * (a + b + Math.sqrt((a - b) * (a - b) + w * w)); // soft max: no kink when the camera meets the swell
// Catmull-Rom through keys (keeps velocity through the keys: for paths that must not stop)
const crKeys = (k: [number, number][], x: number) => {
  if (x <= k[0][0]) return k[0][1]; if (x >= k[k.length - 1][0]) return k[k.length - 1][1];
  let i = 0; while (x > k[i + 1][0]) i++;
  const p0 = k[Math.max(0, i - 1)][1], p1 = k[i][1], p2 = k[i + 1][1], p3 = k[Math.min(k.length - 1, i + 2)][1];
  const t = (x - k[i][0]) / (k[i + 1][0] - k[i][0]);
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
};
// f: position across the wave. 0..1 = up the face (facePoint), < 0 = out on the flat water in front of the toe (metres = -f*30)
const F_SKI: [number, number][] = [[0, -0.5], [2.6, -0.45], [4.1, 0.1], [5.0, 0.02], [6.2, -0.55], [8, -1.2], [12, -1.6]];
const F_SURF: [number, number][] = [[0, -0.5], [2.9, -0.47], [4.3, 0.12], [5.0, 0.45], [6.1, 0.36], [7.4, 0.25], [8.5, 0.21], [9.6, 0.3], [10.8, 0.34], [12, 0.27]];
const xSki = (s: number) => { const xr = -118 + 16 * Math.min(s, REL); if (s < REL) return xr; const d = s - REL; return d < 6.25 ? xr + 16 * d - 0.8 * d * d : xr + 68.75 + 6 * (d - 6.25); };
const xSurf = (s: number) => { if (s < REL) return xSki(s) - ROPE; const d = s - REL; return xSki(REL) - ROPE + 9 * d + 8.4 * (1 - Math.exp(-d / 1.2)); }; // v3: speed continuous at the release (16 m/s → slingshot → 9 m/s)

const faceAt = (wp: WaveProps, x: number, f: number, t: number) => {
  // the kit's wave mesh sits ~0.35 m below facePoint and the ocean covers its base: ride on whichever surface is on top
  const fp = facePoint(wp, x, Math.min(1, f)); const g = gerstJS(fp.p.x, fp.p.z, t, AMP); const gw = 1 - sm(0.02, 0.28, fp.p.y / H); fp.p.y += g.y * gw; fp.p.x += g.dx * gw; fp.p.z += g.dz * gw; const onSea = sm(0.6, -0.4, fp.p.y - 0.33 - g.y); fp.p.y = smax(fp.p.y - 0.33, g.y, 0.3); return {p: fp.p, n: fp.n.clone().lerp(g.n, onSea).normalize()};
};
const surfaceAt = (wp: WaveProps, x: number, f: number, t: number) => {
  if (f >= 0) return faceAt(wp, x, f, t);
  // v3: continuous at f = 0 (v2 dropped the toe's swell displacement here: a 3 m jump the frame the rider left the flat)
  const toe = faceAt(wp, x, 0, t); const k = sm(0, -0.25, f);
  const z = toe.p.z - f * 30; const g = gerstJS(x, z, t, AMP);
  const flat = new THREE.Vector3(x + g.dx, g.y, z + g.dz); const onToe = toe.p.clone().add(new THREE.Vector3(0, 0, -f * 30));
  const P = onToe.lerp(flat, k); P.y = smax(P.y, g.y, 0.3);
  return {p: P, n: toe.n.clone().lerp(g.n, k).normalize()};
};

const Rope: React.FC<{a: THREE.Vector3; b: THREE.Vector3; sag: number}> = ({a, b, sag}) => {
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) { const u = i / 14; const q = a.clone().lerp(b, u); q.y -= sag * 4 * u * (1 - u); pts.push(q); }
  const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.022, 5, false);
  geo.copy(tube); tube.dispose();
  return <mesh geometry={geo}><meshPhysicalMaterial color="#E6C02A" roughness={0.6} sheen={0.5} /></mesh>;
};

// v3: both riders read their motion from precomputed, Gaussian-smoothed path tables (kit/motion pathTab): no per-frame
// re-solve against the rebuilt wave mesh, so no snapping. Board/ski orientation from the smoothed normal + smoothed velocity.
const tabsFor = (spr: number) => {
  const wpAt = (s2: number): WaveProps => { const p2 = cl(s2 / T); return {preset: PRE, t: 40 + s2 * spr, height: H, width: W, progress: mix(P0, P1, sm(0, 1, p2) * 0.35 + p2 * 0.65), position: [0, 0, 0], travel: TRAVEL, rate: 0.045}; };
  const S = pathTab('s5surf' + spr.toFixed(6), T, (s2) => { const w2 = wpAt(s2); const o = surfaceAt(w2, xSurf(s2), keys(F_SURF, s2), w2.t); return {p: o.p.clone().add(o.n.clone().multiplyScalar(0.28)), n: o.n}; });
  const K = pathTab('s5ski' + spr.toFixed(6), T, (s2) => { const w2 = wpAt(s2); const o = surfaceAt(w2, xSki(s2), keys(F_SKI, s2), w2.t); return {p: o.p.clone().setY(o.p.y + 0.12), n: o.n}; });
  return {S, K, wpAt};
};
const tanh = Math.tanh;
export const s5Rig = (p: number, sec: number, spr: number, qa = 0) => {
  const s = p * T; // choreography time
  const t = 40 + sec;
  const prog = mix(P0, P1, sm(0, 1, p) * 0.35 + p * 0.65);
  const wp: WaveProps = {preset: PRE, t, height: H, width: W, progress: prog, position: [0, 0, 0], travel: TRAVEL, rate: 0.045};
  const {S: TS, K: TK} = tabsFor(spr);

  // ---- jet ski
  const nK = tabN(TK, s, 0.2); const fwdK = tabV(TK, s, 0.1); if (fwdK.lengthSq() < 1e-6) fwdK.set(1, 0, 0);
  const sk = {p: tabP(TK, s, 0.07), n: nK};
  const bounce = 0.07 * Math.sin(sec * 5.3) * Math.sin(sec * 2.3 + 1); // chop through the hull (low frequency)
  const qK = basisQuat(fwdK, nK.clone().add(new THREE.Vector3(0, 0.6, 0)).normalize());
  const turn = (keys(F_SKI, s + 0.3) - keys(F_SKI, s - 0.3)); // swinging out → bank
  qK.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-turn * 0.9, 0, 0.06 + 0.025 * Math.sin(sec * 3.1), 'XYZ')));
  const posK = sk.p.clone().add(new THREE.Vector3(0, bounce, 0));

  // ---- surfer
  const posS = tabP(TS, s, 0.07); const nS = tabN(TS, s, 0.16);
  const fwdS = tabV(TS, s, 0.08); if (fwdS.lengthSq() < 1e-6) fwdS.set(1, 0, 0);
  const ss = {p: posS, n: nS};
  const dFa = (x: number) => (keys(F_SURF, x + 0.25) - keys(F_SURF, x - 0.25)) / 0.5;
  const carve = tanh(dFa(s) * 1.8); // soft-saturated: no kink where v2 clamped
  const lead = tanh(dFa(s + 0.22) * 1.8); // the upper body turns ~0.2 s before the board
  const acc = tabA(TS, s, 0.14); const absorb = cl(acc.dot(nS) / 18, -1, 1); // pressure into the face → knees compress
  const upS = nS.clone().add(new THREE.Vector3(0, 0.4, 0)).normalize(); // stand more upright than the face normal (weight over the board on a steep face)
  const qS = basisQuat(fwdS, upS); qS.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), carve * 0.25));
  const release = springK(s - REL, 1.3, 0.5); // hands come off the handle with a little overshoot
  const towed = s < REL;

  // rope: pylon → handle (in the surfer's hands); after release the handle skips behind the ski
  const pylon = new THREE.Vector3(...SKI_TOW).applyQuaternion(qK).add(posK);
  const hands = new THREE.Vector3(0.78, 1.02, 0.28).applyQuaternion(qS).add(posS);
  const dRel = Math.max(0, s - REL);
  const trail = posK.clone().add(fwdK.clone().normalize().multiplyScalar(-ROPE * 0.92)); trail.y = Math.max(trail.y, 0.05);
  const handle = towed ? hands : hands.clone().lerp(trail, ease('power1.inOut')(cl(dRel / 1.2))); // the released handle swings back on the rope

  // ---- camera: opening on the peak → chase behind the surfer → 90° orbit out to the side → tracking down the face
  // (tracks the SMOOTHED rider tables, wider kernel: the camera operator follows the line, not every wobble)
  const posSc = tabP(TS, s, 0.3), posKc = tabP(TK, s, 0.3);
  const target = posSc.clone().lerp(posKc, towed ? 0.45 * (1 - sm(REL - 1.2, REL, s)) : 0); // eases onto the surfer before the release
  const wOpen = 1 - sm(0.2, 1.8, s); // first moments: wider, higher, looking at the rising peak
  const wOrbit = sm(REL - 0.6, REL + 2.2, s); // chase → side
  const ang = ease('sine.inOut')(cl((s - (REL - 0.6)) / 2.8)) * Math.PI * 0.74; // GSAP sine.inOut swing out to the side
  const wPull = sm(0.72 * T, T, s); // closing pull-back for the record beat
  const R = mix(9.0, 12.0, wOrbit) + 7 * wPull, hgt = mix(3.0, 4.8, wOrbit) + 3.0 * wPull; // v3: closer tracking shot (surfer larger)
  const camOff = new THREE.Vector3(-Math.cos(ang) * R, hgt, Math.sin(ang) * R + 2.2 * (1 - wOrbit));
  camOff.lerp(new THREE.Vector3(-16, 7, 8), wOpen);
  const Pc = posSc.clone().add(camOff);
  Pc.y = smax(Pc.y, gerstJS(Pc.x, Pc.z, t, AMP).y + 1.6);
  const wCard = sm(0.6 * T, 0.74 * T, s); // record card sits at y 1300+: frame the rider in the upper half while it is up
  const lookSide = posSc.clone().add(new THREE.Vector3(-3.6 - 3 * wPull, 1.6 - 3.2 * wCard - 1.5 * wPull, -2.2)); // v3: rider nearer frame centre
  const Lc = target.clone().add(new THREE.Vector3(5, 1.6, -1.5)).lerp(lookSide, wOrbit).lerp(new THREE.Vector3(0, 14, TRAVEL * prog), wOpen * 0.6);
  Pc.add(handheld(sec, 0.1 + 0.14 * (1 - wOrbit))); Lc.add(handheld(sec + 2.1, 0.14));
  if (qa === 1) { Pc.copy(posS).add(new THREE.Vector3(2.2, 1.6, 3.6).applyQuaternion(qS)); Lc.copy(posS).add(new THREE.Vector3(0, 1.0, 0).applyQuaternion(qS)); } // QA only: surfer close-up
  if (qa === 2) { Pc.copy(posK).add(new THREE.Vector3(1.5, 2.0, 4.5).applyQuaternion(qK)); Lc.copy(posK).add(new THREE.Vector3(-0.2, 1.0, 0).applyQuaternion(qK)); } // QA only: jet ski + rider close-up
  const roll = 0.04 * Math.sin(sec * 1.3) * (1 - wOrbit) - 0.06 * turn + 0.02;
  const fov = mix(54, 56, wOrbit);

  return {s, t, prog, wp, sk, posK, qK, fwdK, turn, ss, posS, qS, fwdS, carve, lead, absorb, release, towed, pylon, handle, dRel, Pc, Lc, roll, fov, wOrbit, TS};
};

const Inner: React.FC<{p: number; sec: number; spr: number; qa?: number}> = ({p, sec, spr, qa = 0}) => {
  const {s, t, wp, sk, posK, qK, fwdK, ss, posS, qS, fwdS, carve, lead, absorb, release, towed, pylon, handle, dRel, Pc, Lc, roll, fov, TS} = s5Rig(p, sec, spr, qa);
  const freeK = sm(REL - 0.3, REL + 0.6, s); // carve/lead/absorb fade in after the release (v2 switched carve on in one frame)
  // ---- spray
  const seeds = useMemo(() => { const r = rng(5); return Array.from({length: 260}, () => [r(), r(), r(), r()]); }, []);
  const puffs: Puff[] = [];
  const back = fwdK.clone().normalize().multiplyScalar(-1); const sideK = new THREE.Vector3().crossVectors(fwdK, sk.n).normalize();
  const speedK = s < REL + 3 ? 1 : 1 - sm(REL + 3, REL + 6, s);
  for (let i = 0; i < 70; i++) { const sd = seeds[i]; const age = (sec * 1.6 + sd[0]) % 1; // rooster tail from the jet nozzle
    const c = posK.clone().add(back.clone().multiplyScalar(2.6 + 10 * age)).add(sideK.clone().multiplyScalar((sd[1] - 0.5) * 1.5 * (0.3 + age)));
    puffs.push({x: c.x, y: c.y + 0.2 + 3.2 * age - 4.5 * age * age, z: c.z, size: (0.35 + 2.4 * age) * (0.7 + 0.6 * sd[2]), a: 0.42 * sm(0, 0.15, age) * (1 - age) * speedK, rot: sd[3] * 6, tile: i % 4}); }
  for (let i = 0; i < 30; i++) { const sd = seeds[80 + i]; const age = (sec * 2.2 + sd[0]) % 1; const side = sd[1] < 0.5 ? -1 : 1; // bow spray sheets
    const c = posK.clone().add(fwdK.clone().normalize().multiplyScalar(0.8 - 2.5 * age)).add(sideK.clone().multiplyScalar(side * (0.7 + 2.4 * age)));
    puffs.push({x: c.x, y: c.y + 0.2 + 1.2 * age - 1.6 * age * age, z: c.z, size: 0.4 + 1.6 * age, a: 0.38 * sm(0, 0.2, age) * (1 - age) * speedK, rot: sd[2] * 6, tile: i % 4}); }
  // v3 foam wake: trails the rail along the SAME smoothed path table the rider uses (lagged samples), born soft, ages out
  for (let k = 0; k < 36; k++) { const sd = seeds[120 + k]; const lag = 0.05 + k * 0.042; const st = s - lag; if (st < 0) break;
    const o = tabP(TS, st, 0.07), on = tabN(TS, st, 0.16); const age = lag / 1.6;
    const side = new THREE.Vector3().crossVectors(tabV(TS, st, 0.08), on).normalize();
    const spread = (sd[0] - 0.5) * (0.4 + 2.2 * age);
    puffs.push({x: o.x + side.x * spread, y: o.y - 0.15 + on.y * (0.2 + 0.6 * age) + side.y * spread, z: o.z + on.z * (0.5 + 1.2 * age) + side.z * spread,
      size: (0.7 + 4.2 * Math.pow(age, 0.8)) * (0.75 + 0.5 * sd[2]), a: 0.3 * sm(0, 0.06, lag) * Math.pow(1 - age, 1.6) * (towed ? 0.65 : 0.5 + 0.5 * Math.abs(carve * freeK)), rot: sd[1] * 6 + age * 0.6, tile: k % 4}); }
  for (let i = 0; i < 10; i++) { const sd = seeds[170 + i]; const age = (sec * 1.5 + sd[0]) % 1; // rail spray fan in turns (fades in AND out)
    const c2 = Math.abs(carve) * freeK;
    puffs.push({x: posS.x - fwdS.x * 0.35 * age, y: posS.y + 0.4 + 2.6 * age * c2 - 2.2 * age * age, z: posS.z + ss.n.z * (0.5 + 2.2 * age) - fwdS.z * 0.35 * age, size: 0.6 + 2.4 * age, a: 0.45 * sm(0, 0.22, age) * Math.pow(1 - age, 1.3) * c2, rot: sd[2] * 6 + age, tile: i % 4}); }

  return (<>
    <Atmosphere preset={PRE} t={t} />
    <PresetEnv preset={PRE} intensity={0.75} />
    <directionalLight position={[Pc.x + 6, Pc.y + 10, Pc.z + 12]} intensity={0.5} color="#c9d6e0" />
    <CamRig P={Pc} L={Lc} fov={fov} roll={roll} far={6000} />
    <Ocean preset={PRE} t={t} center={[Pc.x, Pc.z]} hole={waveHole(wp)} amp={AMP} />
    <BigWave {...wp} amp={AMP} />
    <group position={posK} quaternion={qK}>
      <JetSki />
      <Surfer pose="ride" sec={sec} energy={1} position={SKI_SEAT} rotation={[0, Math.PI / 2, 0]} seed={2} />
    </group>
    {/* v3 rim light: a cool kicker behind the rider (away from the camera) so the black wetsuit separates from the dark face */}
    <pointLight position={posS.clone().add(posS.clone().sub(Pc).setY(0).normalize().multiplyScalar(2.6)).add(new THREE.Vector3(0, 2.2, 0)).toArray()} intensity={22} distance={9} decay={2} color="#cfe8ff" />
    <group position={posS} quaternion={qS}>
      <Surfboard />
      <Surfer pose="tow" sec={sec} carve={carve * freeK} lead={lead * freeK} absorb={absorb * freeK} release={cl(release, 0, 1.15)} energy={1} position={[0, 0.07, 0]} />
    </group>
    <Rope a={pylon} b={handle} sag={towed ? 0.25 : 0.25 + 1.2 * sm(0, 0.6, dRel)} />
    <Puffs preset={PRE} puffs={puffs} max={400} />
  </>);
};

export const S5TowIn: React.FC<{dur: number; qa?: number}> = ({dur, qa = 0}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const p = cl(frame / Math.max(1, dur - 1)); const sec = frame / fps;
  return (
    <AbsoluteFill style={{background: '#0B0E14'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 54, near: 0.3, far: 6000, position: [-120, 6, 40]}}>
        <Inner p={p} sec={sec} spr={(Math.max(1, dur - 1) / fps) / T} qa={qa} />
      </ThreeCanvas>
      <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse 90% 75% at 50% 50%, rgba(0,0,0,0) 58%, rgba(5,7,12,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
