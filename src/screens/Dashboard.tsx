import { useMemo, useState } from 'react';
import { Download, Play, Dumbbell, Flame, CalendarDays, ChevronRight, History, Footprints, Trophy, Moon, Leaf, CalendarClock, Plus } from 'lucide-react';
import { useStore, go } from '../store';
import { Button, Card, Empty, SectionTitle, Segmented, Stat, cx, inputCls } from '../components/ui';
import { BarChart } from '../components/Charts';
import { ActivityRow } from '../components/ActivityRow';
import { activeDaysOfWeek, activeStreak, monthlyBuckets, totals, weekActivities, weeklyBuckets } from '../lib/stats';
import { addDays, startOfWeek, WEEKDAYS_SHORT, ymd, parseYmd, WEEKDAYS } from '../lib/dates';
import { capitalize, dateLong, duration, km, num } from '../lib/format';
import { useRun } from '../lib/runTracker';
import { useSession } from '../lib/session';
import { KIND_LABEL } from '../lib/plan';
import type { PlanItem, PlanKind } from '../lib/types';
import { exercisesForPlanItem, toSessionItems } from '../lib/workouts';

export const kindIcon = (k: PlanKind, size = 16) =>
  k === 'run' ? <Footprints size={size} /> : k === 'football' ? <Trophy size={size} /> : k === 'rest' ? <Moon size={size} /> : k === 'recovery' ? <Leaf size={size} /> : k === 'appointment' ? <CalendarClock size={size} /> : <Dumbbell size={size} />;

