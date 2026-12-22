import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

const ss = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rng = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

function canvasTex(draw: (g: CanvasRenderingContext2D, s: number) => void, s = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  draw(g, s);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const Scene: React.FC<{p: number; t: number}> = ({p, t}) => {
  const {camera, gl, scene} = useThree();
  const peel = ss(0.18, 0.45, p);
  const under = ss(0.38, 0.62, p);
  const liftK = ss(0.62, 0.85, p);

  const tex = useMemo(() => {
    const water = canvasTex((g, s) => {
      const grad = g.createLinearGradient(0, 0, s, s);
      grad.addColorStop(0, '#155e8a');
      grad.addColorStop(0.55, '#0d4066');
      grad.addColorStop(1, '#082a47');
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
      const r = rng(77);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = `rgba(${140 + r() * 90},${200 + r() * 55},255,${0.05 + r() * 0.16})`;
        g.beginPath();
        g.arc(r() * s, r() * s, 0.6 + r() * 2.2, 0, 7);
        g.fill();
      }
      g.strokeStyle = 'rgba(125,211,252,0.35)';
      for (let i = 0; i < 46; i++) {
        g.lineWidth = 1 + r() * 2;
        g.beginPath();
        const y = r() * s;
        g.moveTo(-20, y);
        g.bezierCurveTo(s * 0.3, y - 26 + r() * 52, s * 0.7, y - 26 + r() * 52, s + 20, y);
        g.stroke();
      }
    });
    water.repeat.set(3, 3);
    const bump = canvasTex((g, s) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, s, s);
      const r = rng(31);
      for (let i = 0; i < 2400; i++) {
        const v = 90 + Math.floor(r() * 90);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.beginPath();
        g.arc(r() * s, r() * s, 1 + r() * 5, 0, 7);
        g.fill();
      }
    });
    bump.repeat.set(4, 4);
    const skin = canvasTex((g, s) => {
      g.fillStyle = '#24365e';
      g.fillRect(0, 0, s, s);
      const r = rng(9);
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = `rgba(120,165,235,${0.04 + r() * 0.1})`;
        g.beginPath();
        g.arc(r() * s, r() * s, 0.7 + r() * 2.6, 0, 7);
        g.fill();
      }
    });
    return {water, bump, skin};
  }, []);

  // environment + grade
  useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    (scene as any).environmentIntensity = 0.26;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.localClippingEnabled = true;
    scene.fog = new THREE.Fog(0x0b0e14, 14, 46);
  }, [gl, scene]);

  // camera path: wide face -> chest -> under hull along flow -> pull back (match-cut framing)
  const keys: {p: number; pos: [number, number, number]; look: [number, number, number]}[] = [
    {p: 0, pos: [-8.6, 5.2, 16.5], look: [0.4, 0.15, 0]},
    {p: 0.3, pos: [-4.6, 3.3, 12.4], look: [0.5, 0.15, 0]},
    {p: 0.55, pos: [0.0, -1.4, 9.8], look: [0.5, 0.1, 0]},
    {p: 0.78, pos: [3.4, -2.2, 11.5], look: [0.3, 0.2, 0]},
    {p: 1, pos: [-8.2, 4.9, 15.8], look: [0.4, 0.15, 0]},
  ];
  let pos = keys[keys.length - 1].pos;
  let look = keys[keys.length - 1].look;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (p >= a.p && p <= b.p) {
      const k = ss(a.p, b.p, p);
      pos = [lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k)];
      look = [lerp(a.look[0], b.look[0], k), lerp(a.look[1], b.look[1], k), lerp(a.look[2], b.look[2], k)];
      break;
    }
  }
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(look[0], look[1], look[2]);
  if (scene.fog) {
    const d = camera.position.distanceTo(new THREE.Vector3(look[0], look[1], look[2]));
    (scene.fog as THREE.Fog).near = d * 0.75;
    (scene.fog as THREE.Fog).far = d * 3.4;
  }

  // clipping peel: window opens in the wave face toward camera
  const clipPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, -1), 30), []);
  clipPlane.constant = lerp(30, 0.55, peel);

  // wave face geometry: inclined sheet, concave, curl lip at top-left
  const waveGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(17, 10, 110, 70);
    const pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i);
      const y = pa.getY(i);
      const u = (x + 8.5) / 17; // 0 crest .. 1 trough
      const slopeY = lerp(3.4, -3.1, Math.pow(u, 1.35));
      const curl = Math.exp(-Math.pow((u - 0.06) / 0.13, 2)) * 1.5;
      const ripple = Math.sin(x * 1.7 + y * 0.8) * 0.07 + Math.sin(y * 2.6) * 0.05;
      pa.setY(i, slopeY + y * 0.16);
      pa.setZ(i, -Math.abs(y) * 0.34 + curl * Math.max(0, 1 - Math.abs(y) / 3.4) + ripple);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // flow streaks under chest: instanced thin boxes streaming downhill (+x, down slope)
  const N = 850;
  const flowMesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({color: '#38BDF8', transparent: true, opacity: 0.55, depthWrite: false}), N);
    m.frustumCulled = false;
    return m;
  }, []);
  const flowSeeds = useMemo(() => {
    const r = rng(1234);
    return Array.from({length: N}, () => ({
      x: r(),
      y: r(),
      z: r(),
      sp: 0.55 + r() * 0.8,
      len: 0.22 + r() * 0.55,
    }));
  }, []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  {
    flowSeeds.forEach((s, i) => {
      const u = (s.x + t * 0.14 * s.sp) % 1;
      const x = lerp(-4.6, 5.6, u);
      const faceY = lerp(2.35, -2.35, Math.pow((x + 8.5) / 17, 1.35));
      const y = faceY - 0.16 - s.y * 1.15;
      const z = 0.7 + (s.z - 0.5) * 3.2;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, -0.5);
      dummy.scale.set(s.len * (0.7 + under), 0.024, 0.024);
      dummy.updateMatrix();
      flowMesh.setMatrixAt(i, dummy.matrix);
    });
    flowMesh.instanceMatrix.needsUpdate = true;
    (flowMesh.material as THREE.MeshBasicMaterial).opacity = 0.26 + under * 0.24;
  }
  // spray / foam points near lip and hull
  const M = 650;
  const sprayMesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({color: '#dbeafe', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false}), M);
    m.frustumCulled = false;
    return m;
  }, []);
  const spraySeeds = useMemo(() => {
    const r = rng(555);
    return Array.from({length: M}, () => ({x: r(), y: r(), z: r(), sp: 0.4 + r()}));
  }, []);
  {
    spraySeeds.forEach((s, i) => {
      const u = (s.x + t * 0.1 * s.sp) % 1;
      const x = lerp(-5.4, 4.8, u);
      const faceY = lerp(2.6, -2.1, Math.pow((x + 8.5) / 17, 1.35));
      dummy.position.set(x, faceY + 0.1 + s.y * 0.85, (s.z - 0.5) * 3.2);
      dummy.rotation.set(0, 0, 0);
      const sc = 0.012 + s.z * 0.028;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      sprayMesh.setMatrixAt(i, dummy.matrix);
    });
    sprayMesh.instanceMatrix.needsUpdate = true;
  }

  const bodyAngle = -0.52; // prone, head downhill (+x)
  const bob = Math.sin(t * 2.1) * 0.05;
  const layerOff = [0, 1, 2].map((i) => ss(0.22 + i * 0.07, 0.5 + i * 0.07, p));

  return (
    <>
      <color attach="background" args={['#0B0E14']} />
      <hemisphereLight args={['#9db8e8', '#0a1220', 0.55]} />
      <directionalLight position={[-6, 9, 7]} intensity={1.5} color="#ffffff" />
      <directionalLight position={[7, 2, -8]} intensity={lerp(4.2, 1.6, under)} color="#3B82F6" />
      <pointLight position={[1.5, -2.5, 4]} intensity={lerp(4, 26, under)} color="#38BDF8" />
      <ambientLight intensity={0.22} />

      {/* wave face */}
      <mesh geometry={waveGeo}>
        <meshPhysicalMaterial
          map={tex.water}
          bumpMap={tex.bump}
          bumpScale={0.6}
          color="#5f97c4"
          roughness={0.34}
          metalness={0}
          clearcoat={0.4}
          clearcoatRoughness={0.25}
          sheen={0.5}
          sheenColor="#7DD3FC"
          side={THREE.DoubleSide}
          clippingPlanes={[clipPlane]}
          clipShadows
        />
      </mesh>
      {/* stepped cutaway layers behind the peel */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[0.4 + layerOff[i] * (0.5 + i * 0.45), -0.5 - i * 0.62 - layerOff[i] * 0.3, -0.9 - i * 0.75]}
          rotation={[0, 0, -0.5]}
        >
          <boxGeometry args={[9.5 - i * 1.1, 0.34, 3.4]} />
          <meshPhysicalMaterial
            color={['#164e7c', '#0f3a63', '#0a2a4a'][i]}
            map={tex.water}
            roughness={0.3}
            clearcoat={0.5}
            transparent
            opacity={0.25 + peel * 0.75}
            emissive="#0b2c4d"
            emissiveIntensity={0.5}
          />
        </mesh>
      ))}
      {/* glowing step edges */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={'e' + i}
          position={[0.4 + layerOff[i] * (0.5 + i * 0.45), -0.3 - i * 0.62 - layerOff[i] * 0.3, 0.85 - i * 0.75]}
          rotation={[0, 0, -0.5]}
        >
          <boxGeometry args={[9.5 - i * 1.1, 0.045, 0.045]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={peel * 0.9} />
        </mesh>
      ))}

      {/* body hull: stiff prone silhouette */}
      <group position={[0.55, 0.72 + bob, 0]} rotation={[0, 0, bodyAngle]}>
        {/* torso */}
        <mesh scale={[2.55, 0.52, 0.78]}>
          <sphereGeometry args={[1, 48, 32]} />
          <meshPhysicalMaterial map={tex.skin} color="#8fb2e8" roughness={0.42} clearcoat={0.55} sheen={0.6} sheenColor="#3B82F6" />
        </mesh>
        {/* hips/legs straight */}
        <mesh position={[-2.85, -0.04, 0.17]} rotation={[0, 0, 0.05]} scale={[1.35, 0.3, 0.3]}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshPhysicalMaterial map={tex.skin} color="#7ea4de" roughness={0.45} clearcoat={0.5} />
        </mesh>
        <mesh position={[-2.85, -0.04, -0.17]} rotation={[0, 0, -0.03]} scale={[1.35, 0.3, 0.3]}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshPhysicalMaterial map={tex.skin} color="#7ea4de" roughness={0.45} clearcoat={0.5} />
        </mesh>
        {/* head */}
        <mesh position={[2.78, 0.16, 0]}>
          <sphereGeometry args={[0.6, 40, 28]} />
          <meshPhysicalMaterial map={tex.skin} color="#a9c4ef" roughness={0.38} clearcoat={0.6} sheen={0.5} sheenColor="#7DD3FC" />
        </mesh>
        {/* arm forward */}
        <mesh position={[2.9, -0.28, 0.34]} rotation={[0, 0, -0.16]} scale={[1.25, 0.2, 0.2]}>
          <sphereGeometry args={[1, 28, 20]} />
          <meshPhysicalMaterial map={tex.skin} color="#8fb2e8" roughness={0.42} clearcoat={0.55} />
        </mesh>
        {/* arm back along body */}
        <mesh position={[0.9, 0.34, -0.55]} rotation={[0, 0.25, 0.1]} scale={[1.15, 0.19, 0.19]}>
          <sphereGeometry args={[1, 28, 20]} />
          <meshPhysicalMaterial map={tex.skin} color="#7498d2" roughness={0.45} clearcoat={0.5} />
        </mesh>
        {/* planing sheet under chest */}
        <mesh position={[1.15, -0.58, 0]} rotation={[0, 0, 0.06]}>
          <boxGeometry args={[3.6, 0.07, 1.55]} />
          <meshPhysicalMaterial color="#7DD3FC" transparent opacity={0.1 + liftK * 0.25} roughness={0.1} clearcoat={1} emissive="#155e8a" emissiveIntensity={0.35} />
        </mesh>
      </group>

      {/* lift arrows under chest */}
      {[-1.1, -0.35, 0.4, 1.15, 1.9].map((x, i) => {
        const faceY = lerp(2.35, -2.35, Math.pow((x + 0.55 + 8.5) / 17, 1.35));
        const h = (0.55 + 0.16 * Math.sin(t * 3 + i)) * liftK;
        return (
          <group key={i} position={[x + 0.55, faceY - 0.55 + h / 2, 0.95]} rotation={[0, 0, 0.32]}>
            <mesh>
              <cylinderGeometry args={[0.045, 0.045, Math.max(0.01, h), 10]} />
              <meshBasicMaterial color="#7DD3FC" transparent opacity={liftK} />
            </mesh>
            <mesh position={[0, h / 2 + 0.13, 0]}>
              <coneGeometry args={[0.14, 0.3, 14]} />
              <meshBasicMaterial color="#7DD3FC" transparent opacity={liftK} />
            </mesh>
          </group>
        );
      })}

      <primitive object={flowMesh} />
      <primitive object={sprayMesh} />
    </>
  );
};

