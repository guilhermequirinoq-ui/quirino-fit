import { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, X, SkipForward, Trophy, RotateCcw } from 'lucide-react';
import { useSession, useTick, timerRemaining, signalEnd } from '../lib/session';
import { Button, Card, Confirm, Empty, PageHeader, Sheet, cx, inputCls } from '../components/ui';
import { Figure } from '../components/Figure';
import { drillById, drillCategoryLabel } from '../data/football';
import { clock } from '../lib/format';
import { go, back } from '../store';

export function FootballSession() {
  const { session, update, elapsedSec, finish, cancel } = useSession();
  const now = useTick(!!session, 500);
  const [finishing, setFinishing] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [notes, setNotes] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const endedRef = useRef<number | null>(null);

  const timer = session?.timer ?? null;
  const remaining = timer ? timerRemaining(timer, now) : 0;
  useEffect(() => {
    if (timer && timer.endsAt !== null && remaining <= 0 && endedRef.current !== timer.endsAt) {
      endedRef.current = timer.endsAt;
      signalEnd();
      update((s) => (s.timer ? { ...s, timer: { ...s.timer, endsAt: null, remainingMs: 0 } } : s));
    }
  }, [remaining, timer, update]);

  if (!session || session.kind !== 'football') {
    return (
      <div className="pt-4">
        <PageHeader title="Futebol" back={() => go('futebol')} />
        <Empty icon={<Trophy size={20} />} title="Nenhum treino em andamento" text="Gere um treino na aba Futebol." action={<Button onClick={() => go('futebol')}>Ir para Futebol</Button>} />
      </div>
    );
  }

  const pendingFirst = session.items.find((i) => !i.done);
  const current = session.items.find((i) => i.id === selected) ?? pendingFirst ?? session.items[session.items.length - 1];
  const drill = drillById(current.id);
  const timerForCurrent = timer && timer.itemId === current.id ? timer : null;
  const running = !!timerForCurrent && timerForCurrent.endsAt !== null;
  const totalMs = (current.minutes ?? 3) * 60000;
  const rem = timerForCurrent ? timerRemaining(timerForCurrent, now) : totalMs;
  const doneCount = session.items.filter((i) => i.done).length;

  const startTimer = () =>
    update((s) => {
      const base = s.timer && s.timer.itemId === current.id ? s.timer : { label: current.name, endsAt: null, remainingMs: totalMs, totalMs, itemId: current.id };
      const remainingMs = base.remainingMs > 0 ? base.remainingMs : totalMs;
      return { ...s, pausedAt: null, pausedMs: s.pausedAt ? s.pausedMs + (Date.now() - s.pausedAt) : s.pausedMs, timer: { ...base, remainingMs, endsAt: Date.now() + remainingMs } };
    });
  const pauseTimer = () => update((s) => (s.timer && s.timer.endsAt !== null ? { ...s, timer: { ...s.timer, endsAt: null, remainingMs: Math.max(0, s.timer.endsAt - Date.now()) } } : s));
  const complete = () => {
    update((s) => ({ ...s, timer: s.timer?.itemId === current.id ? null : s.timer, items: s.items.map((i) => (i.id === current.id ? { ...i, done: true } : i)) }));
    setSelected(null);
  };
  const skip = () => {
    const idx = session.items.findIndex((i) => i.id === current.id);
    const next = session.items.slice(idx + 1).find((i) => !i.done) ?? session.items.find((i) => !i.done && i.id !== current.id);
    if (next) setSelected(next.id);
  };
  const save = async () => {
    const act = await finish(notes);
    if (act) go(`historico/${act.id}`);
  };

  return (
    <div>
      <PageHeader
        title={session.title}
        subtitle={`${doneCount}/${session.items.length} concluídos · ${clock(elapsedSec(now))} de treino`}
        back={() => back('futebol')}
        right={<button onClick={() => setConfirmCancel(true)} className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-card" aria-label="Cancelar treino"><X size={20} /></button>}
      />

      <Card className="overflow-hidden">
        <div className="bg-bg2 p-3">{drill && <Figure pose={drill.pose} className="mx-auto h-36 w-full" />}</div>
        <div className="p-4">
          <div className="text-xs font-medium uppercase tracking-[.12em] text-green">{drill ? drillCategoryLabel(drill.category) : ''}</div>
          <div className={cx('mt-1 text-xl font-bold', current.done && 'line-through decoration-green2')}>{current.name}</div>
          <div className="mt-4 text-center">
            <div className={cx('tnum text-[64px] font-bold leading-none tracking-tight', rem === 0 ? 'text-green' : running ? 'text-white' : 'text-muted')}>{clock(Math.ceil(rem / 1000))}</div>
            <div className="mt-1 text-xs text-muted">{rem === 0 ? 'Tempo concluído — marque como concluído' : `${current.minutes} min para este exercício`}</div>
            <div className="mx-auto mt-3 h-1.5 max-w-xs overflow-hidden rounded-full bg-line">
              <div className="h-full bg-green" style={{ width: `${100 - (rem / totalMs) * 100}%` }} />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {running ? (
              <Button variant="secondary" onClick={pauseTimer} icon={<Pause size={16} />}>Pausar</Button>
            ) : rem === 0 ? (
              <Button variant="secondary" onClick={() => update((s) => ({ ...s, timer: null }))} icon={<RotateCcw size={16} />}>Repetir</Button>
            ) : (
              <Button variant="secondary" onClick={startTimer} icon={<Play size={16} />}>{timerForCurrent ? 'Retomar' : 'Iniciar'}</Button>
            )}
            <Button onClick={complete} disabled={current.done} icon={<Check size={16} />}>Concluir</Button>
            <Button variant="secondary" onClick={skip} icon={<SkipForward size={16} />} disabled={!session.items.some((i) => !i.done && i.id !== current.id)}>Próximo</Button>
          </div>
          {drill && (
            <ol className="mt-5 space-y-2 border-t border-line pt-4">
              {drill.steps.map((s, i) => (
                <li key={i} className="flex gap-3 text-sm leading-relaxed">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-green/15 text-[11px] font-bold text-green">{i + 1}</span>{s}
                </li>
              ))}
              <li className="pt-1 text-xs text-muted">Material: {drill.equipment}</li>
            </ol>
          )}
        </div>
      </Card>

      <Card className="mt-3 px-4 py-1">
        {session.items.map((it, i) => (
          <button key={it.id} onClick={() => setSelected(it.id)} className={cx('flex w-full items-center gap-3 border-b border-line/70 py-3 text-left last:border-0', it.id === current.id && 'text-green')}>
            <span className={cx('grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-bold', it.done ? 'bg-green text-bg' : 'bg-bg2 text-muted')}>{it.done ? <Check size={14} /> : i + 1}</span>
            <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{it.name}</span>
            <span className="tnum text-xs text-muted">{it.minutes} min</span>
          </button>
        ))}
      </Card>

      <Button size="lg" className="mt-5 w-full" icon={<Check size={18} />} onClick={() => setFinishing(true)}>Finalizar treino</Button>

      <Sheet open={finishing} onClose={() => setFinishing(false)} title="Finalizar treino de futebol">
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-bg p-4 text-center">
          <div><div className="tnum text-2xl font-semibold">{clock(elapsedSec(now))}</div><div className="text-xs text-muted">duração</div></div>
          <div><div className="tnum text-2xl font-semibold">{doneCount}/{session.items.length}</div><div className="text-xs text-muted">exercícios</div></div>
        </div>
        <label className="mt-4 block">
          <span className="mb-1.5 block text-[13px] text-muted">Observações (opcional)</span>
          <textarea className={cx(inputCls, 'h-24 py-2')} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Recordes de embaixadinhas, acertos no alvo…" />
        </label>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setFinishing(false)}>Voltar</Button>
          <Button onClick={save}>Salvar</Button>
        </div>
      </Sheet>
      <Confirm open={confirmCancel} onClose={() => setConfirmCancel(false)} title="Cancelar treino?" text="O progresso deste treino não será salvo no histórico." confirmLabel="Cancelar treino" danger onConfirm={async () => { await cancel(); go('futebol'); }} />
    </div>
  );
}
