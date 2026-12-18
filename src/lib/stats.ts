/** Estatísticas derivadas apenas das atividades reais salvas. */
import type { Activity, DayPlan } from './types';
import { addDays, startOfDay, startOfMonth, startOfWeek, ymd } from './dates';

export interface Totals {
  distanceM: number;
  durationSec: number;
  count: number;
  runs: number;
  workouts: number;
  football: number;
}

export function totals(list: Activity[]): Totals {
  const t: Totals = { distanceM: 0, durationSec: 0, count: list.length, runs: 0, workouts: 0, football: 0 };
  for (const a of list) {
    t.distanceM += a.distanceM ?? 0;
    t.durationSec += a.durationSec;
    if (a.type === 'run') t.runs++;
    else if (a.type === 'workout') t.workouts++;
    else if (a.type === 'football') t.football++;
  }
  return t;
}

export const inRange = (list: Activity[], from: Date, to: Date) =>
  list.filter((a) => a.startedAt >= from.getTime() && a.startedAt < to.getTime());

export function weekActivities(list: Activity[], ref = new Date()) {
  const s = startOfWeek(ref);
  return inRange(list, s, addDays(s, 7));
}

export interface Bucket {
  label: string;
  start: Date;
  distanceM: number;
  durationSec: number;
  count: number;
}

/** Últimas N semanas (segunda a domingo), da mais antiga para a atual. */
export function weeklyBuckets(list: Activity[], n = 8, ref = new Date()): Bucket[] {
  const cur = startOfWeek(ref);
  return Array.from({ length: n }, (_, i) => {
    const start = addDays(cur, -7 * (n - 1 - i));
    const t = totals(inRange(list, start, addDays(start, 7)));
    return { label: `${String(start.getDate()).padStart(2, '0')}/${String(start.getMonth() + 1).padStart(2, '0')}`, start, distanceM: t.distanceM, durationSec: t.durationSec, count: t.count };
  });
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function monthlyBuckets(list: Activity[], n = 6, ref = new Date()): Bucket[] {
  const cur = startOfMonth(ref);
  return Array.from({ length: n }, (_, i) => {
    const start = new Date(cur.getFullYear(), cur.getMonth() - (n - 1 - i), 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    const t = totals(inRange(list, start, end));
    return { label: MONTHS[start.getMonth()], start, distanceM: t.distanceM, durationSec: t.durationSec, count: t.count };
  });
}

/** Dias da semana (seg..dom) com atividade realizada. */
export function activeDaysOfWeek(list: Activity[], ref = new Date()): boolean[] {
  const s = startOfWeek(ref);
  const days = new Set(list.map((a) => ymd(a.startedAt)));
  return Array.from({ length: 7 }, (_, i) => days.has(ymd(addDays(s, i))));
}

/**
 * Sequência de dias ativos que NÃO penaliza descanso:
 * - dias planejados como descanso/recuperação não quebram a sequência;
 * - até 2 dias seguidos sem atividade também não quebram (descanso livre);
 * - o dia de hoje sem atividade ainda não conta como falha.
 * Retorna quantos dias ativos compõem a sequência atual.
 */
export function activeStreak(
  list: Activity[],
  plans: Map<string, DayPlan> | ((date: string) => DayPlan) = new Map(),
  ref = new Date(),
  maxGap = 2
): number {
  const planOf = typeof plans === 'function' ? plans : (d: string) => plans.get(d);
  const active = new Set(list.map((a) => ymd(a.startedAt)));
  if (active.size === 0) return 0;
  let streak = 0;
  let gap = 0;
  let d = startOfDay(ref);
  const oldest = Math.min(...list.map((a) => a.startedAt));
  for (let i = 0; d.getTime() >= startOfDay(oldest).getTime() && i < 3660; i++, d = addDays(d, -1)) {
    const key = ymd(d);
    if (active.has(key)) {
      streak++;
      gap = 0;
      continue;
    }
    if (i === 0) continue; // hoje ainda pode treinar
    const plan = planOf(key);
    const plannedRest = plan?.items.some((it) => it.kind === 'rest' || it.kind === 'recovery');
    if (plannedRest) continue;
    gap++;
    if (gap > maxGap) break;
  }
  return streak;
}

export interface RunRecords {
  runs: number;
  totalDistanceM: number;
  totalDurationSec: number;
  bestDistanceM: number;
  bestPaceSecPerKm: number;
  avgSpeedKmh: number;
  longestDurationSec: number;
}

export function runRecords(list: Activity[]): RunRecords {
  const runs = list.filter((a) => a.type === 'run');
  const dist = runs.reduce((s, a) => s + (a.distanceM ?? 0), 0);
  const dur = runs.reduce((s, a) => s + a.durationSec, 0);
  const eligible = runs.filter((a) => (a.distanceM ?? 0) >= 1000 && (a.paceSecPerKm ?? 0) > 0);
  return {
    runs: runs.length,
    totalDistanceM: dist,
    totalDurationSec: dur,
    bestDistanceM: Math.max(0, ...runs.map((a) => a.distanceM ?? 0)),
    bestPaceSecPerKm: eligible.length ? Math.min(...eligible.map((a) => a.paceSecPerKm!)) : 0,
    avgSpeedKmh: dur > 0 ? (dist / dur) * 3.6 : 0,
    longestDurationSec: Math.max(0, ...runs.map((a) => a.durationSec)),
  };
}

export const ACTIVITY_LABEL: Record<Activity['type'], string> = {
  run: 'Corrida',
  workout: 'Treino físico',
  football: 'Futebol',
  other: 'Atividade',
};
