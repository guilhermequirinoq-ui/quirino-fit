export type ActivityType = 'run' | 'workout' | 'football' | 'other';

/** Ponto de rota real vindo da Geolocation API. */
export interface RoutePoint {
  lat: number;
  lng: number;
  /** timestamp (ms) informado pelo GPS */
  t: number;
  /** precisão horizontal em metros */
  acc: number;
  /** índice do segmento (incrementa após cada pausa ou perda de sinal longa) */
  seg: number;
}

/** Exercício de uma atividade. Os campos numéricos vêm de registros manuais. */
export interface ActivityExercise {
  id: string;
  name: string;
  done: boolean;
  detail?: string;
  sets?: number;
  reps?: number;
  weightKg?: number;
}

export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  startedAt: number;
  endedAt: number;
  /** tempo em movimento, sem pausas (s) */
  durationSec: number;
  distanceM?: number;
  avgSpeedKmh?: number;
  paceSecPerKm?: number;
  maxSpeedKmh?: number;
  caloriesEst?: number;
  route?: RoutePoint[];
  exercises?: ActivityExercise[];
  category?: string;
  intensity?: Intensity;
  notes?: string;
  planItemId?: string;
}

export type Intensity = 'leve' | 'moderada' | 'intensa';

export type PlanKind = 'run' | 'workout' | 'football' | 'rest' | 'appointment' | 'recovery';

export interface PlanItem {
  id: string;
  kind: PlanKind;
  title: string;
  /** categoria de treino físico (pernas, core...) ou de futebol */
  categories?: string[];
  time?: string;
  note?: string;
  intensity?: Intensity;
  status: 'planned' | 'done' | 'skipped';
  activityId?: string;
}

/** Itens planejados de uma data específica (YYYY-MM-DD). */
export interface DayPlan {
  date: string;
  items: PlanItem[];
  /** true = o usuário editou essa data, não usar mais o modelo semanal */
  custom: boolean;
}

/** Modelo da rotina semanal (0 = domingo ... 6 = sábado). */
export interface RoutineDay {
  weekday: number;
  label: string;
  items: Omit<PlanItem, 'id' | 'status' | 'activityId'>[];
  /** exercícios escolhidos por categoria; se vazio, usa os padrões */
  exerciseIds: string[];
}

export interface Profile {
  name: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  goals: string[];
  preferences: string[];
  preferredTime?: string;
  footballLevel: 'iniciante' | 'intermediario' | 'avancado';
}

export interface Settings {
  keepScreenOn: boolean;
  gpsMaxAccuracyM: number;
  voiceFeedback: boolean;
  onboarded: boolean;
  lastBackupAt?: number;
}

export interface ActiveRun {
  id: string;
  startedAt: number;
  /** ms acumulados de segmentos encerrados */
  accumulatedMs: number;
  /** início do segmento atual (ms, relógio do sistema) ou null se pausado */
  segmentStart: number | null;
  points: RoutePoint[];
  distanceM: number;
  seg: number;
  lastSavedAt: number;
}

export interface FootballSessionLog {
  drillIds: string[];
  at: number;
}

export interface Backup {
  app: 'quirino-fit';
  version: number;
  exportedAt: string;
  profile: Profile | null;
  settings: Settings | null;
  activities: Activity[];
  plans: DayPlan[];
  routine: RoutineDay[] | null;
}
