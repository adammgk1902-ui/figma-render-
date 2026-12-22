// S4 "Focus": refraction bends the swell energy onto one point; the canyon wave (cyan) and the shelf wave (amber)
// meet and stack into one tall peak; a rip current flows out from the beach into it.
// Visual only: no text, no audio. Duration-agnostic (p = frame/dur); deterministic from frame.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {
  AMBER, CYAN, Cam, PtScale, Setup, V3, WaveState, buildDepthTex, buildFocusedPlane, buildTerrain, clamp, eio, glowPointsMaterial,
  handheld, lerp, makePoints, makeTrack, rng, seabedMaterial, setWaves, skyMaterial, ss, surfaceH, touch, waterMaterial,
} from './nazCanyonKit';

const FOV = 40;
const F: [number, number] = [6, -46];          // focus point, on the shelf just north of the canyon head
const PM = 0.55;                                // the two waves meet here (fraction of the scene)
const nrm = (x: number, z: number): [number, number] => { const l = Math.hypot(x, z); return [x / l, z / l]; };
const UA = nrm(0.6, 1);   // shelf wave arrives from the open shelf (+x side)
const UB = nrm(-0.42, 1); // canyon wave arrives up the canyon (-x side)
const RA0 = 95, RB0 = 150;
const SIG = 0.55;
const RIPX = F[0] - 3;

const waveState = (p: number): WaveState & {hp: number; kPk: number; arcs: number; RA: number; RB: number} => {
  const q = clamp(p / PM);
  const RA = RA0 * Math.pow(1 - q, 1.5), RB = RB0 * Math.pow(1 - q, 1.5); // shoaling: both slow as they near F
  const fadeIn = ss(0.0, 0.08, p);
  const arcs = 1 - ss(PM - 0.06, PM + 0.03, p);
  const amp = (R: number) => 1.5 * Math.sqrt(30 / (R + 8)) * fadeIn * arcs; // energy focusing raises the crest
  const kPk = eio(clamp((p - PM) / (0.96 - PM)));
  const hp = ss(PM - 0.07, PM + 0.02, p) * 6.2 + 22 * kPk;
  return {
    F, A: [UA[0], UA[1], RA, amp(RA)], B: [UB[0], UB[1], RB, amp(RB)],
    bA: ss(RA0 * 0.92, RA0 * 0.3, RA), bB: ss(RB0 * 0.92, RB0 * 0.3, RB), sig: SIG,
    pk: [hp, 12 + 22 * kPk, Math.max(5, hp * lerp(1.9, 1.05, kPk)), lerp(9, 18, kPk)], swell: 1, hp, kPk, arcs, RA, RB,
  };
};

// camera: straight-down drone view -> tilt and descend to a low 3/4 side view of the rising peak
const T = makeTrack([
  {t: 0.0, pos: [F[0] + 4, 235, F[1] + 34], look: [F[0], 0, F[1] + 36]},
  {t: 0.32, pos: [F[0] - 3, 175, F[1] + 20], look: [F[0], 0, F[1] + 21]},
  {t: 0.52, pos: [F[0] - 22, 105, F[1] - 22], look: [F[0], 0, F[1] + 8]},
  {t: 0.72, pos: [F[0] - 58, 30, F[1] - 44], look: [F[0], 8, F[1]]},
  {t: 1.0, pos: [F[0] - 74, 6.5, F[1] - 24], look: [F[0], 13.5, F[1] - 5]},
], false, true);

const NARC = 3 * 2 * 130, NRAY = 2 * 9 * 90, NRIP = 760, NSPRAY = 1400, NRING = 140;
const rot = (u: [number, number], a: number): [number, number] => [u[0] * Math.cos(a) - u[1] * Math.sin(a), u[0] * Math.sin(a) + u[1] * Math.cos(a)];

