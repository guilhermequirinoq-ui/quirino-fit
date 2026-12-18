import { Dumbbell, Footprints, Trophy, Activity as ActIcon, ChevronRight } from 'lucide-react';
import type { Activity } from '../lib/types';
import { dayMonth, duration, km, pace, time } from '../lib/format';
import { go } from '../store';

export const typeIcon = (t: Activity['type'], size = 18) =>
  t === 'run' ? <Footprints size={size} /> : t === 'workout' ? <Dumbbell size={size} /> : t === 'football' ? <Trophy size={size} /> : <ActIcon size={size} />;

export function ActivityRow({ a }: { a: Activity }) {
  const done = a.exercises?.filter((e) => e.done).length;
  return (
    <button onClick={() => go(`historico/${a.id}`)} className="flex w-full items-center gap-3 border-b border-line/70 py-3 text-left last:border-0">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bg2 text-green">{typeIcon(a.type)}</div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-medium">{a.title}</div>
        <div className="text-xs text-muted">
          {dayMonth(a.startedAt)} · {time(a.startedAt)} · {duration(a.durationSec)}
          {a.exercises && ` · ${done}/${a.exercises.length} exercícios`}
        </div>
      </div>
      {a.type === 'run' && (
        <div className="text-right">
          <div className="tnum text-[15px] font-semibold">{km(a.distanceM ?? 0)} <span className="text-xs font-normal text-muted">km</span></div>
          <div className="tnum text-xs text-muted">{pace(a.paceSecPerKm ?? 0)} /km</div>
        </div>
      )}
      {a.type !== 'run' && a.distanceM ? <div className="tnum text-sm">{km(a.distanceM)} km</div> : null}
      <ChevronRight size={16} className="shrink-0 text-line" />
    </button>
  );
}
