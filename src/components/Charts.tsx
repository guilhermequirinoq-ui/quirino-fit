import { useState } from 'react';
import { cx } from './ui';

export interface BarDatum {
  label: string;
  value: number;
  display: string;
}

/** Gráfico de barras minimalista (SVG puro). Toque na barra para ver o valor. */
export function BarChart({ data, height = 140, highlightLast = true }: { data: BarDatum[]; height?: number; highlightLast?: boolean }) {
  const [sel, setSel] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  const active = sel ?? (highlightLast ? data.length - 1 : null);
  return (
    <div>
      <div className="mb-2 flex h-5 items-baseline justify-between text-xs">
        <span className="text-muted">{active !== null ? data[active]?.label : ''}</span>
        <span className="tnum font-semibold text-white">{active !== null ? data[active]?.display : ''}</span>
      </div>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {data.map((d, i) => {
          const h = max > 0 ? Math.max(d.value > 0 ? 4 : 2, (d.value / max) * (height - 4)) : 2;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setSel(i === sel ? null : i)}
              className="group flex h-full flex-1 flex-col justify-end"
              aria-label={`${d.label}: ${d.display}`}
            >
              <div
                className={cx('w-full rounded-t-[5px] rounded-b-[2px] transition-colors', i === active ? 'bg-green' : d.value > 0 ? 'bg-green2/70' : 'bg-line')}
                style={{ height: h }}
              />
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-1.5">
        {data.map((d, i) => (
          <div key={i} className={cx('flex-1 truncate text-center text-[10px]', i === active ? 'text-white' : 'text-muted')}>
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Gráfico de linha simples. invert=true quando menor é melhor (ritmo). */
export function LineChart({ data, height = 120, invert }: { data: BarDatum[]; height?: number; invert?: boolean }) {
  const [sel, setSel] = useState<number | null>(null);
  if (data.length < 2) return null;
  const vals = data.map((d) => d.value);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (max === min) { max += 1; min -= 1; }
  const W = 300, H = height, pad = 10;
  const pts = data.map((d, i) => {
    const x = pad + (i / (data.length - 1)) * (W - pad * 2);
    let t = (d.value - min) / (max - min);
    if (invert) t = 1 - t;
    const y = H - pad - t * (H - pad * 2);
    return [x, y] as const;
  });
  const active = sel ?? data.length - 1;
  return (
    <div>
      <div className="mb-2 flex h-5 items-baseline justify-between text-xs">
        <span className="text-muted">{data[active].label}</span>
        <span className="tnum font-semibold">{data[active].display}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }}>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={pad} x2={W - pad} y1={H * f} y2={H * f} stroke="#343B36" strokeDasharray="2 4" />
        ))}
        <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="#70B58A" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map(([x, y], i) => (
          <g key={i} onClick={() => setSel(i)} className="cursor-pointer">
            <circle cx={x} cy={y} r="12" fill="transparent" />
            <circle cx={x} cy={y} r={i === active ? 4.5 : 2.5} fill={i === active ? '#FFFFFF' : '#70B58A'} />
          </g>
        ))}
      </svg>
    </div>
  );
}