const Inner: React.FC<{p: number; sec: number}> = ({p, sec}) => {
  const terrain = useMemo(() => buildTerrain(-220, 220, -180, 230, 300, 280), []);
  const seabed = useMemo(() => seabedMaterial(), []);
  const depthTex = useMemo(() => buildDepthTex(256), []);
  const water = useMemo(() => waterMaterial(depthTex), [depthTex]);
  const wgeo = useMemo(() => buildFocusedPlane(F[0], F[1], 420, 280, 2.0), []);
  const sky = useMemo(() => skyMaterial('#4d6f8c', '#d3dde0', [-0.3, 0.32, 0.9]), []);
  const ag = useMemo(() => makePoints(NARC * 2), []); const am = useMemo(() => glowPointsMaterial(260, 600), []);
  const rg = useMemo(() => makePoints(NRAY), []); const rm = useMemo(() => glowPointsMaterial(260, 600), []);
  const ig = useMemo(() => makePoints(NRIP), []); const im = useMemo(() => { return glowPointsMaterial(260, 600); }, []);
  const sg = useMemo(() => makePoints(NSPRAY), []); const sm = useMemo(() => { return glowPointsMaterial(200, 500); }, []);
  const ng = useMemo(() => makePoints(NRING + 1), []); const nm = useMemo(() => glowPointsMaterial(260, 600), []);

  const W = waveState(p);
  const t = sec;
  // ---- camera ----
  const tr = T(p); const hh = handheld(sec, lerp(0.35, 0.18, ss(0.5, 1, p)), 4.2);
  const cpos = tr.pos.clone().add(new THREE.Vector3(...hh)); const clook = tr.look.clone().add(new THREE.Vector3(hh[0] * 0.5, hh[1] * 0.5, hh[2] * 0.5));
  // camera rises with the swell in the final low shot (physical: it floats with the surface)
  const dir = clook.clone().sub(cpos).normalize(); const wUp = 4 * ss(0.55, 0.985, -dir.y);
  const up: V3 = [0, 1, wUp]; const roll = -0.05 * ss(0.6, 1, p) * Math.sin(1.2 + sec * 0.4) * 0.5;
  // ---- water + seabed ----
  const lean = 0.4 * Math.pow(W.kPk, 1.6); setWaves(water, W, t, lean);
  const fogD = lerp(0.0011, 0.0028, ss(0.45, 0.85, p));
  const u = water.uniforms; u.uSun.value.set(-0.3, 0.32, 0.9).normalize(); u.uFogC.value.set('#c3d0d6'); u.uFogD.value = fogD;
  u.uZen.value.set('#4d6f8c'); u.uHor.value.set('#d3dde0'); u.uRip.value.set(RIPX, -70, 3.0, 30); u.uRipK.value = 1;
  seabed.nzU.uTime.value = sec; seabed.nzU.uCaus.value = 0.8; seabed.nzU.uAbs.value = 1;
  const overhead = 1 - ss(0.45, 0.75, p); // diagram layers fade as we come down to the water

  // ---- arcs: the crests of both trains, bending from straight lines into arcs that close on F ----
  {
    const a = ag.attributes.position.array as Float32Array, sz = ag.attributes.aS.array as Float32Array, cc = ag.attributes.aC.array as Float32Array;
    let k = 0;
    const fams: [typeof UA, number, number, THREE.Color][] = [[UA, W.RA, W.bA, AMBER], [UB, W.RB, W.bB, CYAN]];
    for (const [uu, R0, b, col] of fams) for (let c = 0; c < 3; c++) {
      const R = R0 + c * 16 * (0.4 + 0.6 * R0 / 150) + 0.0001; const bb = c === 0 ? b : ss(0, 1, b - 0.1 * c);
      const lead = c === 0 ? 1 : 0.45 - 0.12 * c;
      for (let i = 0; i < 130; i++) {
        const ph = -1.25 + (2.5 * i) / 129; const cosv = Math.cos(ph); const den = lerp(cosv, 1, bb);
        const r = den > 0.15 ? R / den : 1e4; const d = rot(uu, ph); const x = F[0] + d[0] * r, z = F[1] + d[1] * r;
        const env = Math.exp(-Math.pow(ph / (SIG * 1.25), 2)); const vis = (r < 400 ? 1 : 0) * env * W.arcs * ss(0, 0.06, p) * lead * ss(1.5, 6, R);
        const y = surfaceH(x, z, t, W) + 0.35;
        for (let h = 0; h < 2; h++) {
          a[k * 3] = x; a[k * 3 + 1] = y; a[k * 3 + 2] = z; sz[k] = h ? 6.5 : 1.7;
          cc[k * 4] = h ? col.r : lerp(col.r, 1, 0.4); cc[k * 4 + 1] = h ? col.g : lerp(col.g, 1, 0.4); cc[k * 4 + 2] = h ? col.b : lerp(col.b, 1, 0.4);
          cc[k * 4 + 3] = vis * (h ? 0.2 : 0.95) * lerp(0.75, 1, overhead); k++;
        }
      }
    }
    touch(ag);
  }
  // ---- rays: energy paths that start parallel and bend onto F (flowing dashes) ----
  {
    const a = rg.attributes.position.array as Float32Array, sz = rg.attributes.aS.array as Float32Array, cc = rg.attributes.aC.array as Float32Array;
    let k = 0; const reveal = ss(0.03, 0.4, p); const fade = (1 - ss(PM + 0.02, PM + 0.16, p)) * ss(0.02, 0.1, p);
    const fams: [typeof UA, number, THREE.Color, number][] = [[UA, RA0, AMBER, 0], [UB, RB0, CYAN, 1]];
    for (const [uu, R0, col, fi] of fams) for (let j = 0; j < 9; j++) {
      const off = (j - 4) * (fi ? 9 : 12); const perp: [number, number] = [uu[1], -uu[0]];
      const S0: [number, number] = [F[0] + uu[0] * R0 * 1.3 + perp[0] * off, F[1] + uu[1] * R0 * 1.3 + perp[1] * off];
      const C: [number, number] = [F[0] + uu[0] * R0 * 0.45 + perp[0] * off * 0.95, F[1] + uu[1] * R0 * 0.45 + perp[1] * off * 0.95];
      for (let i = 0; i < 90; i++) {
        const s = i / 89; const o = 1 - s;
        const x = o * o * S0[0] + 2 * o * s * C[0] + s * s * F[0], z = o * o * S0[1] + 2 * o * s * C[1] + s * s * F[1];
        const dash = Math.pow(0.5 + 0.5 * Math.sin(s * 38 - sec * 5.5 - j * 0.7), 8);
        const shown = ss(s - 0.04, s, reveal * 1.05);
        a[k * 3] = x; a[k * 3 + 1] = 0.6 + Math.max(0, surfaceH(x, z, t, W)); a[k * 3 + 2] = z; sz[k] = 1.1;
        cc[k * 4] = col.r; cc[k * 4 + 1] = col.g; cc[k * 4 + 2] = col.b; cc[k * 4 + 3] = (0.16 + 0.7 * dash) * shown * fade * (0.6 + 0.4 * s); k++;
      }
    }
    touch(rg);
  }
  // ---- rip current: feeder flow along the shore, out through a narrow neck, fanning at the rip head ----
  {
    const r = rng(41); const a = ig.attributes.position.array as Float32Array, sz = ig.attributes.aS.array as Float32Array, cc = ig.attributes.aC.array as Float32Array;
    const on = ss(0.06, 0.2, p) * lerp(1, 0.12, ss(0.5, 0.8, p));
    for (let i = 0; i < NRIP; i++) {
      const side = r() < 0.5 ? -1 : 1, lat = (r() - 0.5) * 2, seed = r(), spd = 0.09 + r() * 0.05, sz0 = 0.16 + r() * 0.22;
      const tau = (sec * spd + seed) % 1;
      let x: number, z: number;
      if (tau < 0.3) { const k = tau / 0.3; x = RIPX + side * 22 * (1 - eio(k)) + lat * 0.8; z = -67.5 + 0.6 * lat; }
      else { const k = (tau - 0.3) / 0.7; z = -67 + 30 * k; x = RIPX + lat * (1.2 + 9 * k * k) + Math.sin(k * 6 + seed * 9) * 0.6 * k; }
      a[i * 3] = x; a[i * 3 + 1] = surfaceH(x, z, t, W) + 0.2; a[i * 3 + 2] = z; sz[i] = sz0;
      const al = Math.sin(Math.PI * tau) * on * 0.6;
      cc[i * 4] = 0.97; cc[i * 4 + 1] = 0.99; cc[i * 4 + 2] = 1; cc[i * 4 + 3] = al;
    }
    touch(ig);
  }
  // ---- meeting pulse: ring + glow at F when the two trains stack ----
  {
    const a = ng.attributes.position.array as Float32Array, sz = ng.attributes.aS.array as Float32Array, cc = ng.attributes.aC.array as Float32Array;
    const kr = clamp((p - PM + 0.01) / 0.13); const rr = 3 + 30 * (1 - Math.pow(1 - kr, 3)); const ao = kr > 0 && kr < 1 ? Math.pow(1 - kr, 1.5) * 0.5 : 0;
    for (let i = 0; i < NRING; i++) {
      const an = (i / NRING) * Math.PI * 2; const x = F[0] + Math.cos(an) * rr, z = F[1] + Math.sin(an) * rr;
      a[i * 3] = x; a[i * 3 + 1] = surfaceH(x, z, t, W) + 0.4; a[i * 3 + 2] = z; sz[i] = 1.0;
      const c = i % 2 ? CYAN : AMBER; cc[i * 4] = lerp(c.r, 1, 0.3); cc[i * 4 + 1] = lerp(c.g, 1, 0.3); cc[i * 4 + 2] = lerp(c.b, 1, 0.3); cc[i * 4 + 3] = ao;
    }
    // energy gathering at F (builds as the arcs close, hands off to the real peak)
    const g = ss(0.25, PM, p) * (1 - ss(PM + 0.02, PM + 0.2, p));
    const j = NRING; a[j * 3] = F[0]; a[j * 3 + 1] = surfaceH(F[0], F[1], t, W) + 1; a[j * 3 + 2] = F[1]; sz[j] = 6 + 16 * g;
    cc[j * 4] = 1; cc[j * 4 + 1] = 0.93; cc[j * 4 + 2] = 0.8; cc[j * 4 + 3] = 0.55 * g;
    touch(ng);
  }
  // ---- spray off the rising peak (gravity arcs, offshore wind) ----
  {
    const r = rng(77); const a = sg.attributes.position.array as Float32Array, sz = sg.attributes.aS.array as Float32Array, cc = sg.attributes.aC.array as Float32Array;
    const pStart = PM + 0.2;
    for (let i = 0; i < NSPRAY; i++) {
      const bp = pStart + r() * (1 - pStart) * 0.95; const l = (r() - 0.5) * 2 * W.pk[1] * 0.9; const mist = r() < 0.3; const vy = 3 + r() * 5, vz = 2.5 + r() * 6, vx = (r() - 0.5) * 2, sz0 = mist ? 1.2 + r() * 1.6 : 0.1 + r() * 0.22;
      const life = 1.6 + r();
      // emission point: crest at birth progress
      const Wb = waveState(bp); const tb = bp; const crestH = Wb.hp / (1 + Math.pow(l / Wb.pk[1], 2)); const crestZ = F[1] + 0.012 * l * l - 0.4 * Math.pow(Wb.kPk, 1.6) * crestH;
      const tau = (p - tb) * 12; // ~seconds (scene ≈ 12 s)
      let al = 0, x = 0, y = -50, z = 0;
      if (tau > 0 && tau < life && crestH > 8) {
        x = F[0] + l + vx * tau; z = crestZ + 0.5 + vz * tau; y = crestH + 0.4 + vy * tau - 4.9 * tau * tau;
        al = (1 - tau / life) * (mist ? 0.12 : 0.75) * ss(0, 0.15, tau); if (y < surfaceH(x, z, t, W)) al = 0;
      }
      a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; sz[i] = sz0 * (1 + tau * 0.6);
      cc[i * 4] = 0.95; cc[i * 4 + 1] = 0.98; cc[i * 4 + 2] = 1; cc[i * 4 + 3] = al;
    }
    touch(sg);
  }
  return (
    <>
      <Setup bg="#c9d5da" fogCol="#c3d0d6" fogDen={fogD} exposure={1.0} />
      <Cam pos={cpos} look={clook} up={up} fov={FOV} shiftPx={150} roll={roll} />
      <PtScale m={[am, rm, im, sm, nm]} fov={FOV} />
      <mesh material={sky} renderOrder={-10}><sphereGeometry args={[1600, 32, 16]} /></mesh>
      <hemisphereLight args={['#dfeaf2', '#5b5244', 0.75]} />
      <directionalLight position={[-30, 32, 90]} intensity={1.7} color="#fff0da" />
      <directionalLight position={[60, 40, -60]} intensity={0.45} color="#a9c4d8" />
      <mesh geometry={terrain} material={seabed} />
      <mesh geometry={wgeo} material={water} renderOrder={2} />
      <points geometry={ig} material={im} renderOrder={3} />
      <points geometry={rg} material={rm} renderOrder={4} />
      <points geometry={ag} material={am} renderOrder={5} />
      <points geometry={ng} material={nm} renderOrder={6} />
      <points geometry={sg} material={sm} renderOrder={7} />
    </>
  );
};

export const S4Focus: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame(); const p = clamp(f / Math.max(1, dur - 1)); const sec = f / 60;
  return (
    <AbsoluteFill style={{backgroundColor: '#0B0E14'}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: FOV, position: [0, 200, 0], near: 0.1, far: 2000}}>
        <Inner p={p} sec={sec} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 90% 75% at 50% 55%, rgba(0,0,0,0) 55%, rgba(6,10,16,0.5) 100%)', pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
