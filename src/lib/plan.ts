/** Rotina semanal, planejamento por data e alertas de recuperação. */
import type { DayPlan, Intensity, PlanItem, PlanKind, RoutineDay } from './types';
import { addDays, parseYmd, ymd } from './dates';
import { defaultExercisesFor } from '../data/exercises';

export const KIND_LABEL: Record<PlanKind, string> = {
  run: 'Corrida',
  workout: 'Treino físico',
  football: 'Futebol',
  rest: 'Descanso',
  appointment: 'Compromisso',
  recovery: 'Recuperação ativa',
};

export function defaultRoutine(): RoutineDay[] {
  const mk = (weekday: number, label: string, items: RoutineDay['items']): RoutineDay => ({
    weekday, label, items,
    exerciseIds: defaultExercisesFor(items.flatMap((i) => (i.kind === 'workout' || i.kind === 'recovery' ? i.categories ?? [] : []))),
  });
  return [
    mk(0, 'Descanso', [{ kind: 'rest', title: 'Descanso', intensity: 'leve' }]),
    mk(1, 'Pernas e mobilidade', [{ kind: 'workout', title: 'Pernas e mobilidade', categories: ['pernas', 'mobilidade'], intensity: 'intensa' }]),
    mk(2, 'Abdômen e core', [{ kind: 'workout', title: 'Abdômen e core', categories: ['core'], intensity: 'moderada' }]),
    mk(3, 'Recuperação ativa', [{ kind: 'recovery', title: 'Recuperação ativa', categories: ['mobilidade'], intensity: 'leve' }]),
    mk(4, 'Parte superior do corpo', [{ kind: 'workout', title: 'Parte superior do corpo', categories: ['peito', 'costas', 'ombros', 'bracos'], intensity: 'moderada' }]),
    mk(5, 'Pernas e estabilidade', [{ kind: 'workout', title: 'Pernas e estabilidade', categories: ['pernas', 'core'], intensity: 'moderada' }]),
    mk(6, 'Futebol recreativo', [{ kind: 'football', title: 'Futebol recreativo', intensity: 'moderada' }]),
  ];
}

/** Plano de uma data: o salvo (se existir) ou o gerado pela rotina. */
export function resolveDay(date: string, plans: Map<string, DayPlan>, routine: RoutineDay[]): DayPlan {
  const saved = plans.get(date);
  if (saved) return saved;
  const wd = parseYmd(date).getDay();
  const r = routine.find((x) => x.weekday === wd);
  return {
    date,
    custom: false,
    items: (r?.items ?? []).map((it, i) => ({ ...it, id: `${date}-r${i}`, status: 'planned' as const })),
  };
}

/** Carga nas pernas de um item (0 = nenhuma, 1 = moderada, 2 = intensa). */
export function legLoad(item: PlanItem): number {
  if (item.status === 'skipped') return 0;
  const legs =
    item.kind === 'run' ||
    item.kind === 'football' ||
    (item.kind === 'workout' && (item.categories ?? []).some((c) => c === 'pernas' || c === 'condicionamento'));
  if (!legs) return 0;
  return item.intensity === 'intensa' ? 2 : item.intensity === 'leve' ? 0 : 1;
}

export function intensityScore(i?: Intensity) {
  return i === 'intensa' ? 2 : i === 'moderada' ? 1 : 0;
}

export interface RecoveryAlert {
  date: string;
  message: string;
}

/**
 * Alertas visuais de recuperação para uma sequência de dias:
 * - pernas intensas (ou duas cargas moderadas fortes) em dias consecutivos;
 * - 3 ou mais dias seguidos com atividades intensas.
 */
export function recoveryAlerts(days: DayPlan[]): RecoveryAlert[] {
  const alerts: RecoveryAlert[] = [];
  for (let i = 1; i < days.length; i++) {
    const prev = Math.max(0, ...days[i - 1].items.map(legLoad));
    const cur = Math.max(0, ...days[i].items.map(legLoad));
    if (prev > 0 && cur > 0 && prev + cur >= 3) {
      alerts.push({ date: days[i].date, message: 'Pernas exigidas em dias seguidos. Considere trocar por mobilidade ou descanso.' });
    }
    if (i >= 2) {
      const intense = [days[i - 2], days[i - 1], days[i]].every((d) =>
        d.items.some((it) => it.status !== 'skipped' && it.intensity === 'intensa')
      );
      if (intense) alerts.push({ date: days[i].date, message: 'Três dias intensos seguidos. Programe um dia leve para recuperar.' });
    }
  }
  return alerts;
}

/** Dias de uma semana a partir de uma data inicial. */
export function rangeDays(start: Date, n: number): string[] {
  return Array.from({ length: n }, (_, i) => ymd(addDays(start, i)));
}

export function isTrainingItem(it: PlanItem) {
  return it.kind !== 'rest' && it.kind !== 'appointment';
}
