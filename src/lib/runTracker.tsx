/**
 * Rastreador de corrida com GPS real (Geolocation API).
 * - tempo calculado por timestamps (não por contador);
 * - pontos filtrados (precisão, saltos, tremulação) e distância por Haversine;
 * - rota salva no IndexedDB durante a atividade, com recuperação após fechar o app;
 * - Wake Lock para manter a tela ligada e aviso quando o sistema suspende o GPS em segundo plano.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ActiveRun, Activity, RoutePoint } from './types';
import { DEFAULT_FILTER, avgSpeedKmh, currentSpeedKmh, estimateRunCalories, filterReading, paceSecPerKm, type FilterState } from './geo';
import { clearActiveRun, getActiveRun, saveActiveRun } from './db';
import { uid } from './dates';
import { useStore } from '../store';
import { clock, pace } from './format';
import { BackgroundGeolocation, isNative } from './native';

export type RunStatus = 'idle' | 'running' | 'paused';
export type Signal = 'off' | 'searching' | 'good' | 'weak' | 'lost' | 'denied' | 'unsupported';

export interface Fix { lat: number; lng: number; acc: number; t: number }

interface RunCtx {
  status: RunStatus;
  run: ActiveRun | null;
  elapsedSec: number;
  distanceM: number;
  currentKmh: number;
  avgKmh: number;
  paceSecKm: number;
  calories: number;
  signal: Signal;
  lastFix: Fix | null;
  error: string | null;
  recovered: boolean;
  bgNotice: string | null;
  wakeLock: 'active' | 'unsupported' | 'off';
  rejected: number;
  warmUp: () => void;
  coolDown: () => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  finish: (notes?: string) => Promise<Activity | null>;
  discard: () => Promise<void>;
  dismissBgNotice: () => void;
  dismissRecovered: () => void;
}

const Ctx = createContext<RunCtx | null>(null);

const LOST_AFTER_MS = 15000;

function elapsedMs(r: ActiveRun | null, now: number) {
  if (!r) return 0;
  return r.accumulatedMs + (r.segmentStart !== null ? Math.max(0, now - r.segmentStart) : 0);
}

export function RunProvider({ children }: { children: ReactNode }) {
  const { settings, profile, saveActivity } = useStore();
  const [status, setStatus] = useState<RunStatus>('idle');
  const [run, setRun] = useState<ActiveRun | null>(null);
  const [now, setNow] = useState(Date.now());
  const [signal, setSignal] = useState<Signal>('off');
  const [lastFix, setLastFix] = useState<Fix | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recovered, setRecovered] = useState(false);
  const [bgNotice, setBgNotice] = useState<string | null>(null);
  const [wakeLock, setWakeLock] = useState<'active' | 'unsupported' | 'off'>('off');
  const [rejected, setRejected] = useState(0);
  const [deviceKmh, setDeviceKmh] = useState<number | null>(null);

  const runRef = useRef<ActiveRun | null>(null);
  const statusRef = useRef<RunStatus>('idle');
  const filterRef = useRef<FilterState>({ last: null, seg: 0, jumpStreak: 0 });
  /** Observador de GPS: navegador (watchPosition) ou serviço nativo do Android (funciona com a tela desligada). */
  const watchRef = useRef<{ kind: 'web'; id: number } | { kind: 'native'; id: Promise<string>; background: boolean } | null>(null);
  const lastFixAtRef = useRef<number>(0);
  const lastPersistRef = useRef<number>(0);
  const wakeRef = useRef<WakeLockSentinel | null>(null);
  const hiddenAtRef = useRef<number | null>(null);
  const fixesHiddenRef = useRef(0);
  const announcedKmRef = useRef(0);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const commit = useCallback((r: ActiveRun | null) => {
    runRef.current = r;
    setRun(r ? { ...r } : null);
  }, []);
  const setStat = (s: RunStatus) => {
    statusRef.current = s;
    setStatus(s);
  };

  const persist = useCallback(async (force = false) => {
    const r = runRef.current;
    if (!r) return;
    const t = Date.now();
    if (!force && t - lastPersistRef.current < 3000) return;
    lastPersistRef.current = t;
    r.lastSavedAt = t;
    try {
      await saveActiveRun({ ...r, points: r.points });
    } catch (e) {
      console.error('Falha ao salvar corrida', e);
    }
  }, []);

  // ---------- Wake Lock ----------
  const requestWake = useCallback(async () => {
    if (isNative || !settingsRef.current.keepScreenOn) return;
    if (!('wakeLock' in navigator)) {
      setWakeLock('unsupported');
      return;
    }
    try {
      if (wakeRef.current && !wakeRef.current.released) return;
      wakeRef.current = await navigator.wakeLock.request('screen');
      setWakeLock('active');
      wakeRef.current.addEventListener('release', () => setWakeLock('off'));
    } catch {
      setWakeLock('off');
    }
  }, []);
  const releaseWake = useCallback(() => {
    wakeRef.current?.release().catch(() => undefined);
    wakeRef.current = null;
    setWakeLock('off');
  }, []);

  // ---------- Voz por km ----------
  const announce = useCallback((r: ActiveRun) => {
    if (!settingsRef.current.voiceFeedback || !('speechSynthesis' in window)) return;
    const k = Math.floor(r.distanceM / 1000);
    if (k <= announcedKmRef.current) return;
    announcedKmRef.current = k;
    const sec = elapsedMs(r, Date.now()) / 1000;
    const [m, s] = pace(paceSecPerKm(r.distanceM, sec)).split(':');
    const h = Math.floor(sec / 3600), mi = Math.floor((sec % 3600) / 60), se = Math.floor(sec % 60);
    const tempo = `${h ? `${h} ${h === 1 ? 'hora' : 'horas'}, ` : ''}${mi} minutos e ${se} segundos`;
    const u = new SpeechSynthesisUtterance(`${k} ${k === 1 ? 'quilômetro' : 'quilômetros'}. Tempo ${tempo}. Ritmo ${Number(m)} minutos e ${Number(s)} segundos por quilômetro.`);
    u.lang = 'pt-BR';
    speechSynthesis.speak(u);
  }, []);

  // ---------- GPS ----------
  const onPosition = useCallback(
    (pos: GeolocationPosition) => {
      const sysNow = Date.now();
      // Alguns aparelhos reportam timestamp do GPS deslocado; usa o relógio do sistema nesse caso.
      const t = Math.abs(pos.timestamp - sysNow) > 60000 ? sysNow : pos.timestamp;
      const fix: Fix = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy, t };
      lastFixAtRef.current = sysNow;
      if (document.visibilityState === 'hidden') fixesHiddenRef.current++;
      setLastFix(fix);
      setError(null);
      const maxAcc = settingsRef.current.gpsMaxAccuracyM || DEFAULT_FILTER.maxAccuracy;
      setSignal(fix.acc <= maxAcc ? 'good' : 'weak');
      setDeviceKmh(pos.coords.speed !== null && pos.coords.speed >= 0 && fix.acc <= maxAcc ? pos.coords.speed * 3.6 : null);

      const r = runRef.current;
      if (!r || statusRef.current !== 'running') return;
      const st = filterRef.current;
      const res = filterReading(st, fix, { ...DEFAULT_FILTER, maxAccuracy: maxAcc });
      if (res.kind === 'reject') {
        if (res.reason === 'salto') st.jumpStreak++;
        if (res.reason !== 'parado') setRejected((n) => n + 1);
        return;
      }
      st.jumpStreak = 0;
      const p: RoutePoint = res.point;
      st.last = p;
      st.seg = p.seg;
      r.seg = p.seg;
      r.points.push(p);
      if (res.kind === 'accept') r.distanceM += res.addedM;
      commit(r);
      announce(r);
      persist();
    },
    [announce, commit, persist]
  );

  const onError = useCallback((err: GeolocationPositionError) => {
    if (err.code === err.PERMISSION_DENIED) {
      setSignal('denied');
      setError('Permissão de localização negada. Ative a localização para o navegador nas configurações do Android e recarregue o app.');
    } else if (err.code === err.POSITION_UNAVAILABLE) {
      setSignal('lost');
      setError('Localização indisponível. Verifique se o GPS do aparelho está ligado e se há visão do céu.');
    } else {
      // TIMEOUT: continua observando.
      setSignal((s) => (s === 'good' || s === 'weak' ? 'lost' : 'searching'));
    }
  }, []);

  const stopWatch = useCallback(() => {
    const w = watchRef.current;
    watchRef.current = null;
    if (w?.kind === 'web') navigator.geolocation.clearWatch(w.id);
    if (w?.kind === 'native') w.id.then((id) => BackgroundGeolocation.removeWatcher({ id })).catch(() => undefined);
    setSignal('off');
  }, []);

  /**
   * Liga o GPS. background=true (durante a corrida) no app Android inicia o serviço em primeiro
   * plano com notificação, que mantém a localização ativa com a tela desligada.
   */
  const startWatch = useCallback(
    (background = false) => {
      const cur = watchRef.current;
      if (isNative) {
        if (cur?.kind === 'native' && (cur.background || !background)) return;
        if (cur) stopWatch();
        setSignal((s) => (s === 'good' || s === 'weak' ? s : 'searching'));
        const id = BackgroundGeolocation.addWatcher(
          {
            backgroundTitle: 'QUIRINO FIT — corrida em andamento',
            backgroundMessage: background ? 'GPS ativo. Toque para abrir o app.' : undefined,
            requestPermissions: true,
            stale: false,
            distanceFilter: 0,
          },
          (loc, err) => {
            if (err) {
              if (err.code === 'NOT_AUTHORIZED') {
                setSignal('denied');
                setError('Permissão de localização negada. Abra as configurações do app e permita a localização.');
              } else setSignal('lost');
              return;
            }
            if (!loc) return;
            onPosition({
              timestamp: loc.time ?? Date.now(),
              coords: { latitude: loc.latitude, longitude: loc.longitude, accuracy: loc.accuracy, speed: loc.speed },
            } as unknown as GeolocationPosition);
          }
        );
        watchRef.current = { kind: 'native', id, background };
        return;
      }
      if (!('geolocation' in navigator)) {
        setSignal('unsupported');
        setError('Este navegador não oferece acesso ao GPS.');
        return;
      }
      if (cur) return;
      setSignal((s) => (s === 'good' || s === 'weak' ? s : 'searching'));
      watchRef.current = {
        kind: 'web',
        id: navigator.geolocation.watchPosition(onPosition, onError, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }),
      };
    },
    [onError, onPosition, stopWatch]
  );

  // ---------- Recuperação de corrida interrompida ----------
  useEffect(() => {
    getActiveRun()
      .then((r) => {
        if (!r) return;
        if (r.segmentStart !== null) {
          // fecha o segmento no último salvamento conhecido
          r.accumulatedMs += Math.max(0, r.lastSavedAt - r.segmentStart);
          r.segmentStart = null;
        }
        r.seg += 1;
        filterRef.current = { last: r.points[r.points.length - 1] ?? null, seg: r.seg, jumpStreak: 0 };
        announcedKmRef.current = Math.floor(r.distanceM / 1000);
        commit(r);
        setStat('paused');
        setRecovered(true);
        saveActiveRun(r);
      })
      .catch(console.error);
  }, [commit]);

  // ---------- Relógio de interface ----------
  useEffect(() => {
    if (status === 'idle') return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (statusRef.current === 'running') {
        if (lastFixAtRef.current && t - lastFixAtRef.current > LOST_AFTER_MS) setSignal('lost');
        persist();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [status, persist]);

  // ---------- Segundo plano ----------
  useEffect(() => {
    const onVis = () => {
      if (statusRef.current === 'idle') return;
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        fixesHiddenRef.current = 0;
        persist(true);
      } else {
        const hiddenAt = hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (statusRef.current === 'running') requestWake();
        if (hiddenAt && statusRef.current === 'running') {
          const gap = Date.now() - hiddenAt;
          if (gap > 20000 && fixesHiddenRef.current < Math.max(1, gap / 10000)) {
            setBgNotice(
              `O sistema limitou o GPS por cerca de ${clock(gap / 1000)} enquanto o app esteve em segundo plano ou com a tela desligada. O tempo continuou contando, mas o trajeto desse intervalo pode ter ficado incompleto (será ligado em linha reta). Para maior precisão, mantenha o app aberto e a tela ativa.`
            );
          }
        }
      }
    };
    const onHide = () => persist(true);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', onHide);
    };
  }, [persist, requestWake]);

  // ---------- Ações ----------
  const start = useCallback(() => {
    if (runRef.current) return;
    const t = Date.now();
    const r: ActiveRun = { id: uid(), startedAt: t, accumulatedMs: 0, segmentStart: t, points: [], distanceM: 0, seg: 0, lastSavedAt: t };
    filterRef.current = { last: null, seg: 0, jumpStreak: 0 };
    announcedKmRef.current = 0;
    setRejected(0);
    setBgNotice(null);
    setRecovered(false);
    commit(r);
    setStat('running');
    setNow(t);
    startWatch(true);
    requestWake();
    persist(true);
  }, [commit, persist, requestWake, startWatch]);

  const pause = useCallback(() => {
    const r = runRef.current;
    if (!r || statusRef.current !== 'running') return;
    const t = Date.now();
    r.accumulatedMs += Math.max(0, t - (r.segmentStart ?? t));
    r.segmentStart = null;
    r.seg += 1;
    filterRef.current = { ...filterRef.current, seg: r.seg, jumpStreak: 0 };
    commit(r);
    setStat('paused');
    persist(true);
  }, [commit, persist]);

  const resume = useCallback(() => {
    const r = runRef.current;
    if (!r || statusRef.current !== 'paused') return;
    r.segmentStart = Date.now();
    commit(r);
    setStat('running');
    setRecovered(false);
    startWatch(true);
    requestWake();
    persist(true);
  }, [commit, persist, requestWake, startWatch]);

  const reset = useCallback(async () => {
    commit(null);
    setStat('idle');
    stopWatch();
    releaseWake();
    setRecovered(false);
    setBgNotice(null);
    setRejected(0);
    await clearActiveRun();
  }, [commit, releaseWake, stopWatch]);

  const finish = useCallback(
    async (notes?: string) => {
      const r = runRef.current;
      if (!r) return null;
      const t = Date.now();
      if (r.segmentStart !== null) {
        r.accumulatedMs += Math.max(0, t - r.segmentStart);
        r.segmentStart = null;
      }
      const sec = Math.round(r.accumulatedMs / 1000);
      const distanceM = Math.round(r.distanceM);
      const speeds: number[] = [];
      for (let i = 1; i < r.points.length; i++) {
        const a = r.points[i - 1], b = r.points[i];
        if (a.seg === b.seg && b.t > a.t) speeds.push(currentSpeedKmh(r.points.slice(Math.max(0, i - 6), i + 1), b.t));
      }
      const act: Activity = {
        id: r.id,
        type: 'run',
        title: 'Corrida',
        startedAt: r.startedAt,
        endedAt: t,
        durationSec: sec,
        distanceM,
        avgSpeedKmh: avgSpeedKmh(distanceM, sec),
        paceSecPerKm: paceSecPerKm(distanceM, sec),
        maxSpeedKmh: speeds.length ? Math.max(...speeds) : 0,
        caloriesEst: estimateRunCalories(distanceM, sec, profile.weightKg),
        route: r.points,
        intensity: 'moderada',
        notes: notes?.trim() || undefined,
      };
      await saveActivity(act);
      await reset();
      return act;
    },
    [profile.weightKg, reset, saveActivity]
  );

  // ---------- Pré-aquecimento do GPS (tela de corrida aberta, antes de iniciar) ----------
  const warmUp = useCallback(() => startWatch(false), [startWatch]);
  const coolDown = useCallback(() => {
    if (statusRef.current === 'idle') stopWatch();
  }, [stopWatch]);

  const elapsedSec = elapsedMs(run, now) / 1000;
  const distanceM = run?.distanceM ?? 0;
  const value = useMemo<RunCtx>(() => {
    const live = status === 'running' ? (deviceKmh ?? currentSpeedKmh(run?.points ?? [], now)) : 0;
    return {
      status, run, elapsedSec, distanceM,
      currentKmh: signal === 'lost' ? 0 : live,
      avgKmh: avgSpeedKmh(distanceM, elapsedSec),
      paceSecKm: paceSecPerKm(distanceM, elapsedSec),
      calories: estimateRunCalories(distanceM, elapsedSec, profile.weightKg),
      signal, lastFix, error, recovered, bgNotice, wakeLock, rejected,
      warmUp, coolDown, start, pause, resume, finish,
      discard: reset,
      dismissBgNotice: () => setBgNotice(null),
      dismissRecovered: () => setRecovered(false),
    };
  }, [status, run, elapsedSec, distanceM, deviceKmh, now, signal, profile.weightKg, lastFix, error, recovered, bgNotice, wakeLock, rejected, warmUp, coolDown, start, pause, resume, finish, reset]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRun() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useRun fora do provider');
  return v;
}
