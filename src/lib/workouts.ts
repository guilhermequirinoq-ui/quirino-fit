/** Montagem de sessões de treino a partir da rotina ou da biblioteca. */
import { EXERCISES, defaultExercisesFor, exerciseById, type Exercise } from '../data/exercises';
import type { PlanItem, RoutineDay } from './types';
import type { SessionItem } from './session';
import { parseYmd } from './dates';

export function exerciseDetail(e: Exercise) {
  const work = e.reps ? (/[a-z]/i.test(e.reps) ? e.reps : `${e.reps} rep.`) : `${e.durationSec}s`;
  return `${e.sets}× ${work} · descanso ${e.restSec}s`;
}

export function toSessionItems(ids: string[]): SessionItem[] {
  return ids
    .map((id) => exerciseById(id))
    .filter((e): e is Exercise => !!e)
    .map((e) => ({ id: e.id, name: e.name, detail: exerciseDetail(e), done: false, setsTotal: e.sets, setsDone: 0, restSec: e.restSec, met: e.met }));
}

/** Exercícios de um item planejado: os escolhidos na rotina (se o item é da rotina) ou padrões das categorias. */
export function exercisesForPlanItem(item: PlanItem, date: string, routine: RoutineDay[]): string[] {
  const cats = item.categories ?? [];
  const r = routine.find((x) => x.weekday === parseYmd(date).getDay());
  const fromRoutine = (r?.exerciseIds ?? []).filter((id) => {
    const e = exerciseById(id);
    return e && (cats.length === 0 || cats.includes(e.category));
  });
  if (fromRoutine.length && /^\d{4}-\d{2}-\d{2}-r\d+$/.test(item.id)) return fromRoutine;
  if (cats.length) return defaultExercisesFor(cats);
  return EXERCISES.filter((e) => e.category === 'mobilidade').slice(0, 4).map((e) => e.id);
}
