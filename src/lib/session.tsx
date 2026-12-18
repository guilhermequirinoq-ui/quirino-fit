/** Sessão de treino físico ou de futebol em andamento (salva no IndexedDB a cada mudança). */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { kvDel, kvGet, kvSet } from './db';
import type { Activity, Intensity } from './types';
import { uid } from './dates';
import { estimateMetCalories } from './geo';
import { useStore } from '../store';

export interface SessionItem {
  id: string;
  name: string;
  detail: string;
  done: boolean;
  setsTotal?: number;
  setsDone?: number;
  restSec?: number;
  minutes?: number;
  met: number;
}

export interface Timer {
  label: string;
  /** fim previsto (ms) quando rodando */
  endsAt: number | null;
  /** restante (ms) quando pausado */
  remainingMs: number;
  totalMs: number;
  itemId?: string;
}

export interface ActiveSession {
  id: string;
  kind: 'workout' | 'football';
  title: string;
  category?: string;
  intensity?: Intensity;
  startedAt: number;
  pausedAt: number | null;
  pausedMs: number;
  planItemId?: string;
  items: SessionItem[];
  timer: Timer | null;
}

interface SessionCtx {
  session: ActiveSession | null;
  begin: (s: Omit<ActiveSession, 'id' | 'startedAt' | 'pausedAt' | 'pausedMs' | 'timer'>) => void;
  update: (fn: (s: ActiveSession) => ActiveSession) => void;
  elapsedSec: (now: number) => number;
  finish: (notes?: string) => Promise<Activity | null>;
  cancel: () => Promise<void>;
}

const KEY = 'activeSession';
const Ctx = createContext<SessionCtx | null>(null);

export function timerRemaining(t: Timer, now: number) {
  return Math.min(t.totalMs, t.endsAt !== null ? Math.max(0, t.endsAt - now) : t.remainingMs);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const { saveActivity, profile } = useStore();
  const [session, setSession] = useState<ActiveSession | null>(null);

  useEffect(() => {
    kvGet<ActiveSession>(KEY).then((s) => s && setSession(s)).catch(console.error);
  }, []);

  const store = useCallback((s: ActiveSession | null) => {
    setSession(s);
    (s ? kvSet(KEY, s) : kvDel(KEY)).catch(console.error);
  }, []);

  const begin: SessionCtx['begin'] = useCallback(
    (s) => store({ ...s, id: uid(), startedAt: Date.now(), pausedAt: null, pausedMs: 0, timer: null }),
    [store]
  );

  const update = useCallback(
    (fn: (s: ActiveSession) => ActiveSession) => {
      setSession((cur) => {
        if (!cur) return cur;
        const next = fn(cur);
        kvSet(KEY, next).catch(console.error);
        return next;
      });
    },
    []
  );

  const elapsedSec = useCallback(
    (now: number) => {
      if (!session) return 0;
      const paused = session.pausedMs + (session.pausedAt ? now - session.pausedAt : 0);
      return Math.max(0, (now - session.startedAt - paused) / 1000);
    },
    [session]
  );

  const finish = useCallback(
    async (notes?: string) => {
      if (!session) return null;
      const now = Date.now();
      const sec = Math.round(elapsedSec(now));
      const done = session.items.filter((i) => i.done || (i.setsDone ?? 0) > 0);
      const met = done.length ? done.reduce((s, i) => s + i.met, 0) / done.length : session.kind === 'football' ? 7 : 4;
      const act: Activity = {
        id: session.id,
        type: session.kind,
        title: session.title,
        category: session.category,
        intensity: session.intensity,
        startedAt: session.startedAt,
        endedAt: now,
        durationSec: sec,
        caloriesEst: estimateMetCalories(met, sec, profile.weightKg),
        exercises: session.items.map((i) => ({
          id: i.id,
          name: i.name,
          done: i.done,
          detail: i.setsTotal ? `${i.setsDone ?? 0}/${i.setsTotal} séries · ${i.detail}` : i.detail,
        })),
        notes: notes?.trim() || undefined,
        planItemId: session.planItemId,
      };
      await saveActivity(act);
      store(null);
      return act;
    },
    [elapsedSec, profile.weightKg, saveActivity, session, store]
  );

  const value = useMemo<SessionCtx>(
    () => ({ session, begin, update, elapsedSec, finish, cancel: async () => store(null) }),
    [session, begin, update, elapsedSec, finish, store]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession fora do provider');
  return v;
}

/** Força re-render a cada segundo enquanto ativo. */
export function useTick(active = true, ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [active, ms]);
  return now;
}

/** Vibra e emite um bipe curto (quando permitido) ao fim de um cronômetro. */
export function signalEnd() {
  try {
    navigator.vibrate?.([200, 100, 200]);
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.5);
    setTimeout(() => ctx.close(), 800);
  } catch {
    /* sem áudio */
  }
}
