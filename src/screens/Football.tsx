import { useMemo, useState } from 'react';
import { Shuffle, Sparkles, Play, ChevronRight, Trophy, Clock } from 'lucide-react';
import { useStore, go } from '../store';
import { useSession } from '../lib/session';
import { Button, Card, Chip, Empty, PageHeader, SectionTitle, Segmented, Sheet } from '../components/ui';
import { DRILLS, DRILL_CATEGORIES, drillCategoryLabel, generateFootballSession, type Drill, type DrillCategory, type GeneratedDrill } from '../data/football';
import { LEVEL_LABEL, type Level } from '../data/exercises';
import { Figure } from '../components/Figure';
import { LevelBadge } from '../components/ExerciseCard';
import { ActivityRow } from '../components/ActivityRow';

const TIMES = [10, 15, 20, 30] as const;

export function Football() {
  const { activities, profile } = useStore();
  const { session, begin } = useSession();
  const [minutes, setMinutes] = useState<number>(20);
  const [type, setType] = useState<DrillCategory | 'misto'>('misto');
  const [level, setLevel] = useState<Level>(profile.footballLevel ?? 'iniciante');
  const [plan, setPlan] = useState<{ drills: GeneratedDrill[]; label: string } | null>(null);
  const [libCat, setLibCat] = useState<DrillCategory>('dominio');
  const [detail, setDetail] = useState<Drill | null>(null);

  const footballActs = useMemo(() => activities.filter((a) => a.type === 'football'), [activities]);
  const recent = useMemo(() => footballActs.slice(0, 3).map((a) => (a.exercises ?? []).map((e) => e.id)), [footballActs]);

  const generate = (opts?: { surprise?: boolean }) => {
    let m = minutes, t = type;
    if (opts?.surprise) {
      m = TIMES[Math.floor(Math.random() * TIMES.length)];
      t = Math.random() < 0.5 ? 'misto' : DRILL_CATEGORIES[Math.floor(Math.random() * DRILL_CATEGORIES.length)].id;
      setMinutes(m);
      setType(t);
    }
    const drills = generateFootballSession({ minutes: m, type: t, level, recent });
    setPlan({ drills, label: `${t === 'misto' ? 'Treino misto' : drillCategoryLabel(t)} · ${m} min` });
  };

  const start = () => {
    if (!plan) return;
    if (session) return go(session.kind === 'football' ? 'futebol-sessao' : 'treino-sessao');
    begin({
      kind: 'football',
      title: `Futebol — ${plan.label.split(' · ')[0]}`,
      category: type === 'misto' ? 'Misto' : drillCategoryLabel(type),
      intensity: level === 'avancado' ? 'intensa' : 'moderada',
      items: plan.drills.map(({ drill, minutes }) => ({ id: drill.id, name: drill.name, detail: `${minutes} min · ${drillCategoryLabel(drill.category)}`, done: false, minutes, met: drill.category === 'agilidade' || drill.category === 'conducao' ? 8 : 6 })),
    });
    go('futebol-sessao');
  };

  return (
    <div>
      <PageHeader title="Futebol" subtitle="Treino individual com bola" />

      <Card className="p-4">
        <div className="mb-1.5 text-[13px] font-medium text-muted">Tempo disponível</div>
        <Segmented value={minutes} onChange={setMinutes} options={TIMES.map((t) => ({ value: t, label: `${t} min` }))} />
        <div className="mb-1.5 mt-4 text-[13px] font-medium text-muted">Tipo de treino</div>
        <div className="flex flex-wrap gap-1.5">
          <Chip active={type === 'misto'} onClick={() => setType('misto')}>Misto</Chip>
          {DRILL_CATEGORIES.map((c) => <Chip key={c.id} active={type === c.id} onClick={() => setType(c.id)}>{c.label}</Chip>)}
        </div>
        <div className="mb-1.5 mt-4 text-[13px] font-medium text-muted">Nível</div>
        <Segmented value={level} onChange={setLevel} options={(['iniciante', 'intermediario', 'avancado'] as Level[]).map((l) => ({ value: l, label: LEVEL_LABEL[l] }))} />
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button onClick={() => generate()} icon={<Shuffle size={16} />}>Gerar treino</Button>
          <Button variant="secondary" onClick={() => generate({ surprise: true })} icon={<Sparkles size={16} />} className="tracking-wider">SURPREENDA-ME</Button>
        </div>
        {recent.length > 0 && <p className="mt-3 text-xs text-muted">O gerador evita repetir exercícios das suas últimas {recent.length} sessões.</p>}
      </Card>

      {plan && (
        <>
          <SectionTitle action={<button onClick={() => generate()} className="flex items-center gap-1 text-xs text-green"><Shuffle size={12} /> Gerar outro</button>}>
            {plan.label}
          </SectionTitle>
          <Card className="px-4 py-1">
            {plan.drills.map(({ drill, minutes }, i) => (
              <button key={drill.id} onClick={() => setDetail(drill)} className="flex w-full items-center gap-3 border-b border-line/70 py-3 text-left last:border-0">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-green/15 text-[13px] font-bold text-green">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{drill.name}</span>
                  <span className="block text-xs text-muted">{drillCategoryLabel(drill.category)} · {LEVEL_LABEL[drill.level]}</span>
                </span>
                <span className="tnum flex items-center gap-1 text-sm text-muted"><Clock size={13} />{minutes} min</span>
              </button>
            ))}
          </Card>
          <Button size="lg" className="mt-3 w-full" icon={<Play size={18} fill="currentColor" />} onClick={start}>
            {session ? 'Há um treino em andamento' : 'Iniciar treino'}
          </Button>
        </>
      )}

      <SectionTitle>Sessões recentes</SectionTitle>
      {footballActs.length ? (
        <Card className="px-4 py-1">{footballActs.slice(0, 4).map((a) => <ActivityRow key={a.id} a={a} />)}</Card>
      ) : (
        <Empty icon={<Trophy size={20} />} title="Nenhum treino de futebol ainda" text="Gere um treino acima. Ao concluir, ele entra no histórico e o gerador passa a variar os exercícios." />
      )}

      <SectionTitle>Biblioteca de exercícios</SectionTitle>
      <div className="scroll-hide -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {DRILL_CATEGORIES.map((c) => <Chip key={c.id} active={libCat === c.id} onClick={() => setLibCat(c.id)}>{c.label}</Chip>)}
      </div>
      <Card className="mt-3 px-4 py-1">
        {DRILLS.filter((d) => d.category === libCat).map((d) => (
          <button key={d.id} onClick={() => setDetail(d)} className="flex w-full items-center gap-3 border-b border-line/70 py-2.5 text-left last:border-0">
            <div className="h-12 w-14 shrink-0 rounded-lg bg-bg2 p-1"><Figure pose={d.pose} className="h-full w-full" /></div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-medium">{d.name}</div>
              <div className="text-xs text-muted">{LEVEL_LABEL[d.level]} · {d.equipment}</div>
            </div>
            <ChevronRight size={16} className="text-line" />
          </button>
        ))}
      </Card>

      <Sheet open={!!detail} onClose={() => setDetail(null)} title={detail?.name ?? ''}>
        {detail && <DrillDetail d={detail} />}
      </Sheet>
    </div>
  );
}

export function DrillDetail({ d }: { d: Drill }) {
  return (
    <div>
      <div className="rounded-xl bg-bg p-3"><Figure pose={d.pose} className="mx-auto h-40 w-full" /></div>
      <div className="mt-3 flex items-center gap-2"><LevelBadge level={d.level} /><span className="text-xs text-muted">{drillCategoryLabel(d.category)}</span></div>
      <ol className="mt-4 space-y-2">
        {d.steps.map((s, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-green/15 text-[11px] font-bold text-green">{i + 1}</span>{s}
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs text-muted">Material: {d.equipment}</p>
    </div>
  );
}
