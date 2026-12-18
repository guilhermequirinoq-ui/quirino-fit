/** Camada de persistência local em IndexedDB (sem servidor). */
import type { Activity, ActiveRun, Backup, DayPlan, Profile, RoutineDay, Settings } from './types';

const DB_NAME = 'quirino-fit';
const DB_VERSION = 1;
export const STORES = ['activities', 'plans', 'kv'] as const;

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('activities')) {
        const s = db.createObjectStore('activities', { keyPath: 'id' });
        s.createIndex('startedAt', 'startedAt');
      }
      if (!db.objectStoreNames.contains('plans')) db.createObjectStore('plans', { keyPath: 'date' });
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

/** Usado nos testes para reiniciar a conexão. */
export function _resetDBConnection() {
  dbPromise = null;
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const s = t.objectStore(store);
        const r = fn(s);
        let result: T;
        if (r) r.onsuccess = () => (result = r.result);
        t.oncomplete = () => resolve(result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      })
  );
}

// ---------- KV ----------
export const kvGet = <T>(key: string) => tx<T | undefined>('kv', 'readonly', (s) => s.get(key) as IDBRequest<T | undefined>);
export const kvSet = (key: string, value: unknown) => tx('kv', 'readwrite', (s) => s.put(value, key)).then(() => undefined);
export const kvDel = (key: string) => tx('kv', 'readwrite', (s) => s.delete(key)).then(() => undefined);

// ---------- Atividades ----------
export async function getActivities(): Promise<Activity[]> {
  const all = await tx<Activity[]>('activities', 'readonly', (s) => s.getAll() as IDBRequest<Activity[]>);
  return (all ?? []).sort((a, b) => b.startedAt - a.startedAt);
}
export const saveActivity = (a: Activity) => tx('activities', 'readwrite', (s) => s.put(a)).then(() => undefined);
export const deleteActivity = (id: string) => tx('activities', 'readwrite', (s) => s.delete(id)).then(() => undefined);

// ---------- Planos ----------
export async function getPlans(): Promise<DayPlan[]> {
  return (await tx<DayPlan[]>('plans', 'readonly', (s) => s.getAll() as IDBRequest<DayPlan[]>)) ?? [];
}
export const savePlan = (p: DayPlan) => tx('plans', 'readwrite', (s) => s.put(p)).then(() => undefined);

// ---------- Perfil / configurações / rotina / corrida ativa ----------
export const getProfile = () => kvGet<Profile>('profile');
export const saveProfile = (p: Profile) => kvSet('profile', p);
export const getSettings = () => kvGet<Settings>('settings');
export const saveSettings = (s: Settings) => kvSet('settings', s);
export const getRoutine = () => kvGet<RoutineDay[]>('routine');
export const saveRoutine = (r: RoutineDay[]) => kvSet('routine', r);
export const getActiveRun = () => kvGet<ActiveRun>('activeRun');
export const saveActiveRun = (r: ActiveRun) => kvSet('activeRun', r);
export const clearActiveRun = () => kvDel('activeRun');

// ---------- Backup ----------
export const BACKUP_VERSION = 1;

export async function exportBackup(): Promise<Backup> {
  const [profile, settings, activities, plans, routine] = await Promise.all([
    getProfile(), getSettings(), getActivities(), getPlans(), getRoutine(),
  ]);
  return {
    app: 'quirino-fit',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    profile: profile ?? null,
    settings: settings ?? null,
    activities,
    plans,
    routine: routine ?? null,
  };
}

export function validateBackup(data: unknown): asserts data is Backup {
  const d = data as Partial<Backup>;
  if (!d || typeof d !== 'object' || d.app !== 'quirino-fit') throw new Error('Arquivo não é um backup do QUIRINO FIT.');
  if (typeof d.version !== 'number' || d.version > BACKUP_VERSION) throw new Error('Versão de backup não suportada.');
  if (!Array.isArray(d.activities) || !Array.isArray(d.plans)) throw new Error('Backup incompleto ou corrompido.');
  for (const a of d.activities) {
    if (!a || typeof a.id !== 'string' || typeof a.startedAt !== 'number' || typeof a.type !== 'string')
      throw new Error('Backup contém atividade inválida.');
  }
}

/** Importa um backup. mode=replace apaga os dados atuais; merge mantém e sobrescreve por id. */
export async function importBackup(data: unknown, mode: 'replace' | 'merge'): Promise<{ activities: number }> {
  validateBackup(data);
  if (mode === 'replace') await clearAllData();
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction(['activities', 'plans', 'kv'], 'readwrite');
    const acts = t.objectStore('activities');
    for (const a of data.activities) acts.put(a);
    const plans = t.objectStore('plans');
    for (const p of data.plans) plans.put(p);
    const kv = t.objectStore('kv');
    if (data.profile) kv.put(data.profile, 'profile');
    if (data.settings) kv.put(data.settings, 'settings');
    if (data.routine) kv.put(data.routine, 'routine');
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
  return { activities: data.activities.length };
}

export async function clearAllData() {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction(['activities', 'plans', 'kv'], 'readwrite');
    t.objectStore('activities').clear();
    t.objectStore('plans').clear();
    t.objectStore('kv').clear();
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
}

/** Pede ao navegador armazenamento persistente (evita limpeza automática). */
export async function requestPersistentStorage(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