export const Dive: React.FC<{durFrames: number}> = ({durFrames}) => {
  const frame = useCurrentFrame();
  const p = Math.min(1, Math.max(0, frame / durFrames));
  const t = frame / 60;
  const label = (a: number, b: number) => ss(a, a + 0.06, p) * (1 - ss(b - 0.05, b, p));
  const labels: {text: string; sub: string; x: number; y: number; o: number}[] = [
    {text: 'WAVE FACE', sub: 'moving slope', x: 120, y: 560, o: label(0.02, 0.34)},
    {text: 'UNDER THE HULL', sub: 'chest planes on flow', x: 560, y: 620, o: label(0.36, 0.64)},
    {text: 'WATER FLOW', sub: 'deflected down + back', x: 100, y: 1210, o: label(0.5, 0.8)},
    {text: 'PLANING LIFT', sub: 'holds the body up', x: 560, y: 1170, o: label(0.68, 1.01)},
  ];
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <ThreeCanvas width={1080} height={1920} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 38, near: 0.1, far: 120}}>
        <Scene p={p} t={t} />
      </ThreeCanvas>
      {labels.map((l) => (
        <div
          key={l.text}
          style={{
            position: 'absolute',
            left: l.x,
            top: l.y,
            opacity: l.o,
            transform: `translateY(${(1 - l.o) * 18}px)`,
            background: 'rgba(13,18,28,0.9)',
            border: '1.5px solid #263048',
            borderRadius: 16,
            padding: '14px 20px',
            fontFamily: 'Inter, sans-serif',
          }}
        >
          <div style={{color: '#F5F7FB', fontSize: 32, fontWeight: 700, letterSpacing: 1}}>{l.text}</div>
          <div style={{color: '#8B93A7', fontSize: 23, fontFamily: 'ui-monospace, monospace', marginTop: 3}}>{l.sub}</div>
        </div>
      ))}
    </div>
  );
};
