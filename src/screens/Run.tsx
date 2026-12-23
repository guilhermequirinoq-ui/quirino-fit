import { useEffect, useState } from 'react';
import { Pause, Play, Square, Satellite, MapPinOff, AlertTriangle, Smartphone, Map as MapIcon, RotateCcw, Footprints } from 'lucide-react';
import { useRun, type Signal } from '../lib/runTracker';
import { useStore, go } from '../store';
import { Button, Card, Confirm, Empty, Notice, PageHeader, SectionTitle, Sheet, cx, inputCls } from '../components/ui';
import { RouteMap } from '../components/RouteMap';
import { ActivityRow } from '../components/ActivityRow';
import { clock, km, num, pace } from '../lib/format';
import { isNative, openAppSettings } from '../lib/native';

const SIGNAL: Record<Signal, { label: string; tone: string }> = {
  off: { label: 'GPS desligado', tone: 'text-muted' },
  searching: { label: 'Procurando sinal…', tone: 'text-warn' },
  good: { label: 'GPS ativo', tone: 'text-green' },
  weak: { label: 'Sinal fraco', tone: 'text-warn' },
  lost: { label: 'Sinal perdido', tone: 'text-warn' },
  denied: { label: 'Sem permissão', tone: 'text-warn' },
  unsupported: { label: 'GPS indisponível', tone: 'text-warn' },
};

