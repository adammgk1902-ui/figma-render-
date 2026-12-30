// Ocean Glow v2 — same 8 scenes/events/timings/captions/labels as v1; 3D upgraded to the
// fv-3d claimed standard: PMREM env image lighting, kit Lights rigs with soft shadows,
// post chain (HalfFloat MSAA -> DOF -> bloom threshold ~2.4, only hdr() emissives glow ->
// vignette+grain), PBR/physical materials via material() presets + MeshPhysicalMaterial
// (transmission membrane, sheen/clearcoat cell body, iridescence), detailed procedural
// models (armored theca plates, cingulum+sulcus, TubeGeometry flagella, chromatin nucleus,
// scintillon vesicle clusters, displaced 3D water mesh, segmented copepod, lofted fish),
// camera fov 28-32 with fitDistance (subject 60-85% frame), Callouts3D projected labels.
// Every motion is a pure function of the scene-local frame (seek-safe, no clocks/random).
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill } from "remotion";
import * as THREE from "three";
import { useEvents, type SceneComponent } from "../../../src/storyboard/SceneContext";
import {
  Callouts3D, ContactShadows, Lights, Particles, Scene3D, clamp01, fitDistance, hdr, lerp,
  material, noiseTexture, orbitMove, projectPoint, type CamPose, type ParticleFn, type V3,
} from "../../../src/three";
import { EASE, drift, mix, rand } from "../../../src/animation/motion";
import { FONT_MONO, FONT_SANS } from "../../../src/themes/fonts";

const CYAN = "#3FD2FF";
const PALE = "#E6F7FF";
const AMBER = "#FFB547";
const ACID = "#FF7A4D";
const RED = "#FF5A5A";
const INK = "#F2F7FF";
const MUTED = "#93A7C4";
const BG = { top: "#04102B", bottom: "#01040D", glow: { color: "rgba(30,110,255,0.20)", x: 0.5, y: 0.62, r: 0.85 } };
const ASPECT = 1080 / 1920;
/** fv-3d post: bloom threshold 2.4 — lit surfaces stay under it, hdr() bioluminescence blooms. */
const post = (focus: number, dof = false) => ({
  bloom: { strength: 0.62, radius: 0.52, threshold: 2.4 },
  ...(dof ? { dof: { focus, aperture: 0.0011, maxblur: 0.0075 } } : {}),
  clamp: 5, vignette: 0.44, grain: 0.028,
});

/* ------------------------------------------------------------------ 2D helpers (unchanged text/layout) */
const Chip: React.FC<{ x?: number; y: number; text: string; color?: string; t: number; center?: boolean; size?: number }> = ({ x = 64, y, text, color = CYAN, t, center, size = 27 }) => (
  <div style={{ position: "absolute", left: center ? 0 : x, right: center ? 0 : undefined, top: y, display: "flex", justifyContent: center ? "center" : "flex-start", opacity: t, transform: `translateY(${(1 - t) * 16}px)` }}>
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 22px", borderRadius: 999, background: "rgba(3,12,28,0.86)", border: `1.5px solid ${color}99`, boxShadow: `0 12px 34px rgba(0,0,0,0.5), 0 0 26px ${color}33`, fontFamily: `"${FONT_MONO}"`, fontSize: size, fontWeight: 700, color, letterSpacing: "0.05em", whiteSpace: "nowrap" }}>
      <div style={{ width: 12, height: 12, borderRadius: 6, background: color, boxShadow: `0 0 14px ${color}` }} />
      {text}
    </div>
  </div>
);

const BigLabel: React.FC<{ y: number; text: string; sub?: string; t: number; color?: string; size?: number }> = ({ y, text, sub, t, color = INK, size = 76 }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: t, transform: `translateY(${(1 - t) * 22}px) scale(${mix(0.94, 1, t)})` }}>
    <div style={{ fontFamily: `"${FONT_SANS}"`, fontSize: size, fontWeight: 800, letterSpacing: "0.01em", color, textShadow: `0 6px 34px rgba(0,0,0,0.65), 0 0 42px ${CYAN}44` }}>{text}</div>
    {sub ? <div style={{ fontFamily: `"${FONT_MONO}"`, fontSize: 27, fontWeight: 600, letterSpacing: "0.14em", color: MUTED, marginTop: 8 }}>{sub}</div> : null}
  </div>
);

const FlashOverlay: React.FC<{ frame: number; atFrame: number; strength?: number }> = ({ frame, atFrame, strength = 0.16 }) => (
  <AbsoluteFill style={{ background: CYAN, mixBlendMode: "screen", opacity: frame >= atFrame ? Math.max(0, strength - (frame - atFrame) * 0.014) : 0, pointerEvents: "none" }} />
);

/* ------------------------------------------------------------------ procedural textures */
function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
let _moonTex: THREE.Texture | null = null;
function moonTexture() {
  if (_moonTex) return _moonTex;
  _moonTex = canvasTexture(512, (g, s) => {
    g.fillStyle = "#D8DEE6"; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) { const v = 185 + rand(i * 3 + 1) * 55; g.fillStyle = `rgb(${v},${v + 4},${v + 10})`; g.fillRect(rand(i * 5 + 2) * s, rand(i * 7 + 3) * s, 2.5, 2.5); }
    for (let i = 0; i < 46; i++) { // maria + craters with rim highlight
      const x = rand(i * 11 + 4) * s, y = rand(i * 13 + 5) * s, r = 7 + rand(i * 17 + 6) * (i < 7 ? 62 : 22);
      const grad = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      grad.addColorStop(0, i < 7 ? "rgba(120,132,148,0.55)" : "rgba(150,160,175,0.75)");
      grad.addColorStop(0.82, "rgba(165,175,190,0.35)"); grad.addColorStop(1, "rgba(235,240,248,0.5)");
      g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    }
  });
  return _moonTex;
}
let _chromTex: THREE.Texture | null = null;
function chromatinTexture() {
  if (_chromTex) return _chromTex;
  _chromTex = canvasTexture(512, (g, s) => {
    g.fillStyle = "#4A2E7A"; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 340; i++) { // condensed chromatin strands (dinoflagellate dinokaryon)
      const x = rand(i * 3 + 1) * s, y = rand(i * 5 + 2) * s, a = rand(i * 7 + 3) * 6.283, l = 16 + rand(i * 11 + 4) * 42;
      g.strokeStyle = i % 3 ? "rgba(168,132,235,0.75)" : "rgba(96,62,160,0.9)";
      g.lineWidth = 2.5 + rand(i * 13 + 5) * 4; g.lineCap = "round";
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a + 0.7) * l * 0.5, y + Math.sin(a + 0.7) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  });
  return _chromTex;
}
let _plateTex: THREE.Texture | null = null;
function plateTexture() {
  if (_plateTex) return _plateTex;
  _plateTex = canvasTexture(512, (g, s) => {
    g.fillStyle = "#8A5A28"; g.fillRect(0, 0, s, s);
    const rows = 7, cols = 9;
    for (let rI = 0; rI < rows; rI++) for (let cI = -1; cI < cols; cI++) {
      const w = s / cols, h = s / rows, x = cI * w + (rI % 2 ? w / 2 : 0), y = rI * h;
      const v = 0.82 + rand(rI * 31 + cI * 7 + 3) * 0.36;
      g.fillStyle = `rgb(${Math.round(150 * v)},${Math.round(98 * v)},${Math.round(44 * v)})`;
      g.strokeStyle = "rgba(38,22,6,0.95)"; g.lineWidth = 5;
      g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h - 6, 12); g.fill(); g.stroke();
      for (let d = 0; d < 14; d++) { g.fillStyle = "rgba(52,32,10,0.55)"; g.beginPath(); g.arc(x + 8 + rand(d * 17 + rI * 3 + cI) * (w - 16), y + 8 + rand(d * 19 + cI * 5) * (h - 16), 2.2, 0, 6.283); g.fill(); }
    }
  });
  return _plateTex;
}

