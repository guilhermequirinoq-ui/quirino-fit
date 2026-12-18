import { describe, expect, it } from 'vitest';
import { haversine, filterReading, routeDistance, currentSpeedKmh, paceSecPerKm, avgSpeedKmh, estimateRunCalories, DEFAULT_FILTER, type FilterState } from '../src/lib/geo';
import type { RoutePoint } from '../src/lib/types';
import { pace, clock, km } from '../src/lib/format';

describe('haversine', () => {
  it('1 grau de latitude ≈ 111,2 km', () => {
    expect(haversine({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111195, -1);
  });
  it('distância conhecida São Paulo (Sé) → Rio (Centro) ≈ 361 km', () => {
    const d = haversine({ lat: -23.5505, lng: -46.6333 }, { lat: -22.9068, lng: -43.1729 });
    expect(d / 1000).toBeGreaterThan(355);
    expect(d / 1000).toBeLessThan(365);
  });
  it('mesmo ponto = 0', () => {
    expect(haversine({ lat: -23.5, lng: -46.6 }, { lat: -23.5, lng: -46.6 })).toBe(0);
  });
});

/** Gera leituras andando para o norte a v m/s, 1 leitura/s. */
function walk(n: number, v: number, start = { lat: -23.55, lng: -46.63 }, t0 = 1_000_000) {
  const dLat = v / 111195;
  return Array.from({ length: n }, (_, i) => ({ lat: start.lat + dLat * i, lng: start.lng, t: t0 + i * 1000, acc: 5 }));
}

function run(readings: { lat: number; lng: number; t: number; acc: number }[]) {
  const st: FilterState = { last: null, seg: 0, jumpStreak: 0 };
  const pts: RoutePoint[] = [];
  let dist = 0;
  for (const r of readings) {
    const res = filterReading(st, r, DEFAULT_FILTER);
    if (res.kind === 'accept') { pts.push(res.point); dist += res.addedM; st.last = res.point; st.jumpStreak = 0; }
    else if (res.kind === 'new-segment') { pts.push(res.point); st.last = res.point; st.seg = res.point.seg; st.jumpStreak = 0; }
    else if (res.reason === 'salto') st.jumpStreak++;
  }
  return { pts, dist, st };
}

describe('filtro de GPS', () => {
  it('soma a distância de uma corrida a 3 m/s (≈ 297 m em 100 s)', () => {
    const { dist, pts } = run(walk(100, 3));
    expect(dist).toBeGreaterThan(285);
    expect(dist).toBeLessThan(300);
    expect(routeDistance(pts)).toBeCloseTo(dist, 3);
  });
  it('descarta leituras com baixa precisão', () => {
    const st: FilterState = { last: null, seg: 0, jumpStreak: 0 };
    expect(filterReading(st, { lat: 0, lng: 0, t: 1, acc: 80 })).toEqual({ kind: 'reject', reason: 'imprecisa' });
  });
  it('descarta salto impossível (500 m em 1 s)', () => {
    const r = walk(10, 3);
    r.splice(5, 0, { lat: r[4].lat + 0.0045, lng: r[4].lng, t: r[4].t + 500, acc: 5 });
    const { dist } = run(r);
    expect(dist).toBeLessThan(40);
  });
  it('ignora tremulação parado', () => {
    const base = { lat: -23.55, lng: -46.63 };
    const r = Array.from({ length: 60 }, (_, i) => ({ lat: base.lat + (i % 2 ? 0.00001 : -0.00001), lng: base.lng, t: i * 1000, acc: 8 }));
    expect(run(r).dist).toBe(0);
  });
  it('após sinal recuperado longe, abre novo segmento sem somar o salto', () => {
    const a = walk(20, 3);
    const b = walk(20, 3, { lat: -23.56, lng: -46.65 }, a[19].t + 2000);
    const { dist, st } = run([...a, ...b]);
    expect(st.seg).toBe(1);
    expect(dist).toBeLessThan(130);
  });
  it('velocidade atual na janela recente', () => {
    const { pts } = run(walk(30, 3));
    expect(currentSpeedKmh(pts, pts[pts.length - 1].t)).toBeCloseTo(10.8, 0);
    expect(currentSpeedKmh(pts, pts[pts.length - 1].t + 60000)).toBe(0);
  });
});

describe('ritmo, velocidade e formatação', () => {
  it('2,20 km em 14:35 → 9,05 km/h e 6:38 min/km', () => {
    const s = 14 * 60 + 35;
    expect(avgSpeedKmh(2200, s)).toBeCloseTo(9.05, 2);
    expect(pace(paceSecPerKm(2200, s))).toBe('6:38');
    expect(clock(s)).toBe('14:35');
    expect(km(2200)).toBe('2,20');
  });
  it('calorias são estimativa positiva', () => {
    expect(estimateRunCalories(5000, 1800, 70)).toBe(350);
    expect(estimateRunCalories(5000, 1800)).toBe(350);
  });
});
