import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, AlertTriangle, Check, SkipForward, Undo2, MoveRight, Trash2, Pencil, Play } from 'lucide-react';
import { useStore, go, back, useRoute } from '../store';
import { Button, Card, Chip, Confirm, Field, Notice, PageHeader, Sheet, cx, inputCls } from '../components/ui';
import { addDays, parseYmd, startOfWeek, uid, WEEKDAYS, ymd } from '../lib/dates';
import { capitalize, dateLong, monthName } from '../lib/format';
import { KIND_LABEL, recoveryAlerts } from '../lib/plan';
import { CATEGORIES, categoryLabel } from '../data/exercises';
import { DRILL_CATEGORIES } from '../data/football';
import type { Intensity, PlanItem, PlanKind } from '../lib/types';
import { kindIcon } from './Dashboard';
import { useSession } from '../lib/session';
import { exercisesForPlanItem, toSessionItems } from '../lib/workouts';

export function Planner() {
  const { dayPlan, savePlan, routine } = useStore();
  const { session, begin } = useSession();
  const [, params] = useRoute();
  const today = ymd(new Date());
  const [selected, setSelected] = useState<string>(params[0] && /^\d{4}-\d{2}-\d{2}$/.test(params[0]) ? params[0] : today);
  const [month, setMonth] = useState(() => {
    const d = parseYmd(selected);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [editor, setEditor] = useState<{ item?: PlanItem } | null>(null);
  const [moving, setMoving] = useState<PlanItem | null>(null);
  const [removing, setRemoving] = useState<PlanItem | null>(null);

  const gridStart = startOfWeek(month);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const days = useMemo(() => cells.map((d) => dayPlan(ymd(d))), [dayPlan, month]); // eslint-disable-line
  const alerts = useMemo(() => recoveryAlerts(days), [days]);
  const day = dayPlan(selected);
  const dayAlerts = alerts.filter((a) => a.date === selected);

  const setItems = (items: PlanItem[], date = selected) => savePlan({ date, custom: true, items });
  const patch = (id: string, p: Partial<PlanItem>) => setItems(day.items.map((it) => (it.id === id ? { ...it, ...p } : it)));

  const startItem = (it: PlanItem) => {
    if (it.kind === 'run') return go('corrida');
    if (it.kind === 'football') return go('futebol');
    if (session) return go(session.kind === 'football' ? 'futebol-sessao' : 'treino-sessao');
    begin({ kind: 'workout', title: it.title, category: it.categories?.join(', '), intensity: it.intensity, planItemId: it.id, items: toSessionItems(exercisesForPlanItem(it, selected, routine)) });
    go('treino-sessao');
  };

  return (
    <div>
      <PageHeader title="Planejamento" subtitle="Organize a semana sem obrigação de treinar todo dia" back={() => back()} />

      <Card className="p-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-bg2" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Mês anterior"><ChevronLeft size={18} /></button>
          <div className="text-[15px] font-semibold">{capitalize(monthName(month))}</div>
          <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-bg2" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Próximo mês"><ChevronRight size={18} /></button>
        </div>
        <div className="grid grid-cols-7 text-center text-[10px] font-medium uppercase text-muted">
          {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((d) => <div key={d} className="py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            const key = ymd(d);
            const inMonth = d.getMonth() === month.getMonth();
            const items = days[i].items.filter((x) => x.kind !== 'rest');
            const hasAlert = alerts.some((a) => a.date === key);
            return (
              <button
                key={key}
                onClick={() => setSelected(key)}
                className={cx('relative flex h-12 flex-col items-center justify-center rounded-lg text-sm', key === selected ? 'bg-green text-bg' : key === today ? 'bg-bg2 ring-1 ring-green2' : 'hover:bg-bg2', !inMonth && key !== selected && 'opacity-35')}
                aria-label={`${d.getDate()} ${items.map((x) => x.title).join(', ')}`}
              >
                <span className="tnum font-medium">{d.getDate()}</span>
                <span className="mt-0.5 flex h-1.5 gap-0.5">
                  {items.slice(0, 3).map((it) => (
                    <span key={it.id} className={cx('h-1.5 w-1.5 rounded-full', it.status === 'done' ? (key === selected ? 'bg-bg' : 'bg-green') : it.status === 'skipped' ? 'bg-line' : key === selected ? 'border border-bg' : 'border border-green')} />
                  ))}
                </span>
                {hasAlert && <span className={cx('absolute right-1 top-1 h-1.5 w-1.5 rounded-full', key === selected ? 'bg-bg' : 'bg-warn')} />}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] text-muted">
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full border border-green" /> planejado</span>
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-green" /> feito</span>
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-line" /> pulado</span>
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-warn" /> alerta de recuperação</span>
        </div>
      </Card>

      <div className="mb-2 mt-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">{capitalize(dateLong(parseYmd(selected)))}</h2>
          {!day.custom && day.items.length > 0 && <p className="text-xs text-muted">Seguindo a rotina de {WEEKDAYS[parseYmd(selected).getDay()].toLowerCase()}</p>}
        </div>
        <Button size="sm" icon={<Plus size={15} />} onClick={() => setEditor({})}>Adicionar</Button>
      </div>

      {dayAlerts.map((a, i) => (
        <div key={i} className="mb-2"><Notice tone="warn" icon={<AlertTriangle size={15} />}>{a.message}</Notice></div>
      ))}

      {day.items.length === 0 ? (
        <Card className="p-5 text-center text-sm text-muted">Dia livre. Adicione uma atividade, um descanso ou um compromisso.</Card>
      ) : (
        <div className="space-y-2.5">
          {day.items.map((it) => (
            <Card key={it.id} className={cx('p-4', it.status === 'skipped' && 'opacity-60')}>
              <div className="flex items-start gap-3">
                <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', it.status === 'done' ? 'bg-green text-bg' : it.kind === 'rest' || it.kind === 'appointment' ? 'bg-bg2 text-muted' : 'bg-green/15 text-green')}>
                  {it.status === 'done' ? <Check size={18} /> : kindIcon(it.kind, 18)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className={cx('font-semibold', it.status === 'skipped' && 'line-through')}>{it.title}</div>
                  <div className="text-xs text-muted">
                    {KIND_LABEL[it.kind]}
                    {it.time ? ` · ${it.time}` : ''}
                    {it.intensity && it.kind !== 'rest' && it.kind !== 'appointment' ? ` · ${it.intensity}` : ''}
                    {it.status === 'done' ? ' · concluído' : it.status === 'skipped' ? ' · pulado' : ''}
                  </div>
                  {it.categories && it.categories.length > 0 && <div className="mt-1 text-xs text-muted">{it.categories.map((c) => categoryLabel(c)).join(' · ')}</div>}
                  {it.note && <div className="mt-1.5 text-[13px] text-white/80">{it.note}</div>}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {it.status === 'planned' && selected === today && (it.kind === 'workout' || it.kind === 'recovery' || it.kind === 'run' || it.kind === 'football') && (
                  <Button size="sm" icon={<Play size={14} />} onClick={() => startItem(it)}>Iniciar</Button>
                )}
                {it.status === 'planned' && it.kind !== 'rest' && (
                  <>
                    {selected <= today && <Button size="sm" variant="secondary" icon={<Check size={14} />} onClick={() => patch(it.id, { status: 'done' })}>Feito</Button>}
                    <Button size="sm" variant="secondary" icon={<SkipForward size={14} />} onClick={() => patch(it.id, { status: 'skipped' })}>Pular</Button>
                  </>
                )}
                {it.status !== 'planned' && !it.activityId && <Button size="sm" variant="secondary" icon={<Undo2 size={14} />} onClick={() => patch(it.id, { status: 'planned' })}>Desfazer</Button>}
                {it.activityId && <Button size="sm" variant="secondary" onClick={() => go(`historico/${it.activityId}`)}>Ver atividade</Button>}
                {it.status === 'planned' && <Button size="sm" variant="ghost" icon={<MoveRight size={14} />} onClick={() => setMoving(it)}>Mover</Button>}
                <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setEditor({ item: it })} aria-label="Editar" />
                {!it.activityId && <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={() => setRemoving(it)} aria-label="Remover" />}
              </div>
            </Card>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs leading-relaxed text-muted">Pular um treino mantém o registro no calendário. Dias sem treino não contam contra você — descanso faz parte da evolução.</p>

      {editor && (
        <ItemEditor
          item={editor.item}
          onClose={() => setEditor(null)}
          onSave={(it) => {
            const exists = day.items.some((x) => x.id === it.id);
            setItems(exists ? day.items.map((x) => (x.id === it.id ? it : x)) : [...day.items, it]);
            setEditor(null);
          }}
        />
      )}

      <Sheet open={!!moving} onClose={() => setMoving(null)} title="Mover atividade">
        {moving && (
          <MoveForm
            from={selected}
            onMove={async (to) => {
              const target = dayPlan(to);
              await setItems(day.items.filter((x) => x.id !== moving.id));
              await savePlan({ date: to, custom: true, items: [...target.items, { ...moving, id: uid(), status: 'planned' }] });
              setMoving(null);
              setSelected(to);
              const d = parseYmd(to);
              setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
            }}
          />
        )}
      </Sheet>
      <Confirm open={!!removing} onClose={() => setRemoving(null)} title="Remover do planejamento?" text={`"${removing?.title}" será removido deste dia. Para manter o registro, prefira "Pular".`} confirmLabel="Remover" danger onConfirm={() => removing && setItems(day.items.filter((x) => x.id !== removing.id))} />
    </div>
  );
}

function MoveForm({ from, onMove }: { from: string; onMove: (to: string) => void }) {
  const [to, setTo] = useState(ymd(addDays(parseYmd(from), 1)));
  const quick = [1, 2, 3, 4, 5, 6, 7].map((n) => ymd(addDays(parseYmd(from), n)));
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {quick.map((d) => (
          <Chip key={d} active={to === d} onClick={() => setTo(d)}>{WEEKDAYS[parseYmd(d).getDay()].slice(0, 3)} {parseYmd(d).getDate()}</Chip>
        ))}
      </div>
      <Field label="Ou escolha uma data"><input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} /></Field>
      <Button className="w-full" disabled={!to || to === from} onClick={() => onMove(to)}>Mover para {to ? capitalize(dateLong(parseYmd(to))) : ''}</Button>
    </div>
  );
}

const KINDS: PlanKind[] = ['workout', 'run', 'football', 'recovery', 'rest', 'appointment'];

function ItemEditor({ item, onClose, onSave }: { item?: PlanItem; onClose: () => void; onSave: (it: PlanItem) => void }) {
  const [kind, setKind] = useState<PlanKind>(item?.kind ?? 'workout');
  const [title, setTitle] = useState(item?.title ?? '');
  const [cats, setCats] = useState<string[]>(item?.categories ?? []);
  const [time, setTime] = useState(item?.time ?? '');
  const [intensity, setIntensity] = useState<Intensity>(item?.intensity ?? 'moderada');
  const [note, setNote] = useState(item?.note ?? '');
  const catOptions = kind === 'football' ? DRILL_CATEGORIES : kind === 'workout' || kind === 'recovery' ? CATEGORIES : [];
  const toggle = (c: string) => setCats(cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c]);
  const defaultTitle = () => {
    if ((kind === 'workout' || kind === 'recovery') && cats.length) return cats.map(categoryLabel).join(' e ');
    return KIND_LABEL[kind];
  };
  return (
    <Sheet open onClose={onClose} title={item ? 'Editar atividade' : 'Adicionar ao dia'}>
      <Field label="Tipo">
        <div className="grid grid-cols-3 gap-1.5">
          {KINDS.map((k) => (
            <button key={k} type="button" onClick={() => { setKind(k); setCats([]); }} className={cx('flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[12px] font-medium', kind === k ? 'border-green bg-green/10 text-green' : 'border-line text-muted')}>
              {kindIcon(k, 15)} {KIND_LABEL[k].replace('Recuperação ativa', 'Recuperação').replace('Treino físico', 'Treino')}
            </button>
          ))}
        </div>
      </Field>
      {catOptions.length > 0 && (
        <Field label={kind === 'football' ? 'Foco (opcional)' : 'Grupo muscular'}>
          <div className="flex flex-wrap gap-1.5">
            {catOptions.map((c) => <Chip key={c.id} active={cats.includes(c.id)} onClick={() => toggle(c.id)}>{c.label}</Chip>)}
          </div>
        </Field>
      )}
      <Field label="Título">
        <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={defaultTitle()} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Horário (opcional)"><input type="time" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        {kind !== 'rest' && kind !== 'appointment' && (
          <Field label="Intensidade">
            <select className={inputCls} value={intensity} onChange={(e) => setIntensity(e.target.value as Intensity)}>
              <option value="leve">Leve</option><option value="moderada">Moderada</option><option value="intensa">Intensa</option>
            </select>
          </Field>
        )}
      </div>
      <Field label="Anotação"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === 'appointment' ? 'Ex.: consulta, trabalho, viagem' : 'Opcional'} /></Field>
      {kind === 'workout' && cats.includes('pernas') && intensity === 'intensa' && <div className="mb-3"><Notice>Treino intenso de pernas: evite repetir no dia seguinte. O calendário mostra um alerta se houver conflito.</Notice></div>}
      <Button
        className="mt-2 w-full"
        onClick={() =>
          onSave({
            id: item?.id ?? uid(),
            kind,
            title: title.trim() || defaultTitle(),
            categories: cats.length ? cats : undefined,
            time: time || undefined,
            intensity: kind === 'rest' ? 'leve' : kind === 'appointment' ? undefined : intensity,
            note: note.trim() || undefined,
            status: item?.status ?? 'planned',
            activityId: item?.activityId,
          })
        }
      >
        Salvar
      </Button>
    </Sheet>
  );
}
