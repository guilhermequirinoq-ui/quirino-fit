import { useMemo, useState } from 'react';
import { History as HistoryIcon, Plus, Trash2, Check, X, Pencil } from 'lucide-react';
import { useStore, go, back } from '../store';
import { Button, Card, Chip, Confirm, Empty, PageHeader, Stat, cx, inputCls } from '../components/ui';
import { ActivityRow, typeIcon } from '../components/ActivityRow';
import { RouteMap } from '../components/RouteMap';
import { ACTIVITY_LABEL, totals } from '../lib/stats';
import { capitalize, clock, dateLong, duration, km, monthName, num, pace, time } from '../lib/format';
import { haversine } from '../lib/geo';
import type { Activity, ActivityType, RoutePoint } from '../lib/types';

type Filter = 'all' | ActivityType;

export function HistoryScreen() {
  const { activities } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const list = filter === 'all' ? activities : activities.filter((a) => a.type === filter);
  const groups = useMemo(() => {
    const m = new Map<string, Activity[]>();
    for (const a of list) {
      const k = monthName(a.startedAt);
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(a);
    }
    return [...m.entries()];
  }, [list]);

  return (
    <div>
      <PageHeader title="Histórico" subtitle={`${activities.length} atividades salvas neste aparelho`} back={() => back()} right={<Button size="sm" variant="secondary" icon={<Plus size={15} />} onClick={() => go('registrar')}>Registrar</Button>} />
      <div className="scroll-hide -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
        {([['all', 'Todas'], ['run', 'Corridas'], ['workout', 'Treinos físicos'], ['football', 'Futebol'], ['other', 'Outras']] as [Filter, string][]).map(([v, l]) => (
          <Chip key={v} active={filter === v} onClick={() => setFilter(v)}>{l}</Chip>
        ))}
      </div>
      {groups.length === 0 ? (
        <Empty icon={<HistoryIcon size={20} />} title="Nada por aqui" text="Atividades concluídas no app aparecem automaticamente. Você também pode registrar manualmente uma partida ou treino feito sem o celular." action={<Button size="sm" onClick={() => go('registrar')}>Registrar atividade</Button>} />
      ) : (
        groups.map(([month, items]) => {
          const t = totals(items);
          return (
            <section key={month} className="mb-5">
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="text-[13px] font-semibold uppercase tracking-[.12em] text-muted">{capitalize(month)}</h2>
                <span className="tnum text-xs text-muted">{items.length} · {duration(t.durationSec)}{t.distanceM ? ` · ${km(t.distanceM)} km` : ''}</span>
              </div>
              <Card className="px-4 py-1">{items.map((a) => <ActivityRow key={a.id} a={a} />)}</Card>
            </section>
          );
        })
      )}
    </div>
  );
}

/** Parciais por km usando o tempo em movimento entre pontos do mesmo segmento. */
function splits(route: RoutePoint[]) {
  const out: { km: number; sec: number }[] = [];
  let dist = 0, t = 0, lastMark = 0, lastT = 0;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    if (a.seg !== b.seg) continue;
    dist += haversine(a, b);
    t += (b.t - a.t) / 1000;
    while (dist - lastMark >= 1000) {
      lastMark += 1000;
      out.push({ km: lastMark / 1000, sec: t - lastT });
      lastT = t;
    }
  }
  return out;
}