/* ------------------------------------------------------------------ detailed geometry builders */
/** Armored theca: sphere displaced into staggered cellulose plates with recessed sutures + vertex-colour variation. */
function thecaGeometry(radius = 1, detail = 72) {
  const geo = new THREE.SphereGeometry(radius, detail, Math.round(detail * 0.72));
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const theta = Math.atan2(n.z, n.x); // -pi..pi
    const phi = Math.acos(Math.max(-1, Math.min(1, n.y))); // 0..pi
    const rows = 7, colsN = 11;
    const row = Math.floor((phi / Math.PI) * rows);
    const u = ((theta + Math.PI) / (2 * Math.PI)) * colsN + (row % 2 ? 0.5 : 0);
    const fu = Math.abs(u - Math.floor(u) - 0.5) * 2; // 0 centre, 1 suture
    const fv = Math.abs((phi / Math.PI) * rows - row - 0.5) * 2;
    const suture = Math.max(0, Math.max(fu, fv) - 0.78) / 0.22;
    const dome = 1 - Math.pow(Math.max(fu, fv), 2) * 0.5;
    const groove = Math.exp(-Math.pow(n.y / 0.13, 2)) * 0.055; // cingulum recess at equator
    const sulcus = Math.exp(-Math.pow(Math.atan2(n.x, n.z) / 0.16, 2)) * (n.y < 0.05 ? 0.035 : 0);
    const r = radius * (1 + dome * 0.016 - suture * suture * 0.028 - groove - sulcus);
    v.copy(n).multiplyScalar(r);
    v.y *= 1.16; // epicone/hypocone elongation
    pos.setXYZ(i, v.x, v.y, v.z);
    const plateId = row * 17 + Math.floor(u);
    const tone = (0.8 + rand(plateId * 13 + 7) * 0.42) * (1 - suture * 0.55) * (1 - groove * 6);
    cols[i * 3] = tone; cols[i * 3 + 1] = tone * 0.96; cols[i * 3 + 2] = tone * 0.9;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Animated tube (flagellum / antenna) — geometry updated in place, pure function of t via points. */
const Tube: React.FC<{ points: V3[]; radius: number; mat: THREE.Material; radial?: number }> = ({ points, radius, mat, radial = 9 }) => {
  const rings = points.length;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(rings * radial * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(rings * radial * 3), 3));
    const idx: number[] = [];
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + (j + 1) % radial, c = (i + 1) * radial + j, d = (i + 1) * radial + (j + 1) % radial;
      idx.push(a, c, b, b, c, d);
    }
    g.setIndex(idx);
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rings, radial]);
  useLayoutEffect(() => {
    const pos = geo.attributes.position.array as Float32Array;
    const nor = geo.attributes.normal.array as Float32Array;
    const P = points.map((p) => new THREE.Vector3(...p));
    const up = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < rings; i++) {
      const tan = P[Math.min(rings - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
      let n1 = new THREE.Vector3().crossVectors(tan, up);
      if (n1.lengthSq() < 0.01) n1 = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0));
      n1.normalize();
      const n2 = new THREE.Vector3().crossVectors(tan, n1).normalize();
      const r = radius * (1 - (i / (rings - 1)) * 0.62);
      for (let j = 0; j < radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        const dir = n1.clone().multiplyScalar(Math.cos(a)).add(n2.clone().multiplyScalar(Math.sin(a)));
        const k = (i * radial + j) * 3;
        pos[k] = P[i].x + dir.x * r; pos[k + 1] = P[i].y + dir.y * r; pos[k + 2] = P[i].z + dir.z * r;
        nor[k] = dir.x; nor[k + 1] = dir.y; nor[k + 2] = dir.z;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
    geo.computeBoundingSphere();
  });
  return <mesh geometry={geo} material={mat} castShadow />;
};

/** Waving flagellum curve points from an origin along a direction. */
function flagellumPoints(from: V3, dir: V3, len: number, t: number, wave = 0.16, n = 42): V3[] {
  const d = new THREE.Vector3(...dir).normalize();
  const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 0, 1)).normalize();
  const side2 = new THREE.Vector3().crossVectors(d, side).normalize();
  return Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1);
    const w1 = Math.sin(u * 7.5 - t * 8) * wave * u;
    const w2 = Math.cos(u * 6 - t * 8) * wave * 0.55 * u;
    const p = new THREE.Vector3(...from).add(d.clone().multiplyScalar(len * u))
      .add(side.clone().multiplyScalar(w1)).add(side2.clone().multiplyScalar(w2));
    return [p.x, p.y, p.z] as V3;
  });
}

/* ------------------------------------------------------------------ stars / moon */
const Stars: React.FC<{ t: number; count?: number }> = ({ t, count = 320 }) => {
  const fn: ParticleFn = (i, r, o) => {
    o.x = (r[0] * 2 - 1) * 8; o.y = 1.0 + r[1] * 4.6; o.z = -6.5 - r[2] * 3;
    o.size = 0.35 + r[3] * 0.7;
    o.alpha = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(t * (1 + r[3] * 2) + r[0] * 40));
    o.r = 0.8; o.g = 0.9; o.b = 1;
  };
  return <Particles count={count} fn={fn} size={0.035} intensity={0.9} core={0.5} seed={7} maxPx={7} />;
};

/** Lit moon: textured/bump sphere + halo shell (below bloom threshold). */
const Moon: React.FC<{ pos: V3; r?: number; dim?: number }> = ({ pos, r = 0.42, dim = 0 }) => {
  const mat = useMemo(() => {
    const m = material("ceramic", { color: "#E8EEF4" }) as THREE.MeshPhysicalMaterial;
    m.map = moonTexture(); m.bumpMap = moonTexture(); m.bumpScale = 0.6;
    m.roughness = 0.92; m.clearcoat = 0;
    m.emissive = new THREE.Color("#8FA6BC"); m.emissiveIntensity = 0.18;
    return m;
  }, []);
  return (
    <group position={pos}>
      <mesh material={mat} rotation={[0.2, 0.7, 0]}>
        <sphereGeometry args={[r, 56, 42]} />
      </mesh>
      <mesh scale={1.32}>
        <sphereGeometry args={[r, 32, 24]} />
        <meshBasicMaterial color="#BFD8F2" transparent opacity={0.035 * (1 - dim)} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.BackSide} />
      </mesh>
      <pointLight position={[0.6, 0.5, 1.6]} intensity={2.2 * (1 - dim * 0.7)} color="#CFE4FF" distance={14} />
    </group>
  );
};

/* ------------------------------------------------------------------ real 3D water surface */
function crestZ(x: number, t: number) { return -0.35 + 0.55 * Math.sin(x * 0.55 - t * 0.8); }
function waveField(x: number, z: number, t: number) {
  const swell = 0.1 * Math.sin(1.15 * x + 1.8 * t) + 0.09 * Math.sin(1.9 * z - 1.35 * t + x * 0.55)
    + 0.03 * Math.sin(3.4 * x - 2.6 * t + 1.7 * z);
  const d = z - crestZ(x, t);
  const crest = Math.exp(-(d * d) / 0.6);
  const face = Math.exp(-Math.pow(d - 1.05, 2) / 1.15) * 0.38;
  const trough = -Math.exp(-Math.pow(d + 1.5, 2) / 1.6) * 0.22;
  const ridge2 = Math.exp(-Math.pow(d + 2.3, 2) / 0.5) * 0.55;
  return { y: -0.95 + swell + crest * 1.25 + face + trough + ridge2, crest: Math.max(crest, ridge2 * 0.8), d };
}

/** Displaced water mesh: vertex displacement + HDR vertex-colour crest ignition, pure function of t.
 *  Physical material (clearcoat, low roughness) so env PMREM reflections/fresnel read as water. */
const WaterMesh: React.FC<{ t: number; glow: number; touch?: { x: number; z: number; r: number; k: number } }> = ({ t, glow, touch }) => {
  const NX = 132, NZ = 92, W = 12, D = 11.5;
  const { geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NX * NZ * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(NX * NZ * 3), 3));
    const idx: number[] = [];
    for (let iz = 0; iz < NZ - 1; iz++) for (let ix = 0; ix < NX - 1; ix++) {
      const a = iz * NX + ix, b = a + 1, c = a + NX, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    g.setIndex(idx);
    const m = new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: 0.17, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12,
      envMapIntensity: 1.05, specularIntensity: 0.85, bumpMap: noiseTexture(21, 256, 0.5, 0.5), bumpScale: 0.35,
    });
    return { geo: g, mat: m };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    const pos = geo.attributes.position.array as Float32Array;
    const col = geo.attributes.color.array as Float32Array;
    for (let iz = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) {
      const x0 = -W / 2 + (ix / (NX - 1)) * W;
      const z = 5.4 - (iz / (NZ - 1)) * D;
      const { y, crest, d } = waveField(x0, z, t);
      // steepen the breaking face: pull vertices toward the crest line
      const x = x0 + Math.sin(x0 * 0.55 - t * 0.8) * 0.05 * crest;
      const zz = z - crest * 0.16 * Math.sign(d || 1);
      const k = (iz * NX + ix) * 3;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = zz;
      const depth = clamp01((z + 5.2) / D);
      let lit = Math.pow(clamp01(crest * 1.12 - 0.06), 1.35) * glow;
      if (touch && touch.k > 0) {
        const dist = Math.hypot(x - touch.x, z - touch.z);
        lit = Math.max(lit, Math.exp(-Math.pow(dist - touch.r, 2) / 0.09) * touch.k);
      }
      // deep water diffuse -> HDR crest colour (vertex colour > 1 blooms through the post threshold)
      col[k] = lerp(0.012 + 0.03 * depth, 0.16, lit);
      col[k + 1] = lerp(0.1 + 0.07 * depth, 1.35, lit * lit);
      col[k + 2] = lerp(0.34 + 0.14 * depth, 2.3, lit * lit);
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  });
  return <mesh geometry={geo} material={mat} receiveShadow />;
};

/** Crest foam + bioluminescent sparks (hdr particle colours -> bloom). */
const CrestFoam: React.FC<{ t: number; p: number; count?: number; seed?: number }> = ({ t, p, count = 1300, seed = 11 }) => {
  const fn: ParticleFn = (i, r, o) => {
    const x = (r[0] * 2 - 1) * 4.6;
    const z = crestZ(x, t) + (r[1] - 0.38) * 1.5;
    const local = clamp01(p * 1.55 - r[2] * 0.55);
    const { y, crest } = waveField(x, z, t);
    const foam = r[3] > 0.72;
    o.x = x + Math.sin(t * 2.2 + r[3] * 30) * 0.06;
    o.y = y + 0.04 + local * 0.34 * r[3] * crest + Math.sin(t * 3 + r[0] * 40) * 0.025;
    o.z = z + local * 0.3 * (r[1] - 0.5);
    o.alpha = local * (0.3 + 0.7 * crest) * (0.65 + 0.35 * Math.sin(t * 7 + r[2] * 50));
    o.size = foam ? 0.4 + r[3] * 0.5 : 0.55 + r[3] * 1.1;
    if (foam) { o.r = 0.5; o.g = 0.68; o.b = 0.8; } else { o.r = 0.22; o.g = 0.85; o.b = 1.5; }
  };
  return <Particles count={count} fn={fn} size={0.055} intensity={1.85} core={0.7} seed={seed} maxPx={17} />;
};

