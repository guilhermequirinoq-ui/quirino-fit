import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight, Plus, RefreshCw, Trash2, AlertTriangle, Moon, Play, Replace } from 'lucide-react';
import { useStore, go } from '../store';
import { useSession } from '../lib/session';
import { Button, Card, Chip, Confirm, Field, Notice, PageHeader, SectionTitle, Segmented, Sheet, cx, inputCls } from '../components/ui';
import { CATEGORIES, EXERCISES, categoryLabel, defaultExercisesFor, exerciseById, exercisesOf, type Exercise } from '../data/exercises';
import { ExerciseDetail, ExerciseThumb } from '../components/ExerciseCard';
import { WEEKDAYS, ymd } from '../lib/dates';
import { KIND_LABEL, defaultRoutine, recoveryAlerts } from '../lib/plan';
import type { Intensity, PlanKind, RoutineDay } from '../lib/types';
import { exercisesForPlanItem, toSessionItems } from '../lib/workouts';
import { kindIcon } from './Dashboard';

const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function Training() {
  const { routine, saveRoutine, dayPlan } = useStore();
  const { session, begin } = useSession();
  const [cat, setCat] = useState<string>('pernas');
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const today = ymd(new Date());
  const todayItems = dayPlan(today).items;
  const todayMain = todayItems.find((i) => i.status === 'planned' && (i.kind === 'workout' || i.kind === 'recovery'));

  const routineAlerts = useMemo(() => {
    const days = [...ORDER, 1].map((wd, i) => ({
      date: `${i}-${wd}`,
      custom: false,
      items: (routine.find((r) => r.weekday === wd)?.items ?? []).map((it, j) => ({ ...it, id: `${wd}-${j}`, status: 'planned' as const })),
    }));
    return recoveryAlerts(days).map((a) => ({ ...a, weekday: Number(a.date.split('-')[1]) }));
  }, [routine]);

  const startSession = (title: string, ids: string[], opts: { category?: string; intensity?: Intensity; planItemId?: string } = {}) => {
    if (session) return go(session.kind === 'football' ? 'futebol-sessao' : 'treino-sessao');
    begin({ kind: 'workout', title, items: toSessionItems(ids), ...opts });
    go('treino-sessao');
  };

  return (
    <div>
      <PageHeader title="Treinos" subtitle="Rotina semanal e biblioteca de exercícios" />

      <Card className="p-4">
        <div className="text-[11px] font-medium uppercase tracking-[.12em] text-muted">Treino de hoje · {WEEKDAYS[new Date().getDay()]}</div>
        {todayMain ? (
          <>
            <div className="mt-1 text-xl font-bold">{todayMain.title}</div>
            <div className="mt-0.5 text-sm text-muted">{(todayMain.categories ?? []).map(categoryLabel).join(' · ') || KIND_LABEL[todayMain.kind]}</div>
            <Button
              className="mt-4 w-full"
              icon={<Play size={16} fill="currentColor" />}
              onClick={() => startSession(todayMain.title, exercisesForPlanItem(todayMain, today, routine), { category: todayMain.categories?.join(', '), intensity: todayMain.intensity, planItemId: todayMain.id })}
            >
              {session ? 'Continuar treino em andamento' : 'Iniciar treino de hoje'}
            </Button>
          </>
        ) : (
          <div className="mt-2 flex items-start gap-3">
            <Moon size={20} className="mt-0.5 text-green" />
            <div className="text-sm leading-relaxed text-muted">
              {todayItems.length
                ? `Hoje: ${todayItems.map((i) => `${i.title}${i.status === 'done' ? ' (concluído)' : i.status === 'skipped' ? ' (pulado)' : ''}`).join(', ')}.`
                : 'Nenhum treino físico programado para hoje.'}{' '}
              Se quiser se movimentar, escolha uma categoria abaixo ou faça mobilidade leve.
            </div>
          </div>
        )}
      </Card>

      <SectionTitle action={<button onClick={() => setConfirmReset(true)} className="flex items-center gap-1 text-xs text-muted"><RefreshCw size={12} /> Padrão</button>}>
        Rotina semanal
      </SectionTitle>
      <Card className="px-4 py-1">
        {ORDER.map((wd) => {
          const r = routine.find((x) => x.weekday === wd);
          const main = r?.items[0];
          const alert = routineAlerts.find((a) => a.weekday === wd);
          return (
            <button key={wd} onClick={() => setEditing(wd)} className="flex w-full items-center gap-3 border-b border-line/70 py-3 text-left last:border-0">
              <span className="w-10 text-xs font-semibold uppercase text-muted">{WEEKDAYS[wd].slice(0, 3)}</span>
              <span className={cx('grid h-8 w-8 place-items-center rounded-lg', main?.kind === 'rest' ? 'bg-bg2 text-muted' : 'bg-green/15 text-green')}>{main ? kindIcon(main.kind) : null}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{r?.label || 'Livre'}</span>
                <span className="block text-xs text-muted">
                  {main ? KIND_LABEL[main.kind] : 'Sem atividade'}
                  {main?.intensity && main.kind !== 'rest' ? ` · ${main.intensity}` : ''}
                  {main && (main.kind === 'workout' || main.kind === 'recovery') ? ` · ${r?.exerciseIds.length ?? 0} exercícios` : ''}
                </span>
              </span>
              {alert && <AlertTriangle size={16} className="text-warn" aria-label={alert.message} />}
              <ChevronRight size={16} className="text-line" />
            </button>
          );
        })}
      </Card>
      {routineAlerts.length > 0 && (
        <div className="mt-2 space-y-2">
          {routineAlerts.map((a, i) => (
            <Notice key={i} tone="warn" icon={<AlertTriangle size={15} />}>
              <b>{WEEKDAYS[a.weekday]}:</b> {a.message}
            </Notice>
          ))}
        </div>
      )}
      <p className="mt-2 text-xs text-muted">Toque em um dia para editar, trocar exercícios ou mover para outro dia. As mudanças valem para os dias ainda não ajustados no planejamento.</p>

      <SectionTitle>Treinar por categoria</SectionTitle>
      <div className="scroll-hide -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {CATEGORIES.map((c) => (
          <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</Chip>
        ))}
      </div>
      <Card className="mt-3 px-4 py-1">
        {exercisesOf(cat).map((e) => <ExerciseThumb key={e.id} e={e} onClick={() => setDetail(e)} right={<ChevronRight size={16} className="text-line" />} />)}
      </Card>
      <Button
        variant="secondary"
        className="mt-3 w-full"
        icon={<Play size={15} />}
        onClick={() => startSession(categoryLabel(cat), defaultExercisesFor([cat], 4), { category: categoryLabel(cat), intensity: cat === 'mobilidade' ? 'leve' : 'moderada' })}
      >
        Treino rápido de {categoryLabel(cat).toLowerCase()}
      </Button>

      <Sheet open={!!detail} onClose={() => setDetail(null)} title={detail?.name ?? ''}>
        {detail && <ExerciseDetail e={detail} />}
      </Sheet>

      {editing !== null && (
        <RoutineEditor
          weekday={editing}
          routine={routine}
          onClose={() => setEditing(null)}
          onSave={async (r) => {
            await saveRoutine(r);
            setEditing(null);
          }}
        />
      )}
      <Confirm open={confirmReset} onClose={() => setConfirmReset(false)} title="Restaurar rotina padrão?" text="A rotina semanal volta ao modelo sugerido. Seu histórico e os dias já ajustados no planejamento não são alterados." confirmLabel="Restaurar" onConfirm={() => saveRoutine(defaultRoutine())} />
    </div>
  );
}

