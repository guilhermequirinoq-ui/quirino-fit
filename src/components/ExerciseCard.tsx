import { Clock, Repeat, Timer, Gauge } from 'lucide-react';
import type { Exercise } from '../data/exercises';
import { LEVEL_LABEL, categoryLabel, exerciseSeconds } from '../data/exercises';
import { Figure } from './Figure';
import { cx } from './ui';

export function LevelBadge({ level }: { level: Exercise['level'] }) {
  return (
    <span className={cx('rounded-full border px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider',
      level === 'iniciante' ? 'border-green2 text-green' : level === 'intermediario' ? 'border-[#5d6b62] text-white' : 'border-[#6b5d43] text-warn')}>
      {LEVEL_LABEL[level]}
    </span>
  );
}

export function ExerciseThumb({ e, onClick, right }: { e: Exercise; onClick?: () => void; right?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-line/70 py-2.5 last:border-0">
      <button onClick={onClick} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <div className="h-14 w-16 shrink-0 rounded-lg bg-bg2 p-1"><Figure pose={e.pose} className="h-full w-full" /></div>
        <div className="min-w-0">
          <div className="line-clamp-2 text-[15px] font-medium leading-snug">{e.name}</div>
          <div className="text-xs text-muted">
            {e.sets}× {e.reps ? e.reps : `${e.durationSec}s`} · {categoryLabel(e.category)}
          </div>
        </div>
      </button>
      {right}
    </div>
  );
}

export function ExerciseDetail({ e }: { e: Exercise }) {
  return (
    <div>
      <div className="rounded-xl bg-bg p-3"><Figure pose={e.pose} className="mx-auto h-44 w-full" /></div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <LevelBadge level={e.level} />
        <span className="text-xs text-muted">{categoryLabel(e.category)}</span>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 text-center">
        <Info icon={<Repeat size={15} />} label="Séries" value={String(e.sets)} />
        <Info icon={e.reps ? <Gauge size={15} /> : <Timer size={15} />} label={e.reps ? 'Repetições' : 'Duração'} value={e.reps ?? `${e.durationSec}s`} />
        <Info icon={<Clock size={15} />} label="Descanso" value={`${e.restSec}s`} />
        <Info icon={<Timer size={15} />} label="Tempo est." value={`~${Math.round(exerciseSeconds(e) / 60)} min`} />
      </div>
      <h4 className="mt-5 text-[13px] font-semibold uppercase tracking-[.1em] text-muted">Execução</h4>
      <ol className="mt-2 space-y-2">
        {e.steps.map((s, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-green/15 text-[11px] font-bold text-green">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
      {e.equipment && <p className="mt-4 text-xs text-muted">Material: {e.equipment}</p>}
      <p className="mt-2 text-xs text-muted/80">Interrompa se sentir dor. Ajuste a carga e as repetições ao seu condicionamento.</p>
    </div>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-bg px-1.5 py-2.5">
      <div className="flex justify-center text-green">{icon}</div>
      <div className="tnum mt-1 truncate text-[13px] font-semibold">{value}</div>
      <div className="text-[10px] text-muted">{label}</div>
    </div>
  );
}
