/** Formatação em pt-BR. */
const nf = (d: number) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const nf2 = nf(2), nf1 = nf(1), nf0 = nf(0);

export const km = (m: number, digits = 2) => (digits === 2 ? nf2 : digits === 1 ? nf1 : nf0).format((m || 0) / 1000);
export const num = (n: number, digits = 1) => (digits === 2 ? nf2 : digits === 1 ? nf1 : nf0).format(n || 0);

/** 00:00 ou 0:00:00 */
export function clock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(ss)}` : `${p(m)}:${p(ss)}`;
}

/** Duração amigável: 1h 05min / 42min / 35s */
export function duration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}min`;
  if (m > 0) return `${m}min`;
  return `${s}s`;
}

/** Ritmo m:ss (por km). */
export function pace(secPerKm: number): string {
  if (!secPerKm || !Number.isFinite(secPerKm) || secPerKm > 3600) return '--:--';
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return s === 60 ? `${m + 1}:00` : `${m}:${String(s).padStart(2, '0')}`;
}

export const dateLong = (d: Date | number) =>
  new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
export const dateShort = (d: Date | number) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
export const dayMonth = (d: Date | number) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(d).replace('.', '');
export const time = (d: Date | number) =>
  new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(d);
export const monthName = (d: Date | number) =>
  new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(d);

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