export function RunScreen() {
  const r = useRun();
  const { activities, settings } = useStore();
  const [perm, setPerm] = useState<PermissionState | 'unknown'>('unknown');
  const [finishing, setFinishing] = useState(false);
  const [notes, setNotes] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let status: PermissionStatus | null = null;
    navigator.permissions
      ?.query({ name: 'geolocation' as PermissionName })
      .then((s) => {
        status = s;
        setPerm(s.state);
        s.onchange = () => setPerm(s.state);
      })
      .catch(() => setPerm('unknown'));
    return () => {
      if (status) status.onchange = null;
    };
  }, []);

  // Liga o GPS ao abrir a tela (se já autorizado) para que o sinal esteja pronto ao iniciar.
  const { warmUp, coolDown } = r;
  useEffect(() => {
    if (perm === 'granted' || isNative) warmUp();
    return () => coolDown();
  }, [perm, warmUp, coolDown]);

  const runs = activities.filter((a) => a.type === 'run');
  const sig = SIGNAL[r.signal];
  const lowDistance = r.distanceM < 50;

  const save = async () => {
    setSaving(true);
    const act = await r.finish(notes);
    setSaving(false);
    setFinishing(false);
    setNotes('');
    if (act) go(`historico/${act.id}`);
  };

  return (
    <div>
      <PageHeader
        title="Corrida"
        subtitle="Rastreamento por GPS do aparelho"
        right={
          <div className={cx('flex items-center gap-1.5 rounded-full border border-line bg-bg2 px-3 py-1.5 text-xs font-medium', sig.tone)}>
            {r.signal === 'denied' || r.signal === 'unsupported' ? <MapPinOff size={14} /> : <Satellite size={14} className={r.signal === 'searching' ? 'pulse' : ''} />}
            {sig.label}
            {r.lastFix && (r.signal === 'good' || r.signal === 'weak') && <span className="tnum text-muted">±{Math.round(r.lastFix.acc)} m</span>}
          </div>
        }
      />

      {r.recovered && (
        <div className="mb-3">
          <Notice icon={<RotateCcw size={16} />}>
            <b className="text-white">Corrida interrompida recuperada.</b> Os pontos e o tempo até o último salvamento foram mantidos. Você pode continuar ou finalizar e salvar.
          </Notice>
        </div>
      )}
      {r.error && (
        <div className="mb-3">
          <Notice tone="warn" icon={<AlertTriangle size={16} />}>{r.error}</Notice>
        </div>
      )}
      {r.bgNotice && (
        <div className="mb-3">
          <Notice tone="warn" icon={<Smartphone size={16} />}>
            {r.bgNotice}
            <button className="mt-1 block font-semibold text-white underline" onClick={r.dismissBgNotice}>Entendi</button>
          </Notice>
        </div>
      )}
      {r.status === 'running' && r.signal === 'lost' && (
        <div className="mb-3">
          <Notice tone="warn" icon={<Satellite size={16} />}>
            Sem leitura de GPS há mais de 15 s. O tempo continua contando; a distância volta a ser registrada quando o sinal retornar. Evite túneis e áreas cobertas.
          </Notice>
        </div>
      )}

      <Card className="p-5">
        <div className="text-[11px] font-medium uppercase tracking-[.14em] text-muted">Distância</div>
        <div className="tnum mt-1 text-[68px] font-bold leading-[.95] tracking-tight">
          {km(r.distanceM)}
          <span className="ml-2 text-xl font-semibold text-muted">km</span>
        </div>
        <div className="mt-4 text-[11px] font-medium uppercase tracking-[.14em] text-muted">Tempo</div>
        <div className={cx('tnum mt-1 text-[48px] font-semibold leading-none tracking-tight', r.status === 'paused' && 'text-muted')}>
          {clock(r.elapsedSec)}
          {r.status === 'paused' && <span className="ml-3 align-middle text-sm font-semibold uppercase tracking-widest text-warn">pausado</span>}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-line pt-4">
          <Metric label="Ritmo médio" value={pace(r.paceSecKm)} unit="min/km" />
          <Metric label="Velocidade média" value={num(r.avgKmh, 2)} unit="km/h" />
          <Metric label="Velocidade atual" value={r.status === 'running' ? num(r.currentKmh, 1) : '—'} unit="km/h aprox." />
          <Metric label="Calorias (estimativa)" value={`~${num(r.calories, 0)}`} unit="kcal" />
        </div>
      </Card>

      <div className="mt-3 flex gap-2.5">
        {r.status === 'idle' && (
          <Button
            size="lg"
            className="h-16 flex-1 text-base tracking-[.08em]"
            icon={<Play size={20} fill="currentColor" />}
            disabled={r.signal === 'denied' || r.signal === 'unsupported'}
            onClick={r.start}
          >
            {!isNative && (perm === 'prompt' || perm === 'unknown') ? 'PERMITIR GPS E INICIAR' : 'INICIAR CORRIDA'}
          </Button>
        )}
        {r.status === 'running' && (
          <Button size="lg" variant="secondary" className="h-16 flex-1 text-base tracking-[.08em]" icon={<Pause size={20} fill="currentColor" />} onClick={r.pause}>
            PAUSAR
          </Button>
        )}
        {r.status === 'paused' && (
          <Button size="lg" className="h-16 flex-1 text-base tracking-[.08em]" icon={<Play size={20} fill="currentColor" />} onClick={r.resume}>
            CONTINUAR
          </Button>
        )}
        {r.status !== 'idle' && (
          <Button
            size="lg"
            variant="secondary"
            className="h-16 flex-1 text-base tracking-[.08em]"
            icon={<Square size={18} fill="currentColor" />}
            onClick={() => {
              if (r.status === 'running') r.pause();
              setFinishing(true);
            }}
          >
            FINALIZAR
          </Button>
        )}
      </div>
      {r.status === 'idle' && r.signal === 'searching' && (
        <p className="mt-2 text-center text-xs text-muted">Você pode iniciar agora; a distância começa a contar quando o GPS encontrar uma posição precisa.</p>
      )}

      <SectionTitle action={<button className="flex items-center gap-1 text-xs text-green" onClick={() => go('config/mapas')}><MapIcon size={13} /> Mapas offline</button>}>
        Rota
      </SectionTitle>
      <Card className="overflow-hidden">
        <RouteMap points={r.run?.points ?? []} current={r.lastFix} follow className="h-72 w-full" />
        <div className="flex justify-between px-4 py-2.5 text-xs text-muted">
          <span>
            {r.run ? `${r.run.points.length} pontos registrados` : 'O trajeto aparece ao iniciar'}
            {r.lastFix && <span className="tnum block text-[11px] text-muted/80">Lat {r.lastFix.lat.toFixed(5)} · Lng {r.lastFix.lng.toFixed(5)}</span>}
          </span>
          {r.rejected > 0 && <span>{r.rejected} leituras imprecisas ignoradas</span>}
        </div>
      </Card>

      <div className="mt-3">
        {isNative ? (
          <Notice icon={<Smartphone size={16} />}>
            Pode desligar a tela e guardar o celular: o GPS continua ativo enquanto a notificação "QUIRINO FIT — corrida em andamento" estiver visível. Se o rastreamento parar, deixe a bateria do app como <b className="text-white">Sem restrições</b>.{' '}
            <button className="font-semibold text-green underline" onClick={openAppSettings}>Abrir configurações do app</button>
          </Notice>
        ) : (
        <Notice icon={<Smartphone size={16} />}>
          Mantenha o app aberto com a tela ativa durante a corrida. No Android, o navegador pode suspender o GPS quando a tela é desligada ou o app vai para segundo plano; se isso acontecer, você será avisado.{' '}
          {settings.keepScreenOn
            ? r.wakeLock === 'active'
              ? 'Tela mantida ligada durante a corrida.'
              : r.wakeLock === 'unsupported'
                ? 'Este navegador não permite manter a tela ligada automaticamente.'
                : 'A tela será mantida ligada ao iniciar.'
            : 'Manter tela ligada está desativado nas configurações.'}{' '}
          Para correr com a tela desligada, use o app Android (Configurações › App Android).
        </Notice>
        )}
      </div>

      {r.status === 'idle' && (
        <>
          <SectionTitle>Corridas anteriores</SectionTitle>
          {runs.length ? (
            <Card className="px-4 py-1">{runs.slice(0, 5).map((a) => <ActivityRow key={a.id} a={a} />)}</Card>
          ) : (
            <Empty icon={<Footprints size={20} />} title="Nenhuma corrida registrada" text="Toque em INICIAR CORRIDA ao ar livre. Distância, ritmo e rota são calculados a partir do GPS real." />
          )}
        </>
      )}

      <Sheet open={finishing} onClose={() => setFinishing(false)} title="Finalizar corrida">
        <div className="grid grid-cols-3 gap-3 rounded-xl bg-bg p-4">
          <Metric label="Distância" value={km(r.distanceM)} unit="km" />
          <Metric label="Tempo" value={clock(r.elapsedSec)} />
          <Metric label="Ritmo" value={pace(r.paceSecKm)} unit="/km" />
        </div>
        {lowDistance && (
          <div className="mt-3">
            <Notice tone="warn">Distância muito pequena registrada. Se o GPS não encontrou sinal, você pode descartar esta corrida.</Notice>
          </div>
        )}
        <label className="mt-4 block">
          <span className="mb-1.5 block text-[13px] text-muted">Observações (opcional)</span>
          <textarea className={cx(inputCls, 'h-24 py-2')} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Como se sentiu, percurso, clima…" />
        </label>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setFinishing(false)}>Voltar</Button>
          <Button onClick={save} disabled={saving}>{saving ? 'Salvando…' : 'Salvar corrida'}</Button>
        </div>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => setConfirmDiscard(true)}>Descartar corrida</Button>
      </Sheet>
      <Confirm
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        title="Descartar corrida?"
        text="O trajeto e o tempo desta corrida serão apagados e não entrarão no histórico."
        confirmLabel="Descartar"
        danger
        onConfirm={async () => {
          await r.discard();
          setFinishing(false);
        }}
      />
    </div>
  );
}

function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div>
      <div className="text-[10.5px] font-medium uppercase tracking-[.1em] text-muted">{label}</div>
      <div className="tnum mt-1 text-[26px] font-semibold leading-none">{value}</div>
      {unit && <div className="mt-0.5 text-[11px] text-muted">{unit}</div>}
    </div>
  );
}
