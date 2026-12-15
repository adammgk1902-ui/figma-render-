import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {spring} from 'remotion';
import {Env, Setup, CamRig, roundedRect, normalizeUV} from './three';
import {ramp, clamp, lerp} from '../util';
import {S} from '../timeline';
import {INTER} from '../fonts';

const W = 0.74, H = 1.56, D = 0.085;
const SW = 600, SH = Math.round(600 * (H - 0.05) / (W - 0.045));
const sp = (t: number, d = 12, s = 140) => (t <= 0 ? 0 : spring({frame: t * 60, fps: 60, config: {damping: d, stiffness: s, mass: 0.8}}));

const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) => { ctx.fillStyle = fill; ctx.beginPath(); (ctx as any).roundRect(x, y, w, h, r); ctx.fill(); };
const star8 = (ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, col: string) => {
  ctx.strokeStyle = col; ctx.lineWidth = 3; for (let q = 0; q < 2; q++) { ctx.save(); ctx.translate(cx, cy); ctx.rotate((q * Math.PI) / 4); ctx.strokeRect(-s, -s, 2 * s, 2 * s); ctx.restore(); }
};
const HABITS = ['Bismillah · right hand', 'Smile at others', 'Clear the path', 'Help at home'];
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const drawScreen = (ctx: CanvasRenderingContext2D, t: number) => {
  const u = t - S.phone[0]; const F = INTER;
  const g = ctx.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#0F1626'); g.addColorStop(1, '#090C14'); ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
  ctx.fillStyle = '#E8ECF2'; ctx.font = `600 26px ${F}`; ctx.fillText('9:41', 46, 52); rr(ctx, SW / 2 - 70, 22, 140, 40, 20, '#000');
  ctx.fillStyle = '#fff'; ctx.font = `800 46px ${F}`; ctx.fillText('Sunnah Habits', 40, 150);
  ctx.fillStyle = '#8B93A7'; ctx.font = `500 24px ${F}`; ctx.fillText('Small · daily · consistent', 40, 190);
  // streak card
  const days = Math.min(14, Math.floor(1 + Math.max(0, u - 0.3) * 4.6));
  rr(ctx, 30, 225, SW - 60, 190, 28, '#16203A'); ctx.strokeStyle = 'rgba(120,160,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); (ctx as any).roundRect(30, 225, SW - 60, 190, 28); ctx.stroke();
  star8(ctx, 105, 320, 30, '#F5C76B');
  ctx.fillStyle = '#F5C76B'; ctx.font = `800 84px ${F}`; ctx.fillText(String(days), 170, 350);
  ctx.fillStyle = '#C9D3E8'; ctx.font = `600 26px ${F}`; ctx.fillText(days === 1 ? 'day streak' : 'day streak', 170 + (days > 9 ? 105 : 58), 345);
  ctx.fillStyle = '#7C849A'; ctx.font = `500 20px ${F}`; ctx.fillText('KEEP IT GOING', 170, 385);
  // week grid
  const gx = 40, gy = 470, cw = 62, colX = (d: number) => gx + 250 + d * 40;
  ctx.font = `600 20px ${F}`; ctx.fillStyle = '#7C849A'; DAYS.forEach((d, i) => { ctx.textAlign = 'center'; ctx.fillText(d, colX(i) + 14, gy); }); ctx.textAlign = 'left';
  HABITS.forEach((h, r) => {
    const y = gy + 40 + r * 120; rr(ctx, 30, y, SW - 60, 100, 22, '#121A2E');
    ctx.fillStyle = '#E8ECF2'; ctx.font = `600 22px ${F}`;
    const words = h.split(' · '); ctx.fillText(words[0], 50, y + (words[1] ? 44 : 58)); if (words[1]) { ctx.fillStyle = '#8B93A7'; ctx.font = `500 20px ${F}`; ctx.fillText('· ' + words[1], 50, y + 72); }
    for (let d = 0; d < 7; d++) {
      const idx = d * 4 + r; const on = clamp((u - 0.35 - idx * 0.085) / 0.12);
      const x = colX(d), yy = y + 36;
      ctx.strokeStyle = '#2E3A58'; ctx.lineWidth = 2; ctx.beginPath(); (ctx as any).roundRect(x, yy, 28, 28, 8); ctx.stroke();
      if (on > 0) { rr(ctx, x + 14 - 14 * on, yy + 14 - 14 * on, 28 * on, 28 * on, 8, '#3B82F6');
        if (on > 0.7) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x + 7, yy + 15); ctx.lineTo(x + 12, yy + 21); ctx.lineTo(x + 22, yy + 8); ctx.stroke(); } }
    }
  });
  // consistency bar
  const k = clamp((u - 0.35) / (28 * 0.085 + 0.1));
  const by = gy + 40 + 4 * 120 + 30; ctx.fillStyle = '#C9D3E8'; ctx.font = `600 22px ${F}`; ctx.fillText('This week', 40, by); ctx.textAlign = 'right'; ctx.fillText(`${Math.round(k * 28)}/28`, SW - 40, by); ctx.textAlign = 'left';
  rr(ctx, 40, by + 18, SW - 80, 16, 8, '#1E2740'); rr(ctx, 40, by + 18, (SW - 80) * k, 16, 8, '#3B82F6');
  ctx.fillStyle = '#5B6782'; ctx.font = `500 18px ${F}`; ctx.fillText('APP UI · ILLUSTRATIVE', 40, SH - 50);
};