const KINDS: { value: PlanKind; label: string }[] = [
  { value: 'workout', label: 'Treino' },
  { value: 'run', label: 'Corrida' },
  { value: 'football', label: 'Futebol' },
  { value: 'recovery', label: 'Recup.' },
  { value: 'rest', label: 'Descanso' },
];

function RoutineEditor({ weekday, routine, onClose, onSave }: { weekday: number; routine: RoutineDay[]; onClose: () => void; onSave: (r: RoutineDay[]) => void }) {
  const original = routine.find((r) => r.weekday === weekday) ?? { weekday, label: '', items: [], exerciseIds: [] };
  const main = original.items[0];
  const [label, setLabel] = useState(original.label);
  const [kind, setKind] = useState<PlanKind>(main?.kind ?? 'rest');
  const [intensity, setIntensity] = useState<Intensity>(main?.intensity ?? 'moderada');
  const [cats, setCats] = useState<string[]>(main?.categories ?? []);
  const [ids, setIds] = useState<string[]>(original.exerciseIds);
  const [picker, setPicker] = useState<{ replace?: number } | null>(null);
  const [swapWith, setSwapWith] = useState<number | ''>('');
  const usesExercises = kind === 'workout' || kind === 'recovery';

  const toggleCat = (c: string) => {
    const next = cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c];
    setCats(next);
    // adiciona exercícios padrão da nova categoria e remove os de categorias retiradas
    if (!cats.includes(c)) setIds((cur) => [...cur, ...defaultExercisesFor([c]).filter((id) => !cur.includes(id))]);
    else setIds((cur) => cur.filter((id) => exerciseById(id)?.category !== c));
  };
  const move = (i: number, d: number) => setIds((cur) => {
    const n = [...cur];
    const j = i + d;
    if (j < 0 || j >= n.length) return cur;
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });

  const save = () => {
    const title = label.trim() || KIND_LABEL[kind];
    const updated: RoutineDay = {
      weekday,
      label: title,
      items: [{ kind, title, intensity: kind === 'rest' ? 'leve' : intensity, categories: usesExercises ? cats : undefined }],
      exerciseIds: usesExercises ? ids : [],
    };
    let next = routine.map((r) => (r.weekday === weekday ? updated : r));
    if (!next.some((r) => r.weekday === weekday)) next.push(updated);
    if (swapWith !== '') {
      const other = next.find((r) => r.weekday === swapWith)!;
      next = next.map((r) => (r.weekday === weekday ? { ...other, weekday } : r.weekday === swapWith ? { ...updated, weekday: swapWith } : r));
    }
    onSave(next);
  };

  return (
    <Sheet open onClose={onClose} title={`Editar ${WEEKDAYS[weekday]}`}>
      <Field label="Nome do dia">
        <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex.: Pernas e mobilidade" />
      </Field>
      <Field label="Tipo de atividade">
        <div className="grid grid-cols-5 gap-1.5">
          {KINDS.map((k) => (
            <button key={k.value} type="button" onClick={() => setKind(k.value)} className={cx('flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] font-medium', kind === k.value ? 'border-green bg-green/10 text-green' : 'border-line text-muted')}>
              {kindIcon(k.value, 17)}
              {k.label}
            </button>
          ))}
        </div>
      </Field>
      {kind !== 'rest' && (
        <Field label="Intensidade">
          <Segmented value={intensity} onChange={setIntensity} options={[{ value: 'leve', label: 'Leve' }, { value: 'moderada', label: 'Moderada' }, { value: 'intensa', label: 'Intensa' }]} />
        </Field>
      )}
      {usesExercises && (
        <>
          <Field label="Grupos musculares">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => <Chip key={c.id} active={cats.includes(c.id)} onClick={() => toggleCat(c.id)}>{c.label}</Chip>)}
            </div>
          </Field>
          <div className="mb-2 text-[13px] font-medium text-muted">Exercícios ({ids.length})</div>
          <div className="rounded-xl border border-line px-3">
            {ids.length === 0 && <p className="py-4 text-center text-sm text-muted">Nenhum exercício. Adicione abaixo.</p>}
            {ids.map((id, i) => {
              const e = exerciseById(id);
              if (!e) return null;
              return (
                <ExerciseThumb
                  key={id + i}
                  e={e}
                  right={
                    <div className="flex shrink-0 gap-0.5">
                      <IconBtn label="Subir" onClick={() => move(i, -1)}><ArrowUp size={15} /></IconBtn>
                      <IconBtn label="Descer" onClick={() => move(i, 1)}><ArrowDown size={15} /></IconBtn>
                      <IconBtn label="Trocar" onClick={() => setPicker({ replace: i })}><Replace size={15} /></IconBtn>
                      <IconBtn label="Remover" onClick={() => setIds(ids.filter((_, j) => j !== i))}><Trash2 size={15} /></IconBtn>
                    </div>
                  }
                />
              );
            })}
          </div>
          <Button variant="secondary" size="sm" className="mt-2 w-full" icon={<Plus size={15} />} onClick={() => setPicker({})}>Adicionar exercício</Button>
        </>
      )}
      <Field label="Trocar este dia com" hint="Move toda a programação deste dia para outro dia da semana, e vice-versa.">
        <select className={inputCls} value={swapWith} onChange={(e) => setSwapWith(e.target.value === '' ? '' : Number(e.target.value))}>
          <option value="">Não trocar</option>
          {ORDER.filter((d) => d !== weekday).map((d) => (
            <option key={d} value={d}>{WEEKDAYS[d]} — {routine.find((r) => r.weekday === d)?.label}</option>
          ))}
        </select>
      </Field>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button onClick={save}>Salvar</Button>
      </div>

      {picker && (
        <ExercisePicker
          categories={cats}
          exclude={ids}
          replaceCategory={picker.replace !== undefined ? exerciseById(ids[picker.replace])?.category : undefined}
          onClose={() => setPicker(null)}
          onPick={(id) => {
            if (picker.replace !== undefined) setIds(ids.map((x, j) => (j === picker.replace ? id : x)));
            else setIds([...ids, id]);
            setPicker(null);
          }}
        />
      )}
    </Sheet>
  );
}

function IconBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-bg hover:text-white">
      {children}
    </button>
  );
}

export function ExercisePicker({ categories, exclude, replaceCategory, onPick, onClose }: { categories: string[]; exclude: string[]; replaceCategory?: string; onPick: (id: string) => void; onClose: () => void }) {
  const [cat, setCat] = useState<string>(replaceCategory ?? categories[0] ?? 'pernas');
  const list = EXERCISES.filter((e) => e.category === cat && !exclude.includes(e.id));
  return (
    <Sheet open onClose={onClose} title={replaceCategory ? 'Trocar exercício' : 'Adicionar exercício'}>
      <div className="scroll-hide -mx-5 mb-3 flex gap-2 overflow-x-auto px-5">
        {CATEGORIES.map((c) => <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</Chip>)}
      </div>
      {list.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Todos os exercícios desta categoria já estão no treino.</p>
      ) : (
        list.map((e) => <ExerciseThumb key={e.id} e={e} onClick={() => onPick(e.id)} right={<Plus size={16} className="text-green" />} />)
      )}
    </Sheet>
  );
}
