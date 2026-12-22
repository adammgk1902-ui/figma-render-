// PBR material presets + procedural textures drawn on <canvas> (no downloaded textures, deterministic).
// Every hero surface in a Figma Style 2.0 film uses one of these (or a tuned copy): never MeshBasicMaterial for
// lit objects, never a flat untextured MeshStandardMaterial on a hero. Surfaces read as real because of:
//   roughness variation (roughnessMap) + micro-normal detail (bumpMap) + clearcoat/sheen where the real material has it
//   + an environment map (Stage <Env/>) so metals have something to reflect.
import * as THREE from 'three';

// ---- seeded canvas textures (cached) ------------------------------------------------------------------------------
const TEX = new Map<string, THREE.Texture>();
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const canvasTex = (key: string, w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, repeat: [number, number] = [1, 1], color = false) => {
  const k = key + w + h + repeat.join(); let t = TEX.get(k); if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; draw(x, w, h);
  t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace; TEX.set(k, t); return t;
};
// fine value noise (grey), base for roughness variation
export const noiseTex = (seed = 1, scale = 1) => canvasTex('noise' + seed, 256, 256, (x, w, h) => {
  const r = rng(seed); const img = x.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = 128 + (r() - 0.5) * 90; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0); x.globalAlpha = 0.5; x.filter = 'blur(1.5px)'; x.drawImage(x.canvas, 0, 0);
}, [scale, scale]);
// brushed metal: long horizontal streaks (use as roughnessMap + bumpMap)
export const brushedTex = (seed = 2, rep: [number, number] = [1, 1]) => canvasTex('brushed' + seed, 512, 512, (x, w, h) => {
  const r = rng(seed); x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const y = r() * h, len = 40 + r() * 300, xx = r() * w, g = 100 + r() * 70; x.strokeStyle = `rgba(${g},${g},${g},${0.25 + r() * 0.4})`; x.lineWidth = 0.6 + r() * 1.2; x.beginPath(); x.moveTo(xx, y); x.lineTo(xx + len, y + (r() - 0.5) * 0.8); x.stroke(); }
}, rep);
// knurling: diamond cross-hatch (barbell grips, tool handles, knobs)
export const knurlTex = (rep: [number, number] = [1, 1]) => canvasTex('knurl', 256, 256, (x, w, h) => {
  x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#303030'; x.lineWidth = 3.2;
  for (let i = -h; i < w + h; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); }
}, rep);
// carbon fibre twill (color)
export const carbonTex = (rep: [number, number] = [4, 4]) => canvasTex('carbon', 128, 128, (x, w, h) => {
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const on = (i + j) % 4 < 2; const g = x.createLinearGradient(i * 16, j * 16, i * 16 + (on ? 16 : 0), j * 16 + (on ? 0 : 16)); g.addColorStop(0, on ? '#1d1f24' : '#121317'); g.addColorStop(1, on ? '#30333a' : '#1a1c21'); x.fillStyle = g; x.fillRect(i * 16, j * 16, 16, 16); }
}, rep, true);
// muscle fibre striations along U (use as bumpMap + subtle color map on anatomy)
export const fibreTex = (seed = 5, rep: [number, number] = [1, 1]) => canvasTex('fibre' + seed, 256, 512, (x, w, h) => {
  const r = rng(seed); x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const xx = r() * w, g = 60 + r() * 120; x.strokeStyle = `rgba(${g},${g},${g},0.55)`; x.lineWidth = 0.8 + r() * 2.2; x.beginPath(); x.moveTo(xx, 0); x.bezierCurveTo(xx + (r() - 0.5) * 12, h * 0.33, xx + (r() - 0.5) * 12, h * 0.66, xx + (r() - 0.5) * 6, h); x.stroke(); }
}, rep);
// porous bone / cast metal pitting
export const poreTex = (seed = 9, rep: [number, number] = [1, 1]) => canvasTex('pore' + seed, 256, 256, (x, w, h) => {
  const r = rng(seed); x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { const g = 40 + r() * 60; x.fillStyle = `rgba(${g},${g},${g},${0.25 + r() * 0.5})`; x.beginPath(); x.arc(r() * w, r() * h, 0.5 + r() * 2.2, 0, Math.PI * 2); x.fill(); }
}, rep);
// rubber gym floor tiles with seams + fleck (color)
export const rubberFloorTex = (rep: [number, number] = [6, 6]) => canvasTex('rfloor', 512, 512, (x, w, h) => {
  const r = rng(4); x.fillStyle = '#17191d'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 6000; i++) { const g = r() < 0.08 ? 90 : 30 + r() * 20; x.fillStyle = `rgb(${g},${g},${g + 4})`; x.fillRect(r() * w, r() * h, 1.5, 1.5); }
  x.strokeStyle = '#0a0b0d'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4);
}, rep, true);
// wood planks (color), for platforms, tables, floors
export const woodTex = (rep: [number, number] = [1, 1]) => canvasTex('wood', 512, 512, (x, w, h) => {
  const r = rng(11); const planks = 4;
  for (let p = 0; p < planks; p++) { const y0 = (p * h) / planks; const base = [150 + r() * 25, 108 + r() * 18, 70 + r() * 12];
    x.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; x.fillRect(0, y0, w, h / planks);
    for (let i = 0; i < 70; i++) { const yy = y0 + r() * (h / planks); x.strokeStyle = `rgba(70,45,25,${0.08 + r() * 0.18})`; x.lineWidth = 0.6 + r() * 1.6; x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(w * 0.3, yy + (r() - 0.5) * 8, w * 0.7, yy + (r() - 0.5) * 8, w, yy + (r() - 0.5) * 4); x.stroke(); }
    x.fillStyle = 'rgba(30,20,10,0.6)'; x.fillRect(0, y0, w, 2); }
}, rep, true);
// printed ring label for plates / dials (color, planar UV as RingGeometry/CircleGeometry produce)
export const ringLabelTex = (text: string, band: string, ink = '#F4F6FA') => canvasTex('ring' + text + band, 1024, 1024, (x, w) => {
  const c = w / 2; x.clearRect(0, 0, w, w);
  x.fillStyle = '#121316'; x.beginPath(); x.arc(c, c, c, 0, Math.PI * 2); x.fill();
  x.strokeStyle = band; x.lineWidth = 34; x.beginPath(); x.arc(c, c, c * 0.86, 0, Math.PI * 2); x.stroke();
  x.fillStyle = ink; x.font = 'bold 86px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [ang, s] of [[-Math.PI / 2, text], [Math.PI / 2, text]] as [number, string][]) { x.save(); x.translate(c + Math.cos(ang) * c * 0.66, c + Math.sin(ang) * c * 0.66); x.rotate(ang + Math.PI / 2 + (ang > 0 ? Math.PI : 0)); x.fillText(s, 0, 0); x.restore(); }
  x.strokeStyle = 'rgba(255,255,255,0.1)'; x.lineWidth = 3; for (let rr = 0.42; rr < 0.58; rr += 0.03) { x.beginPath(); x.arc(c, c, c * rr, 0, Math.PI * 2); x.stroke(); }
}, [1, 1], true);

