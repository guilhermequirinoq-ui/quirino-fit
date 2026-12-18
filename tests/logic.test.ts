import { describe, expect, it } from 'vitest';
import { generateFootballSession, DRILLS } from '../src/data/football';
import { activeStreak, runRecords, weeklyBuckets } from '../src/lib/stats';
import { defaultRoutine, recoveryAlerts, resolveDay, rangeDays } from '../src/lib/plan';
import { addDays, startOfWeek, ymd } from '../src/lib/dates';
import type { Activity, DayPlan } from '../src/lib/types';

function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

describe('gerador de futebol', () => {
  it('soma exatamente o tempo escolhido', () => {
    for (const m of [10, 15, 20, 30]) {
      const s = generateFootballSession({ minutes: m, type: 'misto', level: 'intermediario', rng: seeded(m) });
      expect(s.reduce((a, b) => a + b.minutes, 0)).toBe(m);
      expect(new Set(s.map((x) => x.drill.id)).size).toBe(s.length);
    }
  });
  it('respeita tipo e nível', () => {
    const s = generateFootballSession({ minutes: 20, type: 'passe', level: 'iniciante', rng: seeded(3) });
    expect(s.every((x) => x.drill.category === 'passe' && x.drill.level === 'iniciante')).toBe(true);
  });
  it('evita repetir o treino recente', () => {
    let repeats = 0;
    for (let i = 1; i <= 200; i++) {
      const rng = seeded(i);
      const first = generateFootballSession({ minutes: 20, type: 'misto', level: 'avancado', rng });
      const second = generateFootballSession({ minutes: 20, type: 'misto', level: 'avancado', rng, recent: [first.map((x) => x.drill.id)] });
      repeats += second.filter((x) => first.some((f) => f.drill.id === x.drill.id)).length;
    }
    // 5 de 32 exercícios: sem histórico esperaríamos ~0,8 repetição por sessão
    expect(repeats / 200).toBeLessThan(0.35);
  });
  it('misto não repete categoria em sequência', () => {
    for (let i = 1; i < 300; i++) {
      const s = generateFootballSession({ minutes: 30, type: 'misto', level: 'avancado', rng: seeded(i) });
      for (let j = 1; j < s.length; j++) expect(s[j].drill.category).not.toBe(s[j - 1].drill.category);
    }
  });
  it('todos os exercícios têm instruções', () => {
    expect(DRILLS.every((d) => d.steps.length >= 3)).toBe(true);
  });
});

const act = (date: Date, extra: Partial<Activity> = {}): Activity => ({
  id: String(Math.random()), type: 'run', title: 'x', startedAt: date.getTime(), endedAt: date.getTime() + 1000, durationSec: 600, distanceM: 2000, ...extra,
});

describe('sequência de dias ativos', () => {
  const today = new Date(2026, 11, 18, 12);
  it('descanso de até 2 dias não quebra', () => {
    const list = [act(today), act(addDays(today, -3)), act(addDays(today, -4))];
    expect(activeStreak(list, new Map(), today)).toBe(3);
  });
  it('3 dias sem atividade não planejados quebram', () => {
    const list = [act(today), act(addDays(today, -4))];
    expect(activeStreak(list, new Map(), today)).toBe(1);
  });
  it('descanso planejado não quebra', () => {
    const list = [act(today), act(addDays(today, -4))];
    const plans = new Map<string, DayPlan>([[ymd(addDays(today, -2)), { date: ymd(addDays(today, -2)), custom: true, items: [{ id: 'a', kind: 'rest', title: 'Descanso', status: 'planned' }] }]]);
    expect(activeStreak(list, plans, today)).toBe(2);
  });
  it('descanso vindo da rotina semanal (função) não quebra', () => {
    const list = [act(today), act(addDays(today, -4))];
    const restDay = ymd(addDays(today, -2));
    const fn = (d: string): DayPlan => ({ date: d, custom: false, items: d === restDay ? [{ id: 'r', kind: 'rest', title: 'Descanso', status: 'planned' }] : [] });
    expect(activeStreak(list, fn, today)).toBe(2);
  });
  it('hoje sem treino ainda não zera', () => {
    expect(activeStreak([act(addDays(today, -1))], new Map(), today)).toBe(1);
  });
  it('sem atividades = 0', () => {
    expect(activeStreak([], new Map(), today)).toBe(0);
  });
});

describe('recordes e semanas', () => {
  it('melhor ritmo só considera corridas >= 1 km', () => {
    const r = runRecords([
      act(new Date(), { distanceM: 500, durationSec: 100, paceSecPerKm: 200 }),
      act(new Date(), { distanceM: 5000, durationSec: 1800, paceSecPerKm: 360 }),
    ]);
    expect(r.bestPaceSecPerKm).toBe(360);
    expect(r.bestDistanceM).toBe(5000);
  });
  it('buckets semanais', () => {
    const ref = new Date(2026, 11, 18);
    const b = weeklyBuckets([act(ref), act(addDays(startOfWeek(ref), -1))], 4, ref);
    expect(b.map((x) => x.count)).toEqual([0, 0, 1, 1]);
  });
});

describe('planejamento e recuperação', () => {
  it('rotina padrão não tem pernas intensas consecutivas', () => {
    const routine = defaultRoutine();
    const days = rangeDays(startOfWeek(new Date(2026, 11, 14)), 14).map((d) => resolveDay(d, new Map(), routine));
    expect(recoveryAlerts(days)).toEqual([]);
  });
  it('alerta pernas intensas em dias seguidos', () => {
    const d1: DayPlan = { date: '2026-12-14', custom: true, items: [{ id: '1', kind: 'workout', categories: ['pernas'], intensity: 'intensa', title: 'P', status: 'planned' }] };
    const d2: DayPlan = { date: '2026-12-15', custom: true, items: [{ id: '2', kind: 'run', intensity: 'moderada', title: 'C', status: 'planned' }] };
    expect(recoveryAlerts([d1, d2]).length).toBe(1);
    d2.items[0].status = 'skipped';
    expect(recoveryAlerts([d1, d2]).length).toBe(0);
  });
});