/** Underwater marine-snow motes for depth (DOF blurs the far ones). */
const Motes: React.FC<{ t: number; lit?: number; count?: number; seed?: number }> = ({ t, lit = 0.4, count = 700, seed = 31 }) => {
  const fn: ParticleFn = (i, r, o) => {
    o.x = (r[0] * 2 - 1) * 4.2;
    o.y = (r[1] * 2 - 1) * 2.6 + Math.sin(t * 0.7 + r[2] * 30) * 0.08;
    o.z = -3.4 + r[2] * 4.2;
    o.alpha = 0.1 + lit * 0.5 * (0.5 + 0.5 * Math.sin(t * 2.4 + r[3] * 40));
    o.size = 0.4 + r[3] * 0.9;
    o.r = 0.25; o.g = 0.8; o.b = 1.3;
  };
  return <Particles count={count} fn={fn} size={0.042} intensity={1.9} core={0.65} seed={seed} maxPx={12} />;
};

/* ------------------------------------------------------------------ scintillons + cell */
const PACKETS = Array.from({ length: 20 }, (_, i) => {
  const y = 1 - (i / 19) * 2;
  const rad = Math.sqrt(Math.max(0, 1 - y * y));
  const th = i * 2.39996;
  const rr = 1.0 + rand(i * 3 + 1) * 0.14;
  return { pos: [Math.cos(th) * rad * rr, y * rr * 0.92, Math.sin(th) * rad * rr] as V3, s: 0.075 + rand(i * 7 + 2) * 0.04 };
});
/** vesicle offsets inside one scintillon cluster */
const VESICLES = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * Math.PI * 2;
  return [Math.cos(a) * 0.62, Math.sin(a * 2) * 0.4, Math.sin(a) * 0.62] as V3;
});

/** One scintillon: clustered vesicles around an emissive core (hdr -> blooms when armed). */
const Scintillon: React.FC<{ pos: V3; s: number; t: number; i: number; glow: number; color: string; hi?: boolean }> = ({ pos, s, t, i, glow, color, hi }) => {
  const pulse = 1 + 0.15 * Math.sin(t * 4 + i * 1.7) * glow;
  const shell = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: "#5FB8DC", roughness: 0.22, transmission: 0.5, thickness: 0.25, ior: 1.38,
    clearcoat: 0.7, transparent: true, opacity: 0.55, envMapIntensity: 0.9,
  }), []);
  return (
    <group position={pos} scale={s * pulse * (hi ? 1.45 : 1)}>
      <mesh>
        <sphereGeometry args={[0.52, 20, 16]} />
        <meshBasicMaterial color={hdr(color, 0.55 + glow * 2.7 + (hi ? 1.8 : 0))} toneMapped />
      </mesh>
      {VESICLES.map((off, j) => (
        <mesh key={j} position={off} material={shell} castShadow>
          <sphereGeometry args={[0.42, 16, 12]} />
        </mesh>
      ))}
    </group>
  );
};

/** Detailed cell cutaway: transmission membrane, sheen cytoplasm, chromatin nucleus + nucleolus,
 *  chloroplasts, scintillon clusters, cingulum groove + flagella. Pure function of t. */
const Cell: React.FC<{
  t: number; packetGlow?: number; acid?: number; flash?: number; squash?: number; highlight?: number; radius?: number; flagella?: boolean;
}> = ({ t, packetGlow = 0.5, acid = 0, flash = 0, squash = 0, highlight = -1, radius = 1.35, flagella = true }) => {
  const k = radius / 1.35;
  const mats = useMemo(() => {
    const membrane = material("glass", { color: "#BFE6F7" }) as THREE.MeshPhysicalMaterial;
    membrane.transmission = 0.86; membrane.thickness = 0.9; membrane.ior = 1.36;
    membrane.roughness = 0.07; membrane.iridescence = 0.45; membrane.iridescenceIOR = 1.3;
    membrane.attenuationColor = new THREE.Color("#7FC8E8"); membrane.attenuationDistance = 1.6;
    membrane.envMapIntensity = 1.6; membrane.specularIntensity = 1.1;
    const cytoplasm = material("silicone", { color: "#2E7FB8" }) as THREE.MeshPhysicalMaterial;
    cytoplasm.transparent = true; cytoplasm.opacity = 0.17; cytoplasm.roughness = 0.32;
    cytoplasm.sheen = 1; cytoplasm.sheenColor = new THREE.Color(CYAN); cytoplasm.clearcoat = 0.5;
    cytoplasm.depthWrite = false;
    const nucleus = new THREE.MeshPhysicalMaterial({
      map: chromatinTexture(), bumpMap: chromatinTexture(), bumpScale: 0.5,
      roughness: 0.42, clearcoat: 0.65, clearcoatRoughness: 0.3, sheen: 0.6,
      sheenColor: new THREE.Color("#B79CED"), emissive: "#2A1850", emissiveIntensity: 0.5, envMapIntensity: 0.9,
    });
    const chloro = new THREE.MeshPhysicalMaterial({
      color: "#8A6A34", roughness: 0.5, clearcoat: 0.4, sheen: 0.5, sheenColor: new THREE.Color(AMBER),
      emissive: "#3A2008", emissiveIntensity: 0.45, bumpMap: noiseTexture(33, 256, 0.55, 0.5), bumpScale: 0.4,
    });
    const groove = material("rubber", { color: "#1D5A80" });
    const flag = new THREE.MeshPhysicalMaterial({ color: "#D8B878", roughness: 0.42, clearcoat: 0.6, sheen: 0.7, sheenColor: new THREE.Color("#FFE2A8"), emissive: "#2A1E08", emissiveIntensity: 0.4 });
    return { membrane, cytoplasm, nucleus, chloro, groove, flag };
  }, []);
  const rotY = t * 0.14;
  return (
    <group scale={[k * (1 + squash * 0.1), k * (1 - squash * 0.14), k]} rotation={[0.1 * Math.sin(t * 0.4), rotY, 0.05 * Math.sin(t * 0.3)]}>
      {/* cytoplasm body (subsurface look: sheen + clearcoat) */}
      <mesh material={mats.cytoplasm} renderOrder={2}>
        <sphereGeometry args={[1.3, 56, 42]} />
      </mesh>
      {/* nucleus: chromatin texture, double envelope, nucleolus */}
      <group position={[-0.34, 0.24, -0.18]} rotation={[0.3, t * 0.1, 0.15]}>
        <mesh material={mats.nucleus} castShadow receiveShadow>
          <sphereGeometry args={[0.39, 48, 36]} />
        </mesh>
        <mesh scale={1.045}>
          <sphereGeometry args={[0.39, 40, 30]} />
          <meshPhysicalMaterial color="#C9B3F2" transparent opacity={0.22} roughness={0.15} transmission={0.6} thickness={0.2} depthWrite={false} />
        </mesh>
        <mesh position={[0.14, -0.1, 0.3]}>
          <sphereGeometry args={[0.16, 28, 22]} />
          <meshPhysicalMaterial color="#5A3A9E" roughness={0.35} clearcoat={0.8} emissive="#24104A" emissiveIntensity={0.6} />
        </mesh>
      </group>
      {/* chloroplasts: flattened amber discs */}
      {Array.from({ length: 7 }, (_, i) => {
        const a = i * 2.4 + 0.6, y = -0.75 + (i % 4) * 0.48;
        const rr = Math.sqrt(Math.max(0.2, 1.15 * 1.15 - y * y)) * 0.82;
        return (
          <mesh key={i} material={mats.chloro} position={[Math.cos(a) * rr, y, Math.sin(a) * rr]}
            rotation={[rand(i * 3 + 1) * 2, a, rand(i * 5 + 2) * 2]} scale={[1, 0.38, 0.72]} castShadow>
            <sphereGeometry args={[0.145, 28, 20]} />
          </mesh>
        );
      })}
      {/* scintillon clusters at the periphery */}
      {PACKETS.map((pk, i) => {
        const hi = i === highlight;
        const col = hi ? (highlight === 9 ? CYAN : AMBER) : acid > 0.4 ? ACID : "#2FA8E0";
        return <Scintillon key={i} pos={pk.pos} s={pk.s * 1.22 * (1 + flash * 0.5)} t={t} i={i} glow={packetGlow + flash * 0.9} color={col} hi={hi} />;
      })}
      {/* cingulum (equatorial groove) + sulcus */}
      <mesh material={mats.groove} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1]}>
        <torusGeometry args={[1.32, 0.028, 12, 72]} />
      </mesh>
      <mesh material={mats.groove} position={[0, -0.62, 1.24]} rotation={[0.32, 0, 0]}>
        <boxGeometry args={[0.055, 0.95, 0.05]} />
      </mesh>
      {/* transmission membrane over everything */}
      <mesh material={mats.membrane} renderOrder={5}>
        <sphereGeometry args={[1.37, 64, 48]} />
      </mesh>
      {flagella ? (
        <>
          {/* transverse flagellum beating inside the cingulum */}
          <Tube radius={0.026} mat={mats.flag} points={Array.from({ length: 46 }, (_, i) => {
            const u = i / 45, a = u * Math.PI * 1.65 + 0.5;
            const rr = 1.34 + Math.sin(u * 16 - t * 9) * 0.045;
            return [Math.cos(a) * rr, Math.sin(u * 16 - t * 9) * 0.05, Math.sin(a) * rr] as V3;
          })} />
          {/* longitudinal flagellum trailing from the sulcus */}
          <Tube radius={0.03} mat={mats.flag} points={flagellumPoints([0, -1.18, 0.42], [0.3, -1, 0.35], 1.65, t, 0.2)} />
        </>
      ) : null}
      {flash > 0.02 ? (
        <mesh scale={1 + flash * 0.6} renderOrder={6}>
          <sphereGeometry args={[1.52, 48, 36]} />
          <meshBasicMaterial color={hdr(CYAN, 3.2)} transparent opacity={flash * 0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ) : null}
      <pointLight position={[0, 0, 1.8]} intensity={2 + packetGlow * 7 + flash * 26} color={CYAN} distance={9} />
    </group>
  );
};