export function ActivityDetail({ id }: { id: string }) {
  const { activities, saveActivity, deleteActivity } = useStore();
  const a = activities.find((x) => x.id === id);
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState(a?.notes ?? '');
  const [confirmDel, setConfirmDel] = useState(false);
  const sp = useMemo(() => (a?.route ? splits(a.route) : []), [a]);
  if (!a) {
    return (
      <div>
        <PageHeader title="Atividade" back={() => go('historico')} />
        <Empty icon={<HistoryIcon size={20} />} title="Atividade não encontrada" text="Ela pode ter sido apagada." />
      </div>
    );
  }
  const bestSplit = sp.length ? Math.min(...sp.map((s) => s.sec)) : 0;
  return (
    <div>
      <PageHeader title={a.title} subtitle={`${capitalize(dateLong(a.startedAt))} · ${time(a.startedAt)}–${time(a.endedAt)}`} back={() => back('historico')} />
      <div className="mb-3 flex items-center gap-2 text-sm text-muted">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-bg2 text-green">{typeIcon(a.type, 16)}</span>
        {ACTIVITY_LABEL[a.type]}{a.category ? ` · ${a.category}` : ''}{a.intensity ? ` · ${a.intensity}` : ''}
      </div>

      {a.route && a.route.length > 1 && (
        <Card className="mb-3 overflow-hidden"><RouteMap points={a.route} className="h-64 w-full" /></Card>
      )}

      <Card className="grid grid-cols-2 gap-x-4 gap-y-5 p-4">
        {a.distanceM !== undefined && <Stat label="Distância" value={km(a.distanceM)} unit="km" />}
        <Stat label="Duração" value={clock(a.durationSec)} />
        {a.distanceM !== undefined && a.distanceM > 0 && (
          <>
            <Stat label="Ritmo médio" value={pace(a.paceSecPerKm ?? 0)} unit="min/km" />
            <Stat label="Velocidade média" value={num(a.avgSpeedKmh ?? 0, 2)} unit="km/h" />
          </>
        )}
        {a.maxSpeedKmh ? <Stat label="Veloc. máx. aprox." value={num(a.maxSpeedKmh, 1)} unit="km/h" /> : null}
        {a.caloriesEst !== undefined && <Stat label="Calorias (estim.)" value={`~${a.caloriesEst}`} unit="kcal" />}
      </Card>

      {sp.length > 0 && (
        <Card className="mt-3 p-4">
          <div className="mb-2 text-[13px] font-semibold uppercase tracking-[.1em] text-muted">Parciais por km</div>
          {sp.map((s) => (
            <div key={s.km} className="flex items-center gap-3 py-1.5 text-sm">
              <span className="w-10 text-muted">km {s.km}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                <div className={cx('h-full', s.sec === bestSplit ? 'bg-green' : 'bg-green2')} style={{ width: `${Math.min(100, (bestSplit / s.sec) * 100)}%` }} />
              </div>
              <span className="tnum w-14 text-right font-medium">{pace(s.sec)}</span>
            </div>
          ))}
        </Card>
      )}

      {a.exercises && a.exercises.length > 0 && (
        <Card className="mt-3 px-4 py-2">
          <div className="pt-2 text-[13px] font-semibold uppercase tracking-[.1em] text-muted">Exercícios realizados</div>
          {a.exercises.map((e, i) => (
            <div key={i} className="flex items-start gap-3 border-b border-line/70 py-2.5 last:border-0">
              <span className={cx('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full', e.done ? 'bg-green text-bg' : 'bg-bg2 text-muted')}>{e.done ? <Check size={12} /> : <X size={12} />}</span>
              <div>
                <div className={cx('text-[15px]', !e.done && 'text-muted')}>{e.name}</div>
                {e.detail && <div className="text-xs text-muted">{e.detail}</div>}
              </div>
            </div>
          ))}
        </Card>
      )}

      <Card className="mt-3 p-4">
        <div className="flex items-center justify-between">
          <div className="text-[13px] font-semibold uppercase tracking-[.1em] text-muted">Observações</div>
          {!editing && <button onClick={() => setEditing(true)} className="flex items-center gap-1 text-xs text-green"><Pencil size={12} /> Editar</button>}
        </div>
        {editing ? (
          <>
            <textarea className={cx(inputCls, 'mt-2 h-28 py-2')} value={notes} onChange={(e) => setNotes(e.target.value)} />
            <div className="mt-2 flex justify-end gap-2">
              <Button size="sm" variant="secondary" onClick={() => { setNotes(a.notes ?? ''); setEditing(false); }}>Cancelar</Button>
              <Button size="sm" onClick={async () => { await saveActivity({ ...a, notes: notes.trim() || undefined }); setEditing(false); }}>Salvar</Button>
            </div>
          </>
        ) : (
          <p className={cx('mt-2 whitespace-pre-wrap text-sm leading-relaxed', !a.notes && 'text-muted')}>{a.notes || 'Sem observações.'}</p>
        )}
      </Card>

      <Button variant="secondary" className="mt-5 w-full" icon={<Pencil size={16} />} onClick={() => go(`registrar/editar/${a.id}`)}>Editar atividade</Button>
      <Button variant="danger" className="mt-2.5 w-full" icon={<Trash2 size={16} />} onClick={() => setConfirmDel(true)}>Excluir atividade</Button>
      <Confirm open={confirmDel} onClose={() => setConfirmDel(false)} title="Excluir atividade?" text="Esta atividade será removida do histórico e das estatísticas. Essa ação não pode ser desfeita (exceto por um backup)." confirmLabel="Excluir" danger onConfirm={async () => { await deleteActivity(a.id); go('historico'); }} />
    </div>
  );
}
