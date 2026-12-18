/** Estado global do app, carregado do IndexedDB e salvo automaticamente a cada alteração. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as db from './lib/db';
import type { Activity, DayPlan, PlanItem, Profile, RoutineDay, Settings } from './lib/types';
import { defaultRoutine, resolveDay } from './lib/plan';
import { ymd } from './lib/dates';

export const DEFAULT_SETTINGS: Settings = {
  keepScreenOn: true,
  gpsMaxAccuracyM: 25,
  voiceFeedback: false,
  onboarded: false,
};

export const EMPTY_PROFILE: Profile = { name: '', goals: [], preferences: [], footballLevel: 'iniciante' };

interface Store {
  loaded: boolean;
  activities: Activity[];
  plans: Map<string, DayPlan>;
  routine: RoutineDay[];
  profile: Profile;
  settings: Settings;
  saveActivity: (a: Activity) => Promise<void>;
  deleteActivity: (id: string) => Promise<void>;
  dayPlan: (date: string) => DayPlan;
  savePlan: (p: DayPlan) => Promise<void>;
  updatePlanItem: (date: string, itemId: string, patch: Partial<PlanItem>) => Promise<void>;
  saveRoutine: (r: RoutineDay[]) => Promise<void>;
  saveProfile: (p: Profile) => Promise<void>;
  saveSettings: (s: Settings) => Promise<void>;
  reload: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [plans, setPlans] = useState<Map<string, DayPlan>>(new Map());
  const [routine, setRoutine] = useState<RoutineDay[]>(defaultRoutine());
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const reload = useCallback(async () => {
    const [a, p, r, pr, s] = await Promise.all([db.getActivities(), db.getPlans(), db.getRoutine(), db.getProfile(), db.getSettings()]);
    setActivities(a);
    setPlans(new Map(p.map((x) => [x.date, x])));
    setRoutine(r ?? defaultRoutine());
    setProfile({ ...EMPTY_PROFILE, ...(pr ?? {}) });
    setSettings({ ...DEFAULT_SETTINGS, ...(s ?? {}) });
    setLoaded(true);
  }, []);

  useEffect(() => {
    reload().catch((e) => {
      console.error(e);
      setLoaded(true);
    });
  }, [reload]);

  const dayPlan = useCallback((date: string) => resolveDay(date, plans, routine), [plans, routine]);

  const savePlan = useCallback(async (p: DayPlan) => {
    await db.savePlan(p);
    setPlans((m) => new Map(m).set(p.date, p));
  }, []);

  const updatePlanItem = useCallback(
    async (date: string, itemId: string, patch: Partial<PlanItem>) => {
      const day = resolveDay(date, plans, routine);
      await savePlan({ ...day, items: day.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)) });
    },
    [plans, routine, savePlan]
  );

  const saveActivity = useCallback(
    async (a: Activity) => {
      await db.saveActivity(a);
      setActivities((list) => [a, ...list.filter((x) => x.id !== a.id)].sort((x, y) => y.startedAt - x.startedAt));
      // Vincula automaticamente ao item planejado do dia correspondente.
      const date = ymd(a.startedAt);
      const day = resolveDay(date, plans, routine);
      if (day.items.some((it) => it.activityId === a.id)) return;
      const kindMatch = (k: PlanItem['kind']) =>
        (a.type === 'run' && k === 'run') ||
        (a.type === 'football' && k === 'football') ||
        (a.type === 'workout' && (k === 'workout' || k === 'recovery'));
      const target =
        (a.planItemId && day.items.find((it) => it.id === a.planItemId)) ||
        day.items.find((it) => it.status === 'planned' && kindMatch(it.kind));
      if (target) {
        await savePlan({ ...day, items: day.items.map((it) => (it.id === target.id ? { ...it, status: 'done', activityId: a.id } : it)) });
      }
    },
    [plans, routine, savePlan]
  );

  const deleteActivity = useCallback(
    async (id: string) => {
      await db.deleteActivity(id);
      setActivities((list) => list.filter((x) => x.id !== id));
      // Libera o item planejado que estava vinculado.
      for (const p of plans.values()) {
        if (p.items.some((it) => it.activityId === id)) {
          await savePlan({ ...p, items: p.items.map((it) => (it.activityId === id ? { ...it, status: 'planned', activityId: undefined } : it)) });
        }
      }
    },
    [plans, savePlan]
  );

  const value = useMemo<Store>(
    () => ({
      loaded, activities, plans, routine, profile, settings,
      saveActivity, deleteActivity, dayPlan, savePlan, updatePlanItem,
      saveRoutine: async (r) => { await db.saveRoutine(r); setRoutine(r); },
      saveProfile: async (p) => { await db.saveProfile(p); setProfile(p); },
      saveSettings: async (s) => { await db.saveSettings(s); setSettings(s); },
      reload,
    }),
    [loaded, activities, plans, routine, profile, settings, saveActivity, deleteActivity, dayPlan, savePlan, updatePlanItem, reload]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore fora do provider');
  return v;
}

// ---------------- Roteamento por hash ----------------
export function useRoute(): [string, string[]] {
  const get = () => (location.hash.replace(/^#\/?/, '') || 'inicio').split('/');
  const [parts, setParts] = useState(get);
  useEffect(() => {
    const on = () => {
      setParts(get());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [parts[0], parts.slice(1)];
}

export const go = (path: string) => {
  location.hash = '#/' + path;
};
export const back = (fallback = 'inicio') => {
  if (history.length > 1) history.back();
  else go(fallback);
};