const PhoneModel: React.FC<{t: number}> = ({t}) => {
  const body = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(roundedRect(W - 0.03, H - 0.03, 0.11), {depth: D, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 6, curveSegments: 24});
    g.translate(0, 0, -D / 2); return g;
  }, []);
  const screenGeo = useMemo(() => normalizeUV(new THREE.ShapeGeometry(roundedRect(W - 0.045, H - 0.05, 0.095), 24), W - 0.045, H - 0.05), []);
  const {canvas, tex} = useMemo(() => {
    const c = document.createElement('canvas'); c.width = SW; c.height = SH;
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return {canvas: c, tex: tx};
  }, []);
  drawScreen(canvas.getContext('2d')!, t); tex.needsUpdate = true;
  const frameMat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#3B3F4A', metalness: 1, roughness: 0.22, clearcoat: 0.6}), []);
  const backMat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#1C2030', metalness: 0.2, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08}), []);
  const lensMat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#05070C', metalness: 0.1, roughness: 0.02, clearcoat: 1, transmission: 0.2, ior: 1.6}), []);
  const ringMat = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#9AA3B8', metalness: 1, roughness: 0.18}), []);
  const streak = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d')!;
    const g = x.createLinearGradient(0, 0, 256, 512); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.38, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.52, 'rgba(255,255,255,0.15)'); g.addColorStop(0.6, 'rgba(255,255,255,0.5)'); g.addColorStop(0.66, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 512); const tx = new THREE.CanvasTexture(c); tx.offset.set(0, 0); return tx;
  }, []);
  streak.offset.set(Math.sin(t * 0.4) * 0.15 - 0.05, 0);
  return (
    <group>
      <mesh geometry={body} material={frameMat} castShadow receiveShadow />
      {/* back glass */}
      <mesh position={[0, 0, -D / 2 - 0.016]} rotation={[0, Math.PI, 0]} geometry={screenGeo} material={backMat} />
      {/* camera bump */}
      <group position={[-0.17, 0.52, -D / 2 - 0.03]}>
        <mesh rotation={[0, 0, 0]}><boxGeometry args={[0.3, 0.3, 0.03]} /><meshPhysicalMaterial color="#232838" roughness={0.15} clearcoat={1} metalness={0.3} /></mesh>
        {[[-0.065, 0.065], [0.065, 0.065], [-0.065, -0.065]].map(([x, y], i) => (
          <group key={i} position={[x, y, -0.025]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh material={ringMat}><cylinderGeometry args={[0.055, 0.058, 0.03, 32]} /></mesh>
            <mesh position={[0, -0.017, 0]} material={lensMat}><cylinderGeometry args={[0.04, 0.04, 0.005, 32]} /></mesh>
          </group>
        ))}
      </group>
      {/* glass reflection streak (procedural gradient), additive */}
      <mesh position={[0, 0, D / 2 + 0.02]} geometry={screenGeo}>
        <meshBasicMaterial map={streak} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* screen: emissive canvas texture under a clearcoat glass layer */}
      <mesh position={[0, 0, D / 2 + 0.016]} geometry={screenGeo}>
        <meshPhysicalMaterial map={tex} emissiveMap={tex} emissive={'#ffffff'} emissiveIntensity={0.95} roughness={0.08} metalness={0} clearcoat={1} clearcoatRoughness={0.02} color="#000000" />
      </mesh>
    </group>
  );
};

export const Phone3D: React.FC<{t: number}> = ({t}) => {
  if (t < S.phone[0] || t >= S.phone[1]) return null;
  const u = t - S.phone[0];
  const intro = sp(u, 15, 90);
  const ry = lerp(-0.7, -0.14, intro) + Math.sin(u * 0.8) * 0.04;
  const rx = lerp(-0.25, -0.1, intro);
  const camZ = lerp(6.2, 5.6, ramp(u, 0, 2.6));
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 30, position: [0, 0, 3]}}>
        <Setup bg="#0B0E14" fog={[4, 9]} exposure={1.05} />
        <Env intensity={0.55} />
        <CamRig pos={[0.15, 0.2, camZ]} look={[0, 0.02, 0]} />
        <spotLight position={[-2.2, 3.2, 3.2]} angle={0.55} penumbra={0.9} intensity={36} distance={14} decay={1.6} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0004} color="#FFF1E2" />
        <pointLight position={[2.4, 1.2, -1.6]} intensity={9} color="#3B82F6" distance={10} decay={1.6} />
        <pointLight position={[-2, -1, 2]} intensity={2} color="#F59E0B" distance={8} />
        <ambientLight intensity={0.08} />
        <group position={[0, 0.0, 0]} rotation={[rx, ry, 0.03]}>
          <PhoneModel t={t} />
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.0, 0]} receiveShadow>
          <planeGeometry args={[14, 14]} />
          <meshPhysicalMaterial color="#141823" roughness={0.42} metalness={0.1} clearcoat={0.4} />
        </mesh>
      </ThreeCanvas>
    </div>
  );
};