/** Hero dinoflagellate: armored theca plates, groove + sulcus, two flagella, glowing scintillons under plates. */
const HeroDino: React.FC<{ t: number; glow: number; scale?: number }> = ({ t, glow, scale = 1 }) => {
  const geo = useMemo(() => thecaGeometry(1.08, 84), []);
  const mats = useMemo(() => {
    const theca = new THREE.MeshPhysicalMaterial({
      map: plateTexture(), vertexColors: true, bumpMap: plateTexture(), bumpScale: 0.55,
      roughness: 0.52, clearcoat: 0.45, clearcoatRoughness: 0.35, sheen: 0.45,
      sheenColor: new THREE.Color("#FFCF8A"), iridescence: 0.28, iridescenceIOR: 1.32,
      emissive: "#0B2E4A", emissiveIntensity: 0.32 + glow * 0.2, envMapIntensity: 0.8,
    });
    const groove = material("rubber", { color: "#4A3418" });
    const flag = new THREE.MeshPhysicalMaterial({ color: "#D8B878", roughness: 0.4, clearcoat: 0.65, sheen: 0.8, sheenColor: new THREE.Color("#FFE2A8"), emissive: "#33240A", emissiveIntensity: 0.5 });
    return { theca, groove, flag };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  mats.theca.emissiveIntensity = 0.25 + glow * 0.35;
  return (
    <group scale={scale} rotation={[0.08, Math.sin(t * 0.42) * 0.42, 0.06 * Math.sin(t * 0.55)]}>
      <mesh geometry={geo} material={mats.theca} castShadow receiveShadow />
      {/* cingulum recess ring + transverse flagellum */}
      <mesh material={mats.groove} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.05, 0.032, 12, 80]} />
      </mesh>
      <Tube radius={0.028} mat={mats.flag} points={Array.from({ length: 52 }, (_, i) => {
        const u = i / 51, a = u * Math.PI * 1.8 + 0.4;
        const rr = 1.08 + Math.sin(u * 18 - t * 9.5) * 0.05;
        return [Math.cos(a) * rr, Math.sin(u * 18 - t * 9.5) * 0.055, Math.sin(a) * rr] as V3;
      })} />
      {/* sulcus + longitudinal flagellum */}
      <mesh material={mats.groove} position={[0, -0.55, 0.98]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.06, 0.92, 0.05]} />
      </mesh>
      <Tube radius={0.032} mat={mats.flag} points={flagellumPoints([0, -1.12, 0.34], [0.28, -1, 0.3], 1.8, t + 1.2, 0.22)} />
      {/* scintillons glowing through the plates */}
      {PACKETS.slice(0, 16).map((pk, i) => (
        <mesh key={i} position={[pk.pos[0] * 0.94, pk.pos[1] * 1.02, pk.pos[2] * 0.94]}>
          <sphereGeometry args={[0.062, 16, 12]} />
          <meshBasicMaterial color={hdr(CYAN, 0.6 + glow * 3.6)} toneMapped />
        </mesh>
      ))}
      <pointLight position={[0.4, 0.3, 2]} intensity={1 + glow * 4.5} color={CYAN} distance={8} />
    </group>
  );
};

/* ------------------------------------------------------------------ copepod + predator */
const Copepod: React.FC<{ t: number; lit: number }> = ({ t, lit }) => {
  const mats = useMemo(() => {
    const shell = new THREE.MeshPhysicalMaterial({
      map: plateTexture(), bumpMap: plateTexture(), bumpScale: 0.4, color: "#E8B078",
      roughness: 0.3, transmission: 0.38, thickness: 0.7, ior: 1.38, clearcoat: 0.9,
      clearcoatRoughness: 0.18, sheen: 0.6, sheenColor: new THREE.Color("#FFD9A8"),
      iridescence: 0.35, emissive: "#0B2E4A", emissiveIntensity: 0.2, envMapIntensity: 1.35,
    });
    const limb = new THREE.MeshPhysicalMaterial({ color: "#A8763E", roughness: 0.42, clearcoat: 0.6, sheen: 0.6, sheenColor: new THREE.Color("#FFE2A8"), emissive: "#0B2E4A", emissiveIntensity: 0.15 });
    const gut = new THREE.MeshPhysicalMaterial({ color: "#6E7A2E", roughness: 0.5, clearcoat: 0.4, emissive: "#1E2608", emissiveIntensity: 0.5 });
    return { shell, limb, gut };
  }, []);
  mats.shell.emissiveIntensity = 0.15 + lit * 0.85;
  const segs = [0.46, 0.44, 0.4, 0.35, 0.29, 0.23, 0.17, 0.12];
  const segX = (i: number) => 0.95 - i * 0.4;
  const segY = (i: number) => Math.sin(i * 0.62) * 0.07 + i * 0.015;
  return (
    <group>
      {/* internal gut visible through the translucent carapace */}
      <Tube radius={0.13} mat={mats.gut} points={Array.from({ length: 30 }, (_, i) => {
        const u = i / 29;
        return [1.15 - u * 2.9, Math.sin(u * 5) * 0.06 + u * 0.12, 0] as V3;
      })} />
      {/* segmented carapace: overlapping plates with ridges */}
      {segs.map((r, i) => (
        <group key={i} position={[segX(i), segY(i), 0]}>
          <mesh material={mats.shell} scale={[1.28, 0.94, 0.86]} castShadow receiveShadow>
            <sphereGeometry args={[r, 40, 30]} />
          </mesh>
          <mesh material={mats.shell} position={[-r * 0.85, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.86]}>
            <torusGeometry args={[r * 0.88, r * 0.09, 10, 36]} />
          </mesh>
          {i < 5 ? ( // dorsal ridge spines
            <mesh material={mats.limb} position={[-0.05, r * 0.92, 0]} rotation={[0, 0, 0.5]}>
              <coneGeometry args={[0.035, 0.2, 10]} />
            </mesh>
          ) : null}
        </group>
      ))}
      {/* rostrum + naupliar eye */}
      <mesh material={mats.shell} position={[1.62, 0.02, 0]} rotation={[0, 0, -Math.PI / 2.3]} scale={[1, 1, 0.6]}>
        <coneGeometry args={[0.16, 0.5, 24]} />
      </mesh>
      <mesh position={[1.48, 0.2, 0.16]}>
        <sphereGeometry args={[0.105, 22, 18]} />
        <meshPhysicalMaterial color="#8A1408" roughness={0.12} clearcoat={1} emissive="#FF3B30" emissiveIntensity={0.7 + lit * 1.6} />
      </mesh>
      <mesh position={[1.48, 0.2, -0.16]}>
        <sphereGeometry args={[0.105, 22, 18]} />
        <meshPhysicalMaterial color="#8A1408" roughness={0.12} clearcoat={1} emissive="#FF3B30" emissiveIntensity={0.7 + lit * 1.6} />
      </mesh>
      {/* long jointed antennae (tubes + joint beads + setae) */}
      {[1, -1].map((s) => {
        const pts = flagellumPoints([1.38, 0.3, 0.2 * s], [0.62, 1, 0.42 * s], 1.75, t + s, 0.13, 40);
        return (
          <group key={s}>
            <Tube points={pts} radius={0.034} mat={mats.limb} />
            {pts.filter((_, j) => j % 5 === 0).map((p, j) => (
              <mesh key={j} material={mats.limb} position={p}>
                <sphereGeometry args={[0.042 - j * 0.003, 12, 10]} />
              </mesh>
            ))}
          </group>
        );
      })}
      {/* swimming legs: two-segment jointed paddles, metachronal beat */}
      {[0.62, 0.18, -0.26, -0.68, -1.06].map((x, i) => [1, -1].map((s) => {
        const beat = Math.sin(t * 6.5 + i * 1.5 + (s > 0 ? 0 : 2.1));
        return (
          <group key={`${i}-${s}`} position={[x, -0.34, 0.3 * s]} rotation={[0.65 * s, 0, 0.5 + beat * 0.34]}>
            <mesh material={mats.limb} position={[0, -0.26, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.03, 0.54, 12]} />
            </mesh>
            <mesh material={mats.limb} position={[0, -0.54, 0]}>
              <sphereGeometry args={[0.055, 14, 12]} />
            </mesh>
            <group position={[0, -0.54, 0]} rotation={[0, 0, -0.55 + beat * 0.5]}>
              <mesh material={mats.limb} position={[0, -0.24, 0]} scale={[1.35, 1, 0.4]}>
                <coneGeometry args={[0.07, 0.44, 14]} />
              </mesh>
            </group>
          </group>
        );
      }))}
      {/* furcal rami + setae */}
      {[1, -1].map((s) => (
        <Tube key={s} radius={0.032} mat={mats.limb}
          points={flagellumPoints([-1.95, 0.14, 0.09 * s], [-1, 0.3, 0.3 * s], 0.8, t + 2 + s, 0.06, 26)} />
      ))}
      {/* egg sacs */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[-1.28, -0.3, 0.24 * s]} scale={[1.25, 0.9, 0.9]}>
          <sphereGeometry args={[0.155, 28, 22]} />
          <meshPhysicalMaterial color="#6E7A3A" roughness={0.35} transmission={0.45} thickness={0.4} clearcoat={0.7} bumpMap={noiseTexture(41, 256, 0.7, 0.5)} bumpScale={0.6} emissive="#16240A" emissiveIntensity={0.5} />
        </mesh>
      ))}
      <pointLight position={[0.3, 0.2, 1.6]} intensity={lit * 9} color={CYAN} distance={8} />
    </group>
  );
};

