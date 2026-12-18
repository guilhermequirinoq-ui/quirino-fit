/** Cálculos de GPS: Haversine, filtros de leitura, ritmo e velocidade. */
import type { RoutePoint } from './types';

const R = 6371008.8; // raio médio da Terra (m)
const toRad = (d: number) => (d * Math.PI) / 180;

/** Distância em metros entre dois pontos pela fórmula de Haversine. */
export function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Soma a distância da rota, apenas dentro de cada segmento (pausas não contam). */
export function routeDistance(points: RoutePoint[]): number {
  let d = 0;
  for (let i = 1; i < points.length; i++) {
    if (points[i].seg === points[i - 1].seg) d += haversine(points[i - 1], points[i]);
  }
  return d;
}

export interface FilterConfig {
  /** precisão máxima aceita (m) */
  maxAccuracy: number;
  /** velocidade máxima plausível (m/s) — acima disso é salto de GPS */
  maxSpeed: number;
  /** leituras consecutivas "saltadas" antes de aceitar nova posição como novo segmento */
  jumpResetCount: number;
}

export const DEFAULT_FILTER: FilterConfig = { maxAccuracy: 25, maxSpeed: 11, jumpResetCount: 4 };

export type FilterResult =
  | { kind: 'accept'; point: RoutePoint; addedM: number }
  | { kind: 'new-segment'; point: RoutePoint }
  | { kind: 'reject'; reason: 'imprecisa' | 'duplicada' | 'salto' | 'parado' };

export interface FilterState {
  last: RoutePoint | null;
  seg: number;
  jumpStreak: number;
}

/**
 * Decide se uma leitura de GPS entra na rota.
 * - descarta leituras com precisão ruim;
 * - descarta saltos impossíveis (velocidade implícita acima do limite);
 * - ignora tremulação parada (deslocamento menor que o ruído esperado);
 * - após vários saltos seguidos (ex.: sinal recuperado longe), inicia novo segmento sem somar distância.
 */
export function filterReading(
  state: FilterState,
  reading: { lat: number; lng: number; t: number; acc: number },
  cfg: FilterConfig = DEFAULT_FILTER
): FilterResult {
  if (!Number.isFinite(reading.lat) || !Number.isFinite(reading.lng)) return { kind: 'reject', reason: 'imprecisa' };
  if (reading.acc > cfg.maxAccuracy) return { kind: 'reject', reason: 'imprecisa' };
  const point: RoutePoint = { ...reading, seg: state.seg };
  const last = state.last;
  if (!last || last.seg !== state.seg) return { kind: 'new-segment', point };
  const dt = (reading.t - last.t) / 1000;
  if (dt <= 0) return { kind: 'reject', reason: 'duplicada' };
  const d = haversine(last, reading);
  if (d / dt > cfg.maxSpeed) {
    if (state.jumpStreak + 1 >= cfg.jumpResetCount) return { kind: 'new-segment', point: { ...point, seg: state.seg + 1 } };
    return { kind: 'reject', reason: 'salto' };
  }
  // Ruído: movimento menor que a incerteza combinada das leituras.
  const noise = Math.max(3, Math.min(15, (reading.acc + last.acc) * 0.35));
  if (d < noise) return { kind: 'reject', reason: 'parado' };
  return { kind: 'accept', point, addedM: d };
}

/** Velocidade atual aproximada (km/h) usando a janela recente da rota. */
export function currentSpeedKmh(points: RoutePoint[], now: number, windowMs = 12000): number {
  if (points.length < 2) return 0;
  const last = points[points.length - 1];
  if (now - last.t > windowMs) return 0; // parado ou sem sinal
  let d = 0;
  let i = points.length - 1;
  while (i > 0 && last.t - points[i - 1].t <= windowMs && points[i - 1].seg === last.seg) {
    d += haversine(points[i - 1], points[i]);
    i--;
  }
  const dt = (last.t - points[i].t) / 1000;
  if (dt < 2) return 0;
  return (d / dt) * 3.6;
}

export const avgSpeedKmh = (distanceM: number, seconds: number) => (seconds > 0 ? (distanceM / seconds) * 3.6 : 0);
/** Ritmo em segundos por km. */
export const paceSecPerKm = (distanceM: number, seconds: number) => (distanceM >= 10 ? seconds / (distanceM / 1000) : 0);

/**
 * Estimativa de calorias para corrida/caminhada.
 * Aproximação clássica: ~1,0 kcal/kg/km correndo e ~0,5 kcal/kg/km caminhando.
 * É uma ESTIMATIVA, não uma medida.
 */
export function estimateRunCalories(distanceM: number, seconds: number, weightKg?: number): number {
  const w = weightKg && weightKg > 25 ? weightKg : 70;
  const km = distanceM / 1000;
  const v = avgSpeedKmh(distanceM, seconds);
  const factor = v >= 7 ? 1.0 : v >= 5 ? 0.75 : 0.5;
  return Math.round(w * km * factor);
}

/** Estimativa por MET para treinos sem distância. kcal = MET × kg × horas. */
export function estimateMetCalories(met: number, seconds: number, weightKg?: number): number {
  const w = weightKg && weightKg > 25 ? weightKg : 70;
  return Math.round(met * w * (seconds / 3600));
}

/** Limites (bounding box) de uma rota. */
export function routeBounds(points: { lat: number; lng: number }[]) {
  let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
  for (const p of points) {
    minLat = Math.min(minLat, p.lat); maxLat = Math.max(maxLat, p.lat);
    minLng = Math.min(minLng, p.lng); maxLng = Math.max(maxLng, p.lng);
  }
  return { minLat, maxLat, minLng, maxLng };
}