// ---- material presets (cached by args) ------------------------------------------------------------------------
const M = new Map<string, THREE.Material>();
const memo = <T extends THREE.Material>(k: string, f: () => T): T => { let m = M.get(k) as T | undefined; if (!m) { m = f(); M.set(k, m); } return m; };
type P = THREE.MeshPhysicalMaterialParameters;
const phys = (k: string, p: P) => memo(k, () => new THREE.MeshPhysicalMaterial(p));

export const MAT = {
  chrome: (tint = '#E8ECF2') => phys('chrome' + tint, {color: tint, metalness: 1, roughness: 0.08, roughnessMap: noiseTex(3, 2), envMapIntensity: 1.2}),
  brushedSteel: (tint = '#C9CED6', rep: [number, number] = [1, 1]) => phys('bsteel' + tint + rep, {color: tint, metalness: 1, roughness: 0.32, roughnessMap: brushedTex(2, rep), bumpMap: brushedTex(2, rep), bumpScale: 0.6}),
  knurledSteel: (rep: [number, number] = [1, 1]) => phys('knurl' + rep, {color: '#B7BCC4', metalness: 1, roughness: 0.42, bumpMap: knurlTex(rep), bumpScale: 2.2, roughnessMap: knurlTex(rep)}),
  blackSteel: () => phys('blksteel', {color: '#25272C', metalness: 0.85, roughness: 0.38, roughnessMap: noiseTex(7, 3), clearcoat: 0.4, clearcoatRoughness: 0.3}),
  powderCoat: (color = '#1E2229') => phys('powder' + color, {color, metalness: 0.2, roughness: 0.55, bumpMap: noiseTex(8, 6), bumpScale: 0.25, clearcoat: 0.25, clearcoatRoughness: 0.5}),
  anodized: (color = '#2D5BD7') => phys('anod' + color, {color, metalness: 0.9, roughness: 0.3, roughnessMap: brushedTex(5), clearcoat: 0.3}),
  brass: () => phys('brass', {color: '#D9A94E', metalness: 1, roughness: 0.22, roughnessMap: noiseTex(12, 2)}),
  copper: () => phys('copper', {color: '#D98652', metalness: 1, roughness: 0.25, roughnessMap: noiseTex(13, 2), clearcoat: 0.5}),
  castAluminum: (color = '#7F858F') => phys('castal' + color, {color, metalness: 0.9, roughness: 0.5, bumpMap: poreTex(9, [3, 3]), bumpScale: 0.6}),
  rubber: (color = '#141518') => phys('rubber' + color, {color, metalness: 0, roughness: 0.82, bumpMap: noiseTex(14, 4), bumpScale: 0.3, sheen: 0.2, sheenColor: new THREE.Color('#ffffff')}),
  plasticGloss: (color = '#E9EDF3') => phys('plg' + color, {color, metalness: 0, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08}),
  ceramic: (color = '#F2F0EA') => phys('cer' + color, {color, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05}),
  glass: (tint = '#DDEBFF') => phys('glass' + tint, {color: tint, metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.4, ior: 1.5, transparent: true, opacity: 1}),
  // cheap glass that renders reliably under swangle (no transmission pass): use for many/large panes
  glassCheap: (tint = '#9CC4FF', opacity = 0.22) => phys('glc' + tint + opacity, {color: tint, roughness: 0.05, metalness: 0.1, transparent: true, opacity, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide}),
  carbon: () => phys('carbon', {map: carbonTex(), roughness: 0.3, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06}),
  wood: (rep: [number, number] = [1, 1]) => phys('wood' + rep, {map: woodTex(rep), roughness: 0.55, roughnessMap: noiseTex(15, 2), clearcoat: 0.35, clearcoatRoughness: 0.35}),
  gymFloor: (rep: [number, number] = [6, 6]) => phys('gfloor' + rep, {map: rubberFloorTex(rep), roughness: 0.9, metalness: 0}),
  // anatomy (use on real anatomy meshes or detailed procedural ones; never on glowing tubes)
  muscle: (color = '#A63A34') => phys('muscle' + color, {color, roughness: 0.42, bumpMap: fibreTex(), bumpScale: 1.2, sheen: 0.6, sheenColor: new THREE.Color('#ffb0a0'), sheenRoughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.35}),
  tendon: () => phys('tendon', {color: '#E8DCCB', roughness: 0.35, sheen: 0.8, sheenColor: new THREE.Color('#ffffff'), bumpMap: fibreTex(6), bumpScale: 0.6, clearcoat: 0.5}),
  bone: () => phys('bone', {color: '#E6DCC6', roughness: 0.55, bumpMap: poreTex(), bumpScale: 0.5, clearcoat: 0.15}),
  cartilage: () => phys('cart', {color: '#CFE0E6', roughness: 0.2, clearcoat: 0.8, transmission: 0.15, thickness: 0.2}),
  // humans
  skin: (color = '#B9836A') => phys('skin' + color, {color, roughness: 0.7, roughnessMap: noiseTex(21, 8), bumpMap: noiseTex(22, 10), bumpScale: 0.08, sheen: 0.25, sheenColor: new THREE.Color('#ffcfb8'), sheenRoughness: 0.7, specularIntensity: 0.35}),
  fabric: (color = '#2B2F38') => phys('fab' + color, {color, roughness: 0.88, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.45), bumpMap: noiseTex(23, 14), bumpScale: 0.25, side: THREE.DoubleSide}),
  shoe: (color = '#E9ECF2') => phys('shoe' + color, {color, roughness: 0.55, clearcoat: 0.3, bumpMap: noiseTex(24, 10), bumpScale: 0.2}),
  hair: (color = '#1E1612') => phys('hair' + color, {color, roughness: 0.75, bumpMap: brushedTex(25), bumpScale: 0.8, sheen: 0.6, sheenColor: new THREE.Color('#6b5a4a')}),
  eye: () => phys('eye', {color: '#24180f', roughness: 0.08, clearcoat: 1}),
  // light-emitting accents (energy lines, LEDs, readouts) - the ONLY place glow belongs
  emissive: (color = '#3B82F6', intensity = 2.5) => memo('em' + color + intensity, () => new THREE.MeshStandardMaterial({color: '#000000', emissive: color, emissiveIntensity: intensity, toneMapped: false})),
  // flat section colour for clipping-plane caps (BackSide trick, see scenes/S_Cutaway)
  cap: (color = '#F5C76B') => memo('cap' + color, () => new THREE.MeshBasicMaterial({color, side: THREE.BackSide})),
};
// clone a preset to animate it (opacity, emissive) without touching the shared cached copy
export const own = <T extends THREE.Material>(m: T, patch: Partial<T> = {}) => Object.assign(m.clone(), patch) as T;