function greeting(h: number) {
  return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export function Dashboard() {
  const { activities, profile, saveProfile, dayPlan, routine, settings } = useStore();
  const run = useRun();
  const { session, begin } = useSession();
  const now = new Date();
  const [range, setRange] = useState<'semana' | 'mes'>('semana');
  const [metric, setMetric] = useState<'dist' | 'tempo' | 'qtd'>('tempo');
  const [nameDraft, setNameDraft] = useState('');

  const week = useMemo(() => totals(weekActivities(activities, now)), [activities]); // eslint-disable-line
  const activeDays = useMemo(() => activeDaysOfWeek(activities, now), [activities]); // eslint-disable-line
  const streak = useMemo(() => activeStreak(activities, dayPlan, now), [activities, dayPlan]); // eslint-disable-line
  const buckets = useMemo(() => (range === 'semana' ? weeklyBuckets(activities, 8, now) : monthlyBuckets(activities, 6, now)), [activities, range]); // eslint-disable-line
  const weekStart = startOfWeek(now);
  const todayKey = ymd(now);

  // próximo treino programado (hoje ou nos próximos 14 dias)
  const next = useMemo(() => {
    for (let i = 0; i < 14; i++) {
      const date = ymd(addDays(now, i));
      const it = dayPlan(date).items.find((x) => x.status === 'planned' && x.kind !== 'rest' && x.kind !== 'appointment');
      if (it) return { date, item: it, offset: i };
    }
    return null;
  }, [dayPlan]); // eslint-disable-line

  const todayTraining = dayPlan(todayKey).items.find((x) => x.status === 'planned' && (x.kind === 'workout' || x.kind === 'recovery'));

  const startTraining = (item?: PlanItem) => {
    if (session) return go(session.kind === 'football' ? 'futebol-sessao' : 'treino-sessao');
    if (!item) return go('treinos');
    if (item.kind === 'run') return go('corrida');
    if (item.kind === 'football') return go('futebol');
    begin({
      kind: 'workout', title: item.title, category: item.categories?.join(', '), intensity: item.intensity, planItemId: item.id,
      items: toSessionItems(exercisesForPlanItem(item, todayKey, routine)),
    });
    go('treino-sessao');
  };

  const chartData = buckets.map((b) => ({
    label: b.label,
    value: metric === 'dist' ? b.distanceM : metric === 'tempo' ? b.durationSec : b.count,
    display: metric === 'dist' ? `${km(b.distanceM)} km` : metric === 'tempo' ? duration(b.durationSec) : `${b.count} atividade${b.count === 1 ? '' : 's'}`,
  }));
  const hasAny = activities.length > 0;

  return (
    <div className="pt-4">
      <div>
        <p className="text-[13px] text-muted">{capitalize(dateLong(now))}</p>
        <h1 className="mt-0.5 text-[26px] font-bold tracking-tight">
          {greeting(now.getHours())}{profile.name ? `, ${profile.name.split(' ')[0]}` : ''}
        </h1>
      </div>

      {!profile.name && (
        <Card className="mt-4 p-4">
          <div className="text-sm font-medium">Como você quer ser chamado?</div>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (nameDraft.trim()) saveProfile({ ...profile, name: nameDraft.trim() });
            }}
          >
            <input className={inputCls} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} placeholder="Seu nome" aria-label="Seu nome" />
            <Button type="submit" disabled={!nameDraft.trim()}>Salvar</Button>
          </form>
        </Card>
      )}

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <Button size="lg" onClick={() => go('corrida')} icon={<Play size={18} fill="currentColor" />} className="h-[76px] flex-col gap-1.5 whitespace-nowrap px-2 text-[13px] tracking-[.03em]">
          {run.status === 'idle' ? 'INICIAR CORRIDA' : 'VER CORRIDA'}
        </Button>
        <Button size="lg" variant="secondary" onClick={() => startTraining(todayTraining)} icon={<Dumbbell size={18} />} className="h-[76px] flex-col gap-1.5 whitespace-nowrap px-2 text-[13px] tracking-[.03em]">
          {session ? 'CONTINUAR' : 'INICIAR TREINO'}
        </Button>
      </div>
      <Button variant="secondary" onClick={() => go('registrar')} icon={<Plus size={18} />} className="mt-2.5 h-[52px] w-full text-[13px] tracking-[.03em]">
        REGISTRAR ATIVIDADE
      </Button>
      {todayTraining && !session && <p className="mt-2 text-xs text-muted">Treino de hoje: {todayTraining.title}</p>}

      {activities.length >= 5 && (!settings.lastBackupAt || Date.now() - settings.lastBackupAt > 14 * 86400000) && (
        <button onClick={() => go('config')} className="mt-4 flex w-full items-center gap-3 rounded-xl border border-line bg-bg2 px-3.5 py-3 text-left">
          <Download size={18} className="shrink-0 text-green" />
          <span className="flex-1 text-[13px] leading-snug text-muted">
            <b className="block text-white">{settings.lastBackupAt ? 'Faça um novo backup' : 'Faça seu primeiro backup'}</b>
            Seus dados ficam só neste celular. Exporte um backup para não perdê-los.
          </span>
          <ChevronRight size={16} className="text-muted" />
        </button>
      )}

      <SectionTitle action={<button onClick={() => go('plano')} className="flex items-center gap-1 text-xs text-green">Planejar <ChevronRight size={14} /></button>}>
        Esta semana
      </SectionTitle>
      <Card className="p-4">
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Distância" value={km(week.distanceM)} unit="km" />
          <Stat label="Tempo" value={duration(week.durationSec)} />
          <Stat label="Treinos" value={week.count} />
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(weekStart, i);
            const key = ymd(d);
            const items = dayPlan(key).items;
            const main = items[0];
            const isToday = key === todayKey;
            return (
              <button key={i} onClick={() => go(`plano/${key}`)} className={cx('flex flex-col items-center gap-1 rounded-xl py-2', isToday ? 'bg-bg2 ring-1 ring-green2' : '')} aria-label={`${WEEKDAYS[d.getDay()]} ${d.getDate()}`}>
                <span className={cx('text-[10px] font-medium uppercase', isToday ? 'text-green' : 'text-muted')}>{WEEKDAYS_SHORT[d.getDay()]}</span>
                <span className="tnum text-sm font-semibold">{d.getDate()}</span>
                <span className={cx('grid h-6 w-6 place-items-center rounded-full', activeDays[i] ? 'bg-green text-bg' : 'text-muted')}>
                  {activeDays[i] ? <Flame size={13} /> : main ? kindIcon(main.kind, 13) : <span className="h-1 w-1 rounded-full bg-line" />}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-bg2 px-3.5 py-3">
          <Flame size={20} className="text-green" />
          <div className="flex-1">
            <div className="text-sm font-semibold">{streak > 0 ? `${streak} ${streak === 1 ? 'dia ativo' : 'dias ativos'} em sequência` : 'Comece sua sequência'}</div>
            <div className="text-xs text-muted">Descansos planejados e até 2 dias de pausa não quebram a sequência.</div>
          </div>
        </div>
      </Card>

      <SectionTitle>Próximo treino</SectionTitle>
      {next ? (
        <Card className="flex items-center gap-3 p-4" onClick={() => (next.offset === 0 ? startTraining(next.item) : go(`plano/${next.date}`))}>
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-green/15 text-green">{kindIcon(next.item.kind, 20)}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{next.item.title}</div>
            <div className="text-xs text-muted">
              {next.offset === 0 ? 'Hoje' : next.offset === 1 ? 'Amanhã' : WEEKDAYS[parseYmd(next.date).getDay()]}
              {next.item.time ? ` · ${next.item.time}` : ''} · {KIND_LABEL[next.item.kind]}
            </div>
          </div>
          <ChevronRight size={18} className="text-muted" />
        </Card>
      ) : (
        <Empty icon={<CalendarDays size={20} />} title="Nada programado" text="Monte sua semana no planejamento para ver aqui o próximo treino." action={<Button size="sm" variant="secondary" onClick={() => go('plano')}>Abrir planejamento</Button>} />
      )}

      <SectionTitle>Evolução</SectionTitle>
      <Card className="p-4">
        {hasAny ? (
          <>
            <div className="mb-4 grid grid-cols-2 gap-2">
              <Segmented value={range} onChange={setRange} options={[{ value: 'semana', label: 'Semanal' }, { value: 'mes', label: 'Mensal' }]} />
              <Segmented value={metric} onChange={setMetric} options={[{ value: 'tempo', label: 'Tempo' }, { value: 'dist', label: 'km' }, { value: 'qtd', label: 'Qtd' }]} />
            </div>
            <BarChart data={chartData} />
          </>
        ) : (
          <p className="py-6 text-center text-sm text-muted">Os gráficos aparecem depois da primeira atividade registrada.</p>
        )}
      </Card>

      <SectionTitle action={hasAny && <button onClick={() => go('historico')} className="flex items-center gap-1 text-xs text-green">Ver tudo <ChevronRight size={14} /></button>}>
        Histórico recente
      </SectionTitle>
      {hasAny ? (
        <Card className="px-4 py-1">{activities.slice(0, 5).map((a) => <ActivityRow key={a.id} a={a} />)}</Card>
      ) : (
        <Empty icon={<History size={20} />} title="Nenhuma atividade ainda" text="Suas corridas, treinos e sessões de futebol aparecerão aqui assim que forem concluídos." />
      )}
      {hasAny && <p className="mt-3 text-center text-xs text-muted">{num(activities.length, 0)} atividades registradas no total</p>}
    </div>
  );
}