/** Predator fish: lathe-lofted body, fin shapes, gill + lateral line, rim-lit silhouette. */
const Predator: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const { bodyGeo, finGeo, mats } = useMemo(() => {
    const profile: Array<[number, number]> = [
      [0.02, -2.6], [0.16, -2.35], [0.3, -1.9], [0.52, -1.3], [0.74, -0.6], [0.88, 0.1],
      [0.9, 0.6], [0.8, 1.2], [0.62, 1.75], [0.4, 2.2], [0.2, 2.55], [0.05, 2.8],
    ];
    const body = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 48);
    body.rotateZ(Math.PI / 2); // axis -> X, head at -X
    body.scale(1, 1, 0.62);
    body.computeVertexNormals();
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0); finShape.quadraticCurveTo(0.55, 0.5, 1.05, 0.78);
    finShape.quadraticCurveTo(0.72, 0.18, 0.78, -0.1); finShape.quadraticCurveTo(0.4, -0.16, 0, 0);
    const fin = new THREE.ExtrudeGeometry(finShape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    const skin = new THREE.MeshPhysicalMaterial({
      color: "#1E3D5E", roughness: 0.46, clearcoat: 0.9, clearcoatRoughness: 0.2,
      sheen: 0.7, sheenColor: new THREE.Color("#7FC8E8"), iridescence: 0.4,
      bumpMap: noiseTexture(51, 256, 0.6, 0.5), bumpScale: 0.5,
      emissive: "#0A2A4A", emissiveIntensity: 0.55, envMapIntensity: 1.4,
    });
    const finMat = new THREE.MeshPhysicalMaterial({
      color: "#1C3D61", roughness: 0.45, clearcoat: 0.6, transparent: true, opacity: 0.92,
      emissive: "#0E3560", emissiveIntensity: 0.6, side: THREE.DoubleSide,
    });
    return { bodyGeo: body, finGeo: fin, mats: { skin, finMat } };
  }, []);
  const sway = Math.sin(t * 2.1) * 0.09;
  return (
    <group rotation={[0, sway, 0.03]}>
      <mesh geometry={bodyGeo} material={mats.skin} castShadow receiveShadow />
      {/* tail fin (forked, beating) */}
      <group position={[2.62, 0, 0]} rotation={[0, Math.sin(t * 2.1 + 0.9) * 0.34, 0]}>
        <mesh geometry={finGeo} material={mats.finMat} rotation={[0, 0, -0.5]} scale={[1.25, 1.5, 1]} />
        <mesh geometry={finGeo} material={mats.finMat} rotation={[0, 0, Math.PI + 0.5]} scale={[1.25, 1.5, 1]} />
      </group>
      {/* dorsal + anal + pectoral fins */}
      <mesh geometry={finGeo} material={mats.finMat} position={[0.15, 0.82, 0]} rotation={[0, 0, 0.35]} scale={[1.15, 1.05, 1]} />
      <mesh geometry={finGeo} material={mats.finMat} position={[0.9, -0.72, 0]} rotation={[0, 0, Math.PI - 0.4]} scale={[0.85, 0.8, 1]} />
      {[1, -1].map((s) => (
        <mesh key={s} geometry={finGeo} material={mats.finMat} position={[-1.45, -0.42, 0.42 * s]}
          rotation={[0.9 * s, 0.3 * s, -0.7 + Math.sin(t * 3 + s) * 0.14]} scale={[0.8, 0.75, 1]} />
      ))}
      {/* gill slit + lateral line */}
      <Tube radius={0.022} mat={mats.finMat} points={Array.from({ length: 22 }, (_, i) => {
        const u = i / 21, a = -1.15 + u * 2.3;
        return [-1.72 + Math.cos(a) * 0.14, Math.sin(a) * 0.72, 0.5] as V3;
      })} />
      <Tube radius={0.016} mat={mats.finMat} points={Array.from({ length: 34 }, (_, i) => {
        const u = i / 33;
        return [-1.6 + u * 4.1, 0.08 + Math.sin(u * 5 + t * 2.1) * 0.03, 0.52 - Math.abs(u - 0.42) * 0.5] as V3;
      })} />
      {/* eye + jaw */}
      <mesh position={[-2.18, 0.24, 0.34]}>
        <sphereGeometry args={[0.1, 22, 18]} />
        <meshPhysicalMaterial color="#1A1206" roughness={0.1} clearcoat={1} emissive="#FFE9A8" emissiveIntensity={0.45 + k * 0.8} />
      </mesh>
      <mesh material={mats.skin} position={[-2.42, -0.34 - k * 0.12, 0]} rotation={[0, 0, 0.24 + k * 0.18]} scale={[1.5, 0.42, 0.55]}>
        <sphereGeometry args={[0.34, 28, 20]} />
      </mesh>
      {/* rim light so the silhouette separates from the dark water */}
      <pointLight position={[-1, 1.6, -1.8]} intensity={6 + k * 10} color="#7FC8FF" distance={12} />
      <pointLight position={[1.5, -1.2, 2]} intensity={2.5} color={CYAN} distance={10} />
    </group>
  );
};

