import { poseFor, type P } from '../data/poses';

/** Ilustração do exercício em traço (SVG, funciona offline). */
export function Figure({ pose, className }: { pose: string; className?: string }) {
  const p = poseFor(pose);
  const line = (a: P, b: P, c?: P) => `M${a[0]} ${a[1]} L${b[0]} ${b[1]}${c ? ` L${c[0]} ${c[1]}` : ''}`;
  const props = p.props ?? [];
  const back = '#527D63';
  const front = '#70B58A';
  return (
    <svg viewBox="0 -8 120 108" className={className} role="img" aria-label="Ilustração do exercício">
      <line x1="4" y1="93" x2="116" y2="93" stroke="#343B36" strokeWidth="1.5" strokeLinecap="round" />
      {props.includes('mat') && <rect x="10" y="91.5" width="100" height="3" rx="1.5" fill="#2c342e" />}
      {props.includes('wall') && <rect x="16" y="0" width="6" height="93" rx="1" fill="#2c342e" />}
      {props.includes('step') && <rect x="62" y="78" width="34" height="14" rx="2" fill="#2c342e" stroke="#343B36" />}
      {props.includes('chair') && (
        <g stroke="#3d463f" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M22 66 H44 M24 66 V92 M42 66 V92 M22 66 V40" />
        </g>
      )}
      {props.includes('table') && (
        <g stroke="#3d463f" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M70 66 H112 M74 66 V92 M108 66 V92" />
        </g>
      )}
      {props.includes('cones') && (
        <g fill="#527D63">
          <path d="M14 92 l4-9 l4 9z" /><path d="M100 92 l4-9 l4 9z" />
        </g>
      )}
      {props.includes('circle') && (
        <g fill="none" stroke="#527D63" strokeWidth="1.5" strokeDasharray="3 3">
          <circle cx="90" cy="26" r="7" /><circle cx="30" cy="26" r="7" />
        </g>
      )}
      {(p.motion ?? []).map((m, i) => (
        <g key={i} stroke="#AAB5AD" strokeWidth="1.5" strokeLinecap="round" opacity=".6">
          <line x1={m[0]} y1={m[1]} x2={m[2]} y2={m[3]} strokeDasharray="2 3" />
        </g>
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5.5">
        {/* membros de trás */}
        <path d={line(p.hip, p.bK, p.bF)} stroke={back} />
        <path d={line(p.neck, p.bE, p.bH)} stroke={back} />
        {/* tronco */}
        <path d={line(p.neck, p.hip)} stroke={front} strokeWidth="7" />
        {/* membros da frente */}
        <path d={line(p.hip, p.aK, p.aF)} stroke={front} />
        <path d={line(p.neck, p.aE, p.aH)} stroke={front} />
      </g>
      <circle cx={p.head[0]} cy={p.head[1]} r="6.5" fill="#FFFFFF" />
      {props.includes('dumbbell') && (
        <g fill="#AAB5AD">
          <rect x={p.aH[0] - 4} y={p.aH[1] - 1.5} width="8" height="3" rx="1.5" />
          <rect x={p.bH[0] - 4} y={p.bH[1] - 1.5} width="8" height="3" rx="1.5" />
        </g>
      )}
      {props.includes('ball') && <Ball x={p.aF[0] + 9} y={88} />}
      {props.includes('ballHigh') && <Ball x={p.aF[0] + 2} y={p.aF[1] - 14} />}
    </svg>
  );
}

function Ball({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="5" fill="#FFFFFF" />
      <path d={`M${x - 2} ${y - 1.5} l2 -1.5 l2 1.5 l-.8 2.3 h-2.4z`} fill="#151917" />
    </g>
  );
}
