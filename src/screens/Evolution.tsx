import { useMemo, useState } from 'react';
import { TrendingUp, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { useStore } from '../store';
import { Card, Empty, PageHeader, SectionTitle, Segmented, Stat, cx, inputCls } from '../components/ui';
import { BarChart, LineChart } from '../components/Charts';
import { inRange, monthlyBuckets, runRecords, totals, weeklyBuckets } from '../lib/stats';
import { addDays, startOfWeek } from '../lib/dates';
import { dayMonth, duration, km, num, pace } from '../lib/format';
import type { Activity } from '../lib/types';

type TypeFilter = 'all' | Activity['type'];

export function Evolution() {
  const { activities } = useStore();
  const [range, setRange] = useState<'semana' | 'mes'>('semana');
  const [metric, setMetric] = useState<'dist' | 'tempo' | 'qtd'>('dist');
  const [typeF, setTypeF] = useState<TypeFilter>('all');
  const rec = useMemo(() => runRecords(activities), [activities]);
  const all = useMemo(() => totals(activities), [activities]);
  const filtered = useMemo(() => (typeF === 'all' ? activities : activities.filter((a) => a.type === typeF)), [activities, typeF]);
  const buckets = useMemo(() => (range === 'semana' ? weeklyBuckets(filtered, 10) : monthlyBuckets(filtered, 6)), [filtered, range]);

  const weeks = useMemo(() => {
    const s = startOfWeek(new Date());
    return Array.from({ length: 12 }, (_, i) => addDays(s, -7 * i));
  }, []);
  const [wa, setWa] = useState(0);
  const [wb, setWb] = useState(1);

  const paceSeries = useMemo(
    () =>
      activities
        .filter((a) => a.type === 'run' && (a.distanceM ?? 0) >= 200 && a.paceSecPerKm)
        .slice(0, 12)
        .reverse()
        .map((a) => ({ label: dayMonth(a.startedAt), value: a.paceSecPerKm!, display: `${pace(a.paceSecPerKm!)} /km · ${km(a.distanceM ?? 0)} km` })),
    [activities]
  );

  if (!activities.length) {
    return (
      <div>
        <PageHeader title="Evolução" subtitle="Seu progresso, com dados reais" />
        <Empty icon={<TrendingUp size={20} />} title="Ainda sem dados" text="Os indicadores e gráficos são calculados a partir das atividades que você concluir. Faça uma corrida, um treino ou uma sessão de futebol para começar." />
      </div>
    );
  }

  const chartData = buckets.map((b) => ({
    label: b.label,
    value: metric === 'dist' ? b.distanceM : metric === 'tempo' ? b.durationSec : b.count,
    display: metric === 'dist' ? `${km(b.distanceM)} km` : metric === 'tempo' ? duration(b.durationSec) : `${b.count} atividade${b.count === 1 ? '' : 's'}`,
  }));

  const weekStats = (start: Date) => {
    const list = inRange(activities, start, addDays(start, 7));
    const t = totals(list);
    const runs = list.filter((a) => a.type === 'run');
    const rd = runs.reduce((s, a) => s + (a.distanceM ?? 0), 0);
    const rt = runs.reduce((s, a) => s + a.durationSec, 0);
    return { ...t, runPace: rd >= 10 ? rt / (rd / 1000) : 0 };
  };
  const A = weekStats(weeks[wa]);
  const B = weekStats(weeks[wb]);
  const weekLabel = (d: Date, i: number) => (i === 0 ? 'Esta semana' : i === 1 ? 'Semana passada' : `Semana de ${dayMonth(d)}`);

  return (
    <div>
      <PageHeader title="Evolução" subtitle="Seu progresso, com dados reais" />

      <SectionTitle>Corrida</SectionTitle>
      <Card className="grid grid-cols-2 gap-x-4 gap-y-5 p-4">
        <Stat label="Km percorridos" value={km(rec.totalDistanceM, 1)} unit="km" />
        <Stat label="Tempo correndo" value={duration(rec.totalDurationSec)} />
        <Stat label="Melhor distância" value={km(rec.bestDistanceM)} unit="km" />
        <Stat label="Melhor ritmo médio" value={pace(rec.bestPaceSecPerKm)} unit="min/km" />
        <Stat label="Velocidade média" value={num(rec.avgSpeedKmh, 1)} unit="km/h" />
        <Stat label="Corridas" value={rec.runs} />
      </Card>
      {rec.bestPaceSecPerKm === 0 && rec.runs > 0 && <p className="mt-2 text-xs text-muted">O melhor ritmo considera corridas a partir de 1 km.</p>}

      <SectionTitle>Treinos concluídos</SectionTitle>
      <Card className="grid grid-cols-3 gap-3 p-4">
        <Stat label="Físicos" value={all.workouts} />
        <Stat label="Futebol" value={all.football} />
        <Stat label="Tempo total" value={duration(all.durationSec)} />
      </Card>

      <SectionTitle>Histórico por {range === 'semana' ? 'semana' : 'mês'}</SectionTitle>
      <Card className="p-4">
        <div className="mb-3 grid grid-cols-2 gap-2">
          <Segmented value={range} onChange={setRange} options={[{ value: 'semana', label: 'Semanas' }, { value: 'mes', label: 'Meses' }]} />
          <Segmented value={metric} onChange={setMetric} options={[{ value: 'dist', label: 'km' }, { value: 'tempo', label: 'Tempo' }, { value: 'qtd', label: 'Qtd' }]} />
        </div>
        <div className="mb-4">
          <Segmented value={typeF} onChange={setTypeF} options={[{ value: 'all', label: 'Tudo' }, { value: 'run', label: 'Corrida' }, { value: 'workout', label: 'Físico' }, { value: 'football', label: 'Futebol' }]} />
        </div>
        <BarChart data={chartData} height={150} />
      </Card>

      {paceSeries.length >= 2 && (
        <>
          <SectionTitle>Ritmo nas últimas corridas</SectionTitle>
          <Card className="p-4">
            <LineChart data={paceSeries} invert />
            <p className="mt-2 text-xs text-muted">Linha mais alta = ritmo mais rápido.</p>
          </Card>
        </>
      )}

      <SectionTitle>Comparar semanas</SectionTitle>
      <Card className="p-4">
        <div className="grid grid-cols-2 gap-2">
          <select aria-label="Semana A" className={inputCls} value={wa} onChange={(e) => setWa(Number(e.target.value))}>
            {weeks.map((w, i) => <option key={i} value={i}>{weekLabel(w, i)}</option>)}
          </select>
          <select aria-label="Semana B" className={inputCls} value={wb} onChange={(e) => setWb(Number(e.target.value))}>
            {weeks.map((w, i) => <option key={i} value={i}>{weekLabel(w, i)}</option>)}
          </select>
        </div>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-muted">
              <th className="pb-2 font-medium" />
              <th className="pb-2 text-right font-medium">A</th>
              <th className="pb-2 text-right font-medium">B</th>
              <th className="w-10 pb-2" />
            </tr>
          </thead>
          <tbody className="tnum">
            <Row label="Distância" a={A.distanceM} b={B.distanceM} fmt={(v) => `${km(v)} km`} />
            <Row label="Tempo ativo" a={A.durationSec} b={B.durationSec} fmt={duration} />
            <Row label="Atividades" a={A.count} b={B.count} fmt={String} />
            <Row label="Corridas" a={A.runs} b={B.runs} fmt={String} />
            <Row label="Treinos físicos" a={A.workouts} b={B.workouts} fmt={String} />
            <Row label="Futebol" a={A.football} b={B.football} fmt={String} />
            <Row label="Ritmo médio" a={A.runPace} b={B.runPace} fmt={(v) => (v ? pace(v) : '--:--')} lowerIsBetter />
          </tbody>
        </table>
      </Card>
      <p className="mt-4 text-center text-xs leading-relaxed text-muted">Foque em consistência e recuperação. O app não define metas de perda de peso.</p>
    </div>
  );
}

function Row({ label, a, b, fmt, lowerIsBetter }: { label: string; a: number; b: number; fmt: (v: number) => string; lowerIsBetter?: boolean }) {
  // Ritmo zero = sem corrida na semana: não comparar.
  const skip = a === b || (lowerIsBetter && (a === 0 || b === 0));
  const improved = !skip && (lowerIsBetter ? a < b : a > b);
  return (
    <tr className="border-t border-line/70">
      <td className="py-2.5 text-muted">{label}</td>
      <td className="py-2.5 text-right font-semibold">{fmt(a)}</td>
      <td className="py-2.5 text-right text-muted">{fmt(b)}</td>
      <td className={cx('py-2.5 pl-2 text-right', improved ? 'text-green' : 'text-muted')} aria-label={skip ? 'igual' : improved ? 'melhor em A' : 'menor em A'}>
        {skip ? <Minus size={14} className="ml-auto" /> : a > b ? <ArrowUpRight size={15} className="ml-auto" /> : <ArrowDownRight size={15} className="ml-auto" />}
      </td>
    </tr>
  );
}
