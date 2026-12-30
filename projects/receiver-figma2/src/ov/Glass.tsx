import React from 'react';
// Glassy / metallic panel: layered gradients + feSpecularLighting bevel + feTurbulence frost, soft drop shadow.
let uid = 0;
export const Glass: React.FC<{x: number; y: number; w: number; h: number; r?: number; tint?: string; o?: number; children?: React.ReactNode; style?: React.CSSProperties; metal?: boolean}> =
({x, y, w, h, r = 28, tint = '#1B2540', o = 1, children, style, metal}) => {
  const id = React.useMemo(() => 'gl' + uid++, []);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o, filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.55))', ...style}}>
      <svg width={w} height={h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <defs>
          <linearGradient id={id + 'g'} x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor={metal ? '#3A4257' : tint} stopOpacity={0.9} />
            <stop offset="1" stopColor={metal ? '#141822' : '#0B101C'} stopOpacity={0.9} />
          </linearGradient>
          <linearGradient id={id + 's'} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity={0.18} /><stop offset="0.35" stopColor="#fff" stopOpacity={0.02} /><stop offset="1" stopColor="#fff" stopOpacity={0} />
          </linearGradient>
          <filter id={id + 'f'} x="-5%" y="-5%" width="110%" height="110%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b" />
            <feSpecularLighting in="b" surfaceScale="4" specularConstant="0.9" specularExponent="40" lightingColor="#DDE8FF" result="s"><feDistantLight azimuth={235} elevation={14} /></feSpecularLighting>
            <feComposite in="s" in2="SourceAlpha" operator="in" result="s2" />
            <feDiffuseLighting in="b" surfaceScale="3" diffuseConstant="0.6" lightingColor="#9FB4E8" result="d"><feDistantLight azimuth={235} elevation={55} /></feDiffuseLighting>
            <feComposite in="d" in2="SourceAlpha" operator="in" result="d2" />
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={2} seed={3} result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 0" result="n2" />
            <feComposite in="n2" in2="SourceAlpha" operator="in" result="n3" />
            <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="n3" /></feMerge>
            <feComposite operator="arithmetic" k1={0} k2={1} k3={0.05} k4={0} in2="d2" result="m1" />
            <feComposite in="m1" in2="s2" operator="arithmetic" k1={0} k2={1} k3={0.55} k4={0} />
          </filter>
        </defs>
        <rect x={0} y={0} width={w} height={h} rx={r} fill={`url(#${id}g)`} filter={`url(#${id}f)`} />
        <rect x={1} y={1} width={w - 2} height={h - 2} rx={r - 1} fill={`url(#${id}s)`} stroke="rgba(190,210,255,0.28)" strokeWidth={1.5} />
      </svg>
      <div style={{position: 'absolute', inset: 0}}>{children}</div>
    </div>
  );
};
