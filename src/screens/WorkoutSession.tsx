import { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, X, Info, SkipForward, Plus, Dumbbell } from 'lucide-react';
import { useSession, useTick, timerRemaining, signalEnd } from '../lib/session';
import { Button, Card, Confirm, Empty, Notice, PageHeader, Sheet, cx, inputCls } from '../components/ui';
import { Figure } from '../components/Figure';
import { ExerciseDetail } from '../components/ExerciseCard';
import { exerciseById } from '../data/exercises';
import { clock } from '../lib/format';
import { go, back } from '../store';

export function WorkoutSession() {
  const { session, update, elapsedSec, finish, cancel } = useSession();
  const now = useTick(!!session);
  const [detail, setDetail] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [notes, setNotes] = useState('');
  const endedRef = useRef<number | null>(null);

  const timer = session?.timer ?? null;
  const remaining = timer ? timerRemaining(timer, now) : 0;
  useEffect(() => {
    if (timer && timer.endsAt !== null && remaining <= 0 && endedRef.current !== timer.endsAt) {
      endedRef.current = timer.endsAt;
      signalEnd();
      update((s) => ({ ...s, timer: null }));
    }
  }, [remaining, timer, update]);

  if (!session || session.kind !== 'workout') {
    return (
      <div className="pt-4">
        <PageHeader title="Treino" back={() => go('treinos')} />
        <Empty icon={<Dumbbell size={20} />} title="Nenhum treino em andamento" text="Inicie um treino pela aba Treinos." action={<Button onClick={() => go('treinos')}>Ir para Treinos</Button>} />
      </div>
    );
  }

  const paused = session.pausedAt !== null;
  const doneCount = session.items.filter((i) => i.done).length;

  const togglePause = () =>
    update((s) =>
      s.pausedAt
        ? { ...s, pausedMs: s.pausedMs + (Date.now() - s.pausedAt), pausedAt: null, timer: s.timer && s.timer.endsAt === null ? { ...s.timer, endsAt: Date.now() + s.timer.remainingMs } : s.timer }
        : { ...s, pausedAt: Date.now(), timer: s.timer && s.timer.endsAt !== null ? { ...s.timer, endsAt: null, remainingMs: Math.max(0, s.timer.endsAt - Date.now()) } : s.timer }
    );

  const completeSet = (id: string) =>
    update((s) => {
      const items = s.items.map((it) => {
        if (it.id !== id) return it;
        const setsDone = Math.min((it.setsDone ?? 0) + 1, it.setsTotal ?? 1);
        return { ...it, setsDone, done: setsDone >= (it.setsTotal ?? 1) };
      });
      const it = items.find((x) => x.id === id)!;
      const timer = !it.done && it.restSec ? { label: `Descanso · ${it.name}`, endsAt: Date.now() + it.restSec * 1000, remainingMs: it.restSec * 1000, totalMs: it.restSec * 1000, itemId: id } : s.timer;
      return { ...s, items, timer, pausedAt: null, pausedMs: s.pausedAt ? s.pausedMs + (Date.now() - s.pausedAt) : s.pausedMs };
    });

  const toggleDone = (id: string) =>
    update((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, done: !it.done, setsDone: !it.done ? it.setsTotal : it.setsDone } : it)) }));

  const save = async () => {
    const act = await finish(notes);
    if (act) go(`historico/${act.id}`);
  };

  return (
    <div>
      <PageHeader
        title={session.title}
        subtitle={`${doneCount}/${session.items.length} exercícios concluídos`}
        back={() => back('treinos')}
        right={
          <button onClick={() => setConfirmCancel(true)} className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-card" aria-label="Cancelar treino">
            <X size={20} />
          </button>
        }
      />

      <Card className="flex items-center justify-between p-4">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[.12em] text-muted">Tempo de treino</div>
          <div className={cx('tnum text-[40px] font-semibold leading-none', paused && 'text-muted')}>{clock(elapsedSec(now))}</div>
        </div>
        <Button variant="secondary" onClick={togglePause} icon={paused ? <Play size={16} /> : <Pause size={16} />}>{paused ? 'Continuar' : 'Pausar'}</Button>
      </Card>

      {timer && (
        <Card className="mt-3 border-green2 p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-muted">{timer.label}</div>
              <div className="tnum text-[36px] font-bold leading-none text-green">{clock(Math.ceil(remaining / 1000))}</div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => update((s) => s.timer ? { ...s, timer: { ...s.timer, endsAt: s.timer.endsAt !== null ? s.timer.endsAt + 15000 : null, remainingMs: s.timer.remainingMs + 15000, totalMs: s.timer.totalMs + 15000 } } : s)}>15s</Button>
              <Button size="sm" variant="secondary" icon={<SkipForward size={14} />} onClick={() => update((s) => ({ ...s, timer: null }))}>Pular</Button>
            </div>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-green transition-all" style={{ width: `${100 - (remaining / Math.max(1, timer.totalMs)) * 100}%` }} />
          </div>
        </Card>
      )}

      <div className="mt-3 space-y-3">
        {session.items.map((it) => {
          const e = exerciseById(it.id);
          return (
            <Card key={it.id} className={cx('p-4', it.done && 'opacity-70')}>
              <div className="flex gap-3">
                <button onClick={() => setDetail(it.id)} className="h-20 w-24 shrink-0 rounded-lg bg-bg2 p-1" aria-label={`Ver execução de ${it.name}`}>
                  {e && <Figure pose={e.pose} className="h-full w-full" />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className={cx('font-semibold', it.done && 'line-through decoration-green2')}>{it.name}</div>
                  <div className="mt-0.5 text-xs text-muted">{it.detail}</div>
                  <div className="mt-2 flex gap-1.5" aria-label={`${it.setsDone ?? 0} de ${it.setsTotal} séries`}>
                    {Array.from({ length: it.setsTotal ?? 1 }, (_, i) => (
                      <span key={i} className={cx('h-1.5 flex-1 rounded-full', i < (it.setsDone ?? 0) ? 'bg-green' : 'bg-line')} />
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2">
                <Button size="sm" disabled={it.done} onClick={() => completeSet(it.id)} icon={<Check size={15} />}>
                  {it.done ? 'Concluído' : `Série ${Math.min((it.setsDone ?? 0) + 1, it.setsTotal ?? 1)} concluída`}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => toggleDone(it.id)}>{it.done ? 'Desfazer' : 'Concluir'}</Button>
                <Button size="sm" variant="secondary" onClick={() => setDetail(it.id)} aria-label="Como fazer"><Info size={15} /></Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Button size="lg" className="mt-5 w-full" onClick={() => setFinishing(true)} icon={<Check size={18} />}>Finalizar treino</Button>

      <Sheet open={!!detail} onClose={() => setDetail(null)} title={detail ? exerciseById(detail)?.name ?? '' : ''}>
        {detail && exerciseById(detail) && <ExerciseDetail e={exerciseById(detail)!} />}
      </Sheet>

      <Sheet open={finishing} onClose={() => setFinishing(false)} title="Finalizar treino">
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-bg p-4 text-center">
          <div><div className="tnum text-2xl font-semibold">{clock(elapsedSec(now))}</div><div className="text-xs text-muted">duração</div></div>
          <div><div className="tnum text-2xl font-semibold">{doneCount}/{session.items.length}</div><div className="text-xs text-muted">exercícios</div></div>
        </div>
        {doneCount === 0 && <div className="mt-3"><Notice tone="warn">Nenhum exercício foi marcado como concluído. O treino será salvo mesmo assim com o tempo registrado.</Notice></div>}
        <label className="mt-4 block">
          <span className="mb-1.5 block text-[13px] text-muted">Observações (opcional)</span>
          <textarea className={cx(inputCls, 'h-24 py-2')} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Cargas usadas, sensações, ajustes…" />
        </label>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setFinishing(false)}>Voltar</Button>
          <Button onClick={save}>Salvar treino</Button>
        </div>
      </Sheet>
      <Confirm open={confirmCancel} onClose={() => setConfirmCancel(false)} title="Cancelar treino?" text="O progresso deste treino não será salvo no histórico." confirmLabel="Cancelar treino" danger onConfirm={async () => { await cancel(); go('treinos'); }} />
    </div>
  );
}