/* ------------------------------------------------------------------ 1. Hook */
const HookWave: SceneComponent = () => {
  const { frame, p, at } = useEvents();
  const t = frame / 30;
  const flash = p("flash", 14);
  const brk = p("break", 12);
  const glow = 0.14 + flash * 0.66 + brk * 0.42;
  const dist = 8.6;
  const pose: CamPose = orbitMove({
    target: [0, -0.15, -0.3], dist: [dist * 1.08, dist * 0.86], yaw: [-26, 14], pitch: [22, 14],
    fov: 30, start: 0, dur: 3.4, lookOffset: [0, 0.3, 0], drift: 0.03,
  }, t);
  return (
    <AbsoluteFill style={{ background: "#01040D" }}>
      <Scene3D camera={pose} background={BG} env="studio" envIntensity={0.42} exposure={1.06} post={post(dist * 0.95)}>
        <Lights rig="dark" intensity={0.95} shadowRadius={7} />
        <Stars t={t} />
        <Moon pos={[1.12, 1.82, -4.4]} r={0.38} />
        <WaterMesh t={t} glow={glow} />
        <CrestFoam t={t} p={flash} count={950} seed={11} />
        <CrestFoam t={t} p={brk} count={850} seed={23} />
        <pointLight position={[0, 0.6, 2.6]} intensity={1.2 + glow * 6} color={CYAN} distance={13} />
      </Scene3D>
      <Chip y={1436} center text="BIOLUMINESCENCE" t={p("blue", 10)} />
      <FlashOverlay frame={frame} atFrame={at("flash")} strength={0.1} />
      <FlashOverlay frame={frame} atFrame={at("break")} strength={0.13} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 2. Not moonlight */
const NotMoonlight: SceneComponent = () => {
  const { frame, p } = useEvents();
  const t = frame / 30;
  const not = p("not", 12);
  const beam = 1 - p("moonlight", 14, EASE.inOut);
  const living = p("living", 14);
  const cells = p("cells", 12);
  const dist = fitDistance(2.5, 30, ASPECT, 0.8);
  const pose: CamPose = orbitMove({
    target: [0, -0.1, 0], dist: [dist * 1.05, dist * 0.94], yaw: [-16, 12], pitch: [20, 13],
    fov: 30, start: 0, dur: 4.4, lookOffset: [0, 0.5, 0], drift: 0.025,
  }, t);
  const moonPos: V3 = [-1.95, 2.25, -1.8];
  const moonPx = projectPoint(pose, moonPos, 1080, 1920);
  const cellPos = useMemo(() => Array.from({ length: 19 }, (_, i) => ({
    pos: [(rand(i * 13 + 4) * 2 - 1) * 3.0, -1.5 + rand(i * 17 + 5) * 1.9, -1.6 + rand(i * 19 + 6) * 1.9] as V3,
    r: 0.17 + rand(i * 23 + 7) * 0.23, ph: rand(i * 29 + 8) * 6.28,
  })), []);
  const miniGeo = useMemo(() => thecaGeometry(1, 40), []);
  const miniMat = useMemo(() => new THREE.MeshPhysicalMaterial({
    map: plateTexture(), vertexColors: true, bumpMap: plateTexture(), bumpScale: 0.4, color: "#E0AA6E",
    roughness: 0.48, clearcoat: 0.5, sheen: 0.5, sheenColor: new THREE.Color(CYAN),
    transmission: 0.15, thickness: 0.5, emissive: "#0B3D66", emissiveIntensity: 0.2, envMapIntensity: 0.9,
  }), []);
  miniMat.emissiveIntensity = 0.15 + living * 0.55;
  return (
    <AbsoluteFill style={{ background: "#01040D" }}>
      <Scene3D camera={pose} background={BG} env="lab" envIntensity={0.4} exposure={1.05} post={post(dist * 0.95)}>
        <Lights rig="lab" intensity={0.8} shadowRadius={7} />
        <Stars t={t} count={190} />
        <Moon pos={moonPos} r={0.62} dim={not * 0.55} />
        {/* moonbeam cone (dies as the cross completes) */}
        {beam > 0.02 ? (
          <mesh position={[-0.55, 0.35, -1.2]} rotation={[0.12, 0, 0.42]}>
            <coneGeometry args={[1.65, 3.6, 40, 1, true]} />
            <meshBasicMaterial color="#CFE4FF" transparent opacity={0.1 * beam} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
          </mesh>
        ) : null}
        {cellPos.map((c, i) => (
          <group key={i} position={[c.pos[0] + Math.sin(t * 0.5 + c.ph) * 0.1, c.pos[1] + Math.cos(t * 0.42 + c.ph) * 0.09, c.pos[2]]}
            rotation={[c.ph, t * 0.3 + c.ph, 0]}>
            <mesh geometry={miniGeo} material={miniMat} scale={c.r} castShadow />
            <mesh>
              <sphereGeometry args={[c.r * 0.36, 20, 16]} />
              <meshBasicMaterial color={hdr(CYAN, 0.5 + living * (3.2 + Math.sin(t * 3 + c.ph)))} toneMapped />
            </mesh>
          </group>
        ))}
        <Motes t={t} lit={living} count={650} seed={31} />
        <pointLight position={[0, -0.6, 2.6]} intensity={1.5 + living * 11} color={CYAN} distance={13} />
      </Scene3D>
      {/* cross over the projected moon position */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {not > 0 ? (
          <>
            <line x1={moonPx.x - 118} y1={moonPx.y - 118} x2={moonPx.x - 118 + 236 * not} y2={moonPx.y - 118 + 236 * not} stroke={RED} strokeWidth={17} strokeLinecap="round" />
            <line x1={moonPx.x + 118} y1={moonPx.y - 118} x2={moonPx.x + 118 - 236 * p("moonlight", 10)} y2={moonPx.y - 118 + 236 * p("moonlight", 10)} stroke={RED} strokeWidth={17} strokeLinecap="round" />
          </>
        ) : null}
      </svg>
      <BigLabel y={560} text="NOT MOONLIGHT" t={not} color={PALE} size={64} />
      <Chip y={1436} center text="MADE INSIDE LIVING CELLS" t={cells} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 3. Dinoflagellates */
const DinoField: SceneComponent = () => {
  const { frame, p } = useEvents();
  const t = frame / 30;
  const name = p("name", 14, EASE.inOut);
  const single = p("single", 10);
  const huge = p("huge", 12);
  const heroGlow = 0.35 + p("glow", 12) * 0.65;
  const dist = fitDistance(1.75, 30, ASPECT, 0.8);
  const pose: CamPose = orbitMove({
    target: [0, 0, 0], dist: [dist * 1.3, dist * 0.92], yaw: [-34, 22], pitch: [30, 15],
    fov: 30, start: 0.4, dur: 4.2, lookOffset: [0, 0.42, 0], drift: 0.03,
  }, t);
  const field = useMemo(() => Array.from({ length: 56 }, (_, i) => ({
    pos: [(rand(i * 31 + 3) * 2 - 1) * 4.6, (rand(i * 37 + 4) * 2 - 1) * 2.9 - 0.2, -4.2 + rand(i * 41 + 5) * 3.6] as V3,
    r: 0.11 + rand(i * 43 + 6) * 0.26, ph: rand(i * 47 + 7) * 6.28,
  })), []);
  const fieldGeo = useMemo(() => thecaGeometry(1, 36), []);
  const fieldMat = useMemo(() => new THREE.MeshPhysicalMaterial({
    map: plateTexture(), vertexColors: true, bumpMap: plateTexture(), bumpScale: 0.35,
    roughness: 0.55, clearcoat: 0.4, sheen: 0.45, sheenColor: new THREE.Color("#FFCF8A"),
    emissive: "#0B2E4A", emissiveIntensity: 0.3, envMapIntensity: 1.2,
  }), []);
  fieldMat.emissiveIntensity = 0.2 + heroGlow * 0.45;
  const inst = useMemo(() => new THREE.InstancedMesh(fieldGeo, fieldMat, field.length), [fieldGeo, fieldMat, field.length]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3();
    field.forEach((c, i) => {
      e.set(c.ph, t * 0.3 + c.ph, c.ph * 0.4); q.setFromEuler(e);
      const densify = 1 + huge * 0.25;
      s.setScalar(c.r * densify);
      v.set(c.pos[0] + Math.sin(t * 0.35 + c.ph) * 0.18 - t * 0.06, c.pos[1] + Math.cos(t * 0.3 + c.ph) * 0.13, c.pos[2]);
      m.compose(v, q, s);
      inst.setMatrixAt(i, m);
    });
    inst.instanceMatrix.needsUpdate = true;
  });
  return (
    <AbsoluteFill style={{ background: "#01040D" }}>
      <Scene3D camera={pose} background={BG} env="studio" envIntensity={0.42} exposure={1.07} post={post(dist * 0.95, true)}>
        <Lights rig="dark" intensity={0.95} sweep={clamp01(t / 5)} shadowRadius={7} />
        <primitive object={inst} />
        <Motes t={t} lit={heroGlow * 0.7} count={520} seed={37} />
        <group position={[0, -0.18 + drift(frame, 5, 0.07, 0.8), 0]}>
          <HeroDino t={t} glow={heroGlow} scale={1.02} />
        </group>
        <ContactShadows y={-2.05} size={7} far={3.4} opacity={0.42} blur={2.4} resolution={256} color="#000814" />
      </Scene3D>
      <BigLabel y={548} text="DINOFLAGELLATES" sub="THE MAIN SOURCE OF SURFACE GLOW" t={name} size={72} />
      <Chip y={1368} center text="SINGLE-CELLED PLANKTON" t={single} />
      <Chip y={1456} center text="DRIFTING IN HUGE NUMBERS" color={AMBER} t={huge} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 4. Inside the cell */
const InsideCell: SceneComponent = () => {
  const { frame, p } = useEvents();
  const t = frame / 30;
  const packets = p("packets", 12);
  const dist = fitDistance(1.85, 30, ASPECT, 0.82);
  const pose: CamPose = orbitMove({
    target: [0, 0, 0], dist: [dist * 1.14, dist * 0.9], yaw: [-30, 26], pitch: [28, 14],
    fov: 30, start: 0, dur: 5.4, lookOffset: [0, 0.4, 0], drift: 0.025,
  }, t);
  // anchors track the highlighted packets through the cell rotation (group offset y=-0.1, rotY=t*0.14)
  const anchor = (idx: number): V3 => {
    const pk = PACKETS[idx].pos;
    const a = t * 0.14;
    return [pk[0] * Math.cos(a) + pk[2] * Math.sin(a), pk[1] - 0.1, -pk[0] * Math.sin(a) + pk[2] * Math.cos(a)];
  };
  return (
    <AbsoluteFill style={{ background: "#01040D" }}>
      <Scene3D camera={pose} background={BG} env="lab" envIntensity={0.48} exposure={1.06} post={post(dist * 0.95, true)}>
        <Lights rig="lab" intensity={0.85} shadowRadius={7} />
        <Motes t={t} lit={0.35 + packets * 0.5} count={420} seed={43} />
        <group position={[0, -0.1, 0]}>
          <Cell t={t} packetGlow={0.25 + packets * 0.75} highlight={p("luciferase", 8) > 0.05 ? 8 : p("luciferin", 8) > 0.05 ? 9 : -1} />
        </group>
        <ContactShadows y={-1.95} size={6.5} far={3.2} opacity={0.4} blur={2.4} resolution={256} color="#000814" />
      </Scene3D>
      <BigLabel y={548} text="INSIDE EACH CELL" sub="SCINTILLON PACKETS" t={p("inside", 10)} size={66} />
      <Callouts3D pose={pose} width={1080} height={1920} layout="column" band={[1010, 1420]} fontSize={38}
        panel="rgba(3,12,28,0.88)" ink={INK} subInk={MUTED}
        items={[
          { anchor: anchor(9), label: "luciferin", sub: "THE FUEL", color: CYAN, k: p("luciferin", 10), side: "left", slot: 0 },
          { anchor: anchor(8), label: "luciferase", sub: "THE ENZYME", color: AMBER, k: p("luciferase", 10), side: "right", slot: 1 },
        ]} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 5. Shear trigger */
const ShearTrigger: SceneComponent = () => {
  const { frame, p } = useEvents();
  const t = frame / 30;
  const shear = p("shears", 12, EASE.inOut);
  const elec = p("electrical", 10);
  const acid = p("acid", 16, EASE.inOut);
  const flood = p("flood", 14, EASE.inOut);
  const dist = fitDistance(1.8, 30, ASPECT, 0.8);
  const pose: CamPose = orbitMove({
    target: [0, 0.05, 0], dist: [dist * 1.08, dist * 0.92], yaw: [-22, 18], pitch: [24, 13],
    fov: 30, start: 0, dur: 4.6, lookOffset: [0, 0.44, 0], drift: 0.025,
  }, t);
  const acidFn: ParticleFn = (i, r, o) => {
    const u = clamp01(flood * 1.35 - r[3] * 0.35);
    const ang = r[0] * 6.283, yy = (r[1] * 2 - 1) * 0.95;
    const rad = Math.sqrt(Math.max(0, 1 - yy * yy)) * (1.6 - u * 0.78);
    o.x = Math.cos(ang) * rad;
    o.y = yy * 1.05 + 0.22 + Math.sin(t * 3 + r[2] * 30) * 0.04;
    o.z = Math.sin(ang) * rad * 0.7 + 0.95;
    o.alpha = u;
    o.size = 0.55 + r[2] * 0.8;
    o.r = 1.3; o.g = 0.48; o.b = 0.2;
  };
  const ph = mix(8, 6, acid);
  const ribbonMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#CFE4FF", roughness: 0.3, clearcoat: 0.7, transparent: true, opacity: 0.55, emissive: "#3A5A80", emissiveIntensity: 0.7 }), []);
  ribbonMat.opacity = 0.26 * p("wave", 10);
  const arrowIn = p("wave", 10);
  return (
    <AbsoluteFill style={{ background: "#01040D" }}>
      <Scene3D camera={pose} background={BG} env="lab" envIntensity={0.46} exposure={1.06} post={post(dist * 0.95)}>
        <Lights rig="lab" intensity={0.85} shadowRadius={7} />
        <Motes t={t} lit={0.3 + flood * 0.5} count={380} seed={47} />
        <group position={[0, 0.22, 0]} scale={0.94}>
          <Cell t={t} packetGlow={0.45 + flood * 0.85} acid={flood} squash={shear * (0.8 + 0.2 * Math.sin(t * 5))} />
        </group>
        {/* opposing shear flow ribbons (3D tubes streaming past the cell) */}
        {[0, 1, 2].map((row) => (
          <Tube key={`top-${row}`} radius={0.012} mat={ribbonMat}
            points={Array.from({ length: 36 }, (_, i) => {
              const u = i / 35;
              return [-2.6 + u * 5.2, 1.35 - row * 0.34 + Math.sin(u * 9 - t * (3 + shear * 5) + row) * 0.06, -0.5 + row * 0.45] as V3;
            })} />
        ))}
        {[0, 1, 2].map((row) => (
          <Tube key={`bot-${row}`} radius={0.012} mat={ribbonMat}
            points={Array.from({ length: 36 }, (_, i) => {
              const u = i / 35;
              return [2.6 - u * 5.2, -1.15 + row * 0.34 + Math.sin(u * 9 - t * (3 + shear * 5) + row * 2) * 0.06, -0.5 + row * 0.45] as V3;
            })} />
        ))}
        <Particles count={560} fn={acidFn} size={0.055} intensity={2.3} core={0.7} seed={41} maxPx={13} />
        <ContactShadows y={-1.85} size={6.5} far={3.2} opacity={0.38} blur={2.4} resolution={256} color="#000814" />
      </Scene3D>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: arrowIn }}>
        <g stroke={PALE} strokeWidth={13} strokeLinecap="round" fill="none">
          <line x1={130 + shear * 60} y1={706} x2={470 + shear * 60} y2={706} />
          <polyline points={`${420 + shear * 60},664 ${486 + shear * 60},706 ${420 + shear * 60},748`} />
          <line x1={950 - shear * 60} y1={1218} x2={610 - shear * 60} y2={1218} />
          <polyline points={`${660 - shear * 60},1176 ${594 - shear * 60},1218 ${660 - shear * 60},1260`} />
        </g>
        {elec > 0 ? (
          <polyline
            points={`150,952 ${150 + 190 * elec},952 ${150 + 250 * elec},${952 - 118 * elec} ${150 + 310 * elec},${952 + 74 * elec} ${150 + 360 * elec},952 ${150 + 560 * elec},952`}
            fill="none" stroke={AMBER} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 14px ${AMBER})` }}
          />
        ) : null}
      </svg>
      <Chip x={96} y={612} text="WAVE SHEAR" t={arrowIn} size={25} />
      <Chip x={96} y={1052} text="ELECTRICAL SIGNAL" color={AMBER} t={elec} size={25} />
      <div style={{ position: "absolute", left: 110, right: 110, top: 1452, opacity: p("acid", 8) }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: `"${FONT_MONO}"`, fontSize: 26, fontWeight: 700, color: MUTED, letterSpacing: "0.08em" }}>
          <span>ACID FLOODS THE PACKETS</span>
          <span style={{ color: ACID }}>pH {ph.toFixed(1)}</span>
        </div>
        <div style={{ position: "relative", height: 30, borderRadius: 15, marginTop: 14, background: "linear-gradient(90deg,#FF5A5A,#FFB547 45%,#3FD2FF)", opacity: 0.92, boxShadow: "0 10px 30px rgba(0,0,0,0.45)" }}>
          <div style={{ position: "absolute", left: `${mix(88, 34, acid)}%`, top: -11, width: 10, height: 52, borderRadius: 5, background: "#FFFFFF", boxShadow: "0 0 18px rgba(255,255,255,0.8)", transform: "translateX(-50%)" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: `"${FONT_MONO}"`, fontSize: 23, color: MUTED, marginTop: 10 }}>
          <span>pH 5</span><span>pH 6</span><span>pH 7</span><span>pH 8</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 6. Flash + spectrum */
const FlashSpectrum: SceneComponent = () => {
  const { frame, p, at } = useEvents();
  const t = frame / 30;
  const fire = p("fires", 7, EASE.out);
  const flashDecay = frame >= at("fires") ? Math.max(0, 1 - (frame - at("fires")) / 34) : 0;
  const counter = Math.round(mix(0, 20, p("twenty", 16, EASE.out)));
  const spec = p("blue", 14, EASE.inOut);
  const marker = p("nm", 10, EASE.backOut);
  const travel = p("travels", 20, EASE.inOut);
  const dist = fitDistance(1.7, 30, ASPECT, 0.78);
  const pose: CamPose = orbitMove({
    target: [-0.35, 0.45, 0], dist: [dist * 1.1, dist * 0.9], yaw: [-26, 20], pitch: [26, 14],
    fov: 30, start: 0, dur: 8.6, lookOffset: [0.25, 0.36, 0], drift: 0.025,
  }, t);
  const beams = [
    { label: "RED", color: "#FF5A5A", len: 0.3 },
    { label: "GREEN", color: "#4ADE80", len: 0.58 },
    { label: "BLUE 475 nm", color: CYAN, len: 1.0 },
  ];
  return (
    <AbsoluteFill style={{ background: "#01040D" }}>
      <Scene3D camera={pose} background={BG} env="hero" envIntensity={0.5} exposure={1.07} post={post(dist * 0.95)}>
        <Lights rig="neon" intensity={0.8} sweep={clamp01(t / 6)} shadowRadius={7} />
        <Motes t={t} lit={0.4 + flashDecay} count={460} seed={53} />
        <group position={[-0.78, 0.72, 0]}>
          <Cell t={t} packetGlow={0.7 + fire * 0.8} flash={flashDecay} radius={0.98} />
        </group>
        <ContactShadows y={-1.15} size={6} far={3} opacity={0.36} blur={2.4} resolution={256} color="#000814" />
      </Scene3D>
      <div style={{ position: "absolute", right: 84, top: 668, textAlign: "right", opacity: p("reaction", 8) }}>
        <div style={{ fontFamily: `"${FONT_SANS}"`, fontSize: 132, fontWeight: 800, color: INK, lineHeight: 1, textShadow: `0 0 46px ${CYAN}66` }}>
          {counter}<span style={{ fontSize: 62, color: CYAN }}> ms</span>
        </div>
        <div style={{ fontFamily: `"${FONT_MONO}"`, fontSize: 26, fontWeight: 700, letterSpacing: "0.12em", color: MUTED, marginTop: 8 }}>REACTION TIME</div>
      </div>
      <div style={{ position: "absolute", left: 100, right: 100, top: 1272, opacity: spec }}>
        <div style={{ position: "relative", height: 54, borderRadius: 14, overflow: "hidden", boxShadow: "0 16px 40px rgba(0,0,0,0.5)" }}>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg,#7B2FF7 0%,#2E5CFF 18%,#00B7FF 30%,#00E0A4 45%,#7DE000 58%,#FFD400 72%,#FF7A00 86%,#FF2E2E 100%)", transform: `scaleX(${spec})`, transformOrigin: "left center" }} />
        </div>
        <div style={{ position: "absolute", left: "29.7%", top: -64, transform: `translateX(-50%) translateY(${(1 - marker) * -26}px)`, opacity: marker, textAlign: "center" }}>
          <div style={{ fontFamily: `"${FONT_SANS}"`, fontSize: 52, fontWeight: 800, color: CYAN, textShadow: `0 0 30px ${CYAN}88`, whiteSpace: "nowrap" }}>475 nm</div>
        </div>
        <div style={{ position: "absolute", left: "29.7%", top: -8, width: 7, height: 70, background: "#FFFFFF", borderRadius: 4, transform: "translateX(-50%)", opacity: marker, boxShadow: "0 0 20px rgba(255,255,255,0.9)" }} />
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: `"${FONT_MONO}"`, fontSize: 23, color: MUTED, marginTop: 14 }}>
          <span>380</span><span>475</span><span>550</span><span>650 nm</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 100, right: 100, top: 1452, opacity: p("travels", 8) }}>
        {beams.map((b, i) => (
          <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 18, marginTop: i === 0 ? 0 : 22 }}>
            <div style={{ width: 168, fontFamily: `"${FONT_MONO}"`, fontSize: 24, fontWeight: 700, color: b.color, letterSpacing: "0.04em" }}>{b.label}</div>
            <div style={{ flex: 1, height: 22, borderRadius: 11, background: "rgba(120,160,220,0.14)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${b.len * travel * 100}%`, borderRadius: 11, background: `linear-gradient(90deg, ${b.color}, ${b.color}22)`, boxShadow: `0 0 22px ${b.color}88` }} />
            </div>
          </div>
        ))}
        <div style={{ fontFamily: `"${FONT_MONO}"`, fontSize: 25, fontWeight: 700, letterSpacing: "0.1em", color: MUTED, marginTop: 26 }}>
          THROUGH CLEAR SEAWATER, <span style={{ color: CYAN }}>BLUE TRAVELS FARTHEST</span>
        </div>
      </div>
      <FlashOverlay frame={frame} atFrame={at("fires")} strength={0.16} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 7. Burglar alarm */
const BurglarAlarm: SceneComponent = () => {
  const { frame, p, at } = useEvents();
  const t = frame / 30;
  const lit = p("lit", 10);
  const jumpT = frame >= at("startled") ? Math.min(1, (frame - at("startled")) / 16) : 0;
  const jump = Math.sin(jumpT * Math.PI) * 0.55;
  const pred = p("bigger", 26, EASE.inOut);
  const stamp = p("alarm", 9, EASE.backOut);
  const dist = fitDistance(2.45, 30, ASPECT, 0.82);
  const pose: CamPose = orbitMove({
    target: [0, 0.05, 0], dist: [dist * 1.1, dist * 0.9], yaw: [-24, 18], pitch: [24, 13],
    fov: 30, start: 0, dur: 8.8, lookOffset: [0, 0.44, 0], drift: 0.03,
  }, t);
  const ringP = frame >= at("alarm") ? ((frame - at("alarm")) % 26) / 26 : 0;
  const miniGeo = useMemo(() => thecaGeometry(1, 32), []);
  const miniMat = useMemo(() => new THREE.MeshPhysicalMaterial({
    map: plateTexture(), vertexColors: true, roughness: 0.38, clearcoat: 0.85,
    emissive: "#0B3D66", emissiveIntensity: 0.3, envMapIntensity: 1.25,
  }), []);
  miniMat.emissiveIntensity = 0.25 + lit * 0.8;
  const grazed = useMemo(() => Array.from({ length: 16 }, (_, i) => ({
    pos: [(rand(i * 13 + 3) * 2 - 1) * 3.4, (rand(i * 17 + 4) * 2 - 1) * 1.9 - 0.3, -2.4 + rand(i * 19 + 5) * 2.2] as V3,
    r: 0.12 + rand(i * 23 + 6) * 0.18, ph: rand(i * 29 + 7) * 6.28,
  })), []);
  return (
    <AbsoluteFill style={{ background: "#01040D" }}>
      <Scene3D camera={pose} background={BG} env="studio" envIntensity={0.44} exposure={1.06} post={post(dist * 0.95, true)}>
        <Lights rig="dark" intensity={0.95} shadowRadius={7} />
        <Motes t={t} lit={0.25 + lit * 0.75} count={620} seed={59} />
        {grazed.map((c, i) => (
          <group key={i} position={[c.pos[0] + Math.sin(t * 0.45 + c.ph) * 0.1, c.pos[1] + Math.cos(t * 0.4 + c.ph) * 0.09, c.pos[2]]} rotation={[c.ph, t * 0.3 + c.ph, 0]}>
            <mesh geometry={miniGeo} material={miniMat} scale={c.r} castShadow />
            <mesh>
              <sphereGeometry args={[c.r * 0.38, 16, 12]} />
              <meshBasicMaterial color={hdr(CYAN, 0.5 + lit * 3.4)} toneMapped />
            </mesh>
          </group>
        ))}
        <group position={[mix(7.4, 2.85, pred), mix(1.7, 1.35, pred), -2.9]} scale={mix(0.68, 1.02, pred)}>
          <Predator t={t} k={pred} />
        </group>
        <group position={[-0.28 + jumpT * 0.45, -0.42 + jump + drift(frame, 9, 0.05, 0.9), 0.45]} scale={0.84} rotation={[0, -0.2, -0.1 - jump * 0.35]}>
          <Copepod t={t} lit={lit} />
        </group>
        {lit > 0.02 ? (
          <mesh position={[-0.55, -0.3, 0.3]} scale={1 + ringP * 0.95}>
            <torusGeometry args={[1.65, 0.016, 8, 80]} />
            <meshBasicMaterial color={hdr(CYAN, 3.4)} transparent opacity={lit * (1 - ringP) * 0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ) : null}
        <ContactShadows y={-1.95} size={8} far={3.6} opacity={0.4} blur={2.4} resolution={256} color="#000814" />
      </Scene3D>
      <Chip x={96} y={600} text="GRAZING COPEPOD" color={AMBER} t={p("copepod", 10)} />
      <Chip x={96} y={688} text="LIT UP · EXPOSED" t={p("exposed", 10)} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1330, textAlign: "center", opacity: stamp, transform: `scale(${mix(1.7, 1, stamp)}) rotate(-3deg)` }}>
        <span style={{ display: "inline-block", fontFamily: `"${FONT_SANS}"`, fontSize: 88, fontWeight: 800, letterSpacing: "0.02em", color: "#FFFFFF", background: "rgba(190,30,45,0.92)", border: "5px solid #FFFFFF", borderRadius: 20, padding: "16px 38px", boxShadow: "0 24px 60px rgba(0,0,0,0.55), 0 0 54px rgba(255,60,80,0.45)" }}>
          BURGLAR ALARM
        </span>
      </div>
      <FlashOverlay frame={frame} atFrame={at("lit")} strength={0.1} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 8. Loop */
const LoopWave: SceneComponent = () => {
  const { frame, p, at } = useEvents();
  const t = frame / 30;
  const millions = p("millions", 22, EASE.inOut);
  const touch = p("touch", 20, EASE.out);
  const glow = 0.42 + p("glowing", 14) * 0.3 + millions * 0.26;
  const dist = 8.8;
  const pose: CamPose = orbitMove({
    target: [0, -0.15, -0.3], dist: [dist * 0.88, dist * 1.14], yaw: [20, -18], pitch: [15, 25],
    fov: 30, start: 0, dur: 5.8, lookOffset: [0, 0.32, 0], drift: 0.03,
  }, t);
  const rippleR = 0.22 + touch * 2.0;
  return (
    <AbsoluteFill style={{ background: "#01040D" }}>
      <Scene3D camera={pose} background={BG} env="studio" envIntensity={0.42} exposure={1.06} post={post(dist)}>
        <Lights rig="dark" intensity={0.95} shadowRadius={7} />
        <Stars t={t} />
        <Moon pos={[-1.45, 2.1, -4.4]} r={0.39} />
        <WaterMesh t={t} glow={glow} touch={{ x: 0.55, z: 0.9, r: rippleR, k: touch > 0 ? (1 - touch) * 0.55 + 0.1 : 0 }} />
        <CrestFoam t={t} p={0.4 + millions * 0.6} count={1900} seed={61} />
        {touch > 0 ? (
          <>
            <mesh position={[0.55, -0.02, 0.9]} rotation={[Math.PI / 2.25, 0, 0]} scale={rippleR}>
              <torusGeometry args={[1, 0.022, 8, 88]} />
              <meshBasicMaterial color={hdr(CYAN, 3.8)} transparent opacity={(1 - touch) * 0.85 + 0.14} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
            <mesh position={[0.55, -0.02, 0.9]} rotation={[Math.PI / 2.25, 0, 0]} scale={rippleR * 0.62}>
              <torusGeometry args={[1, 0.028, 8, 88]} />
              <meshBasicMaterial color={hdr(PALE, 3.2)} transparent opacity={(1 - touch) * 0.75} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
            <mesh position={[0.55, 0.02, 0.95]}>
              <sphereGeometry args={[0.09, 20, 16]} />
              <meshBasicMaterial color={hdr(PALE, 3.0)} toneMapped />
            </mesh>
          </>
        ) : null}
        <pointLight position={[0, 0.7, 2.6]} intensity={1.2 + glow * 5.5} color={CYAN} distance={13} />
      </Scene3D>
      <Chip y={1368} center text="MILLIONS OF TINY ALARMS" t={p("alarms", 10)} />
      <Chip y={1456} center text="SWITCHED ON BY TOUCH" color={PALE} t={p("switched", 10)} />
      <FlashOverlay frame={frame} atFrame={at("touch")} strength={0.09} />
    </AbsoluteFill>
  );
};

export const scenes: Record<string, SceneComponent> = {
  HookWave, NotMoonlight, DinoField, InsideCell, ShearTrigger, FlashSpectrum, BurglarAlarm, LoopWave,
};
