import { useEffect, useRef, useState } from 'react';
import { Download, Upload, Trash2, Map as MapIcon, Smartphone, HardDrive, CheckCircle2, WifiOff, LocateFixed, X, BatteryCharging } from 'lucide-react';
import { useStore, back, useRoute } from '../store';
import { Button, Card, Confirm, Field, Notice, PageHeader, SectionTitle, Segmented, Sheet, Toggle, inputCls } from '../components/ui';
import { clearAllData, exportBackup, importBackup, requestPersistentStorage, validateBackup } from '../lib/db';
import { MAX_TILES, cachedTileCount, clearTiles, downloadTiles, mb, storageEstimate, tilesForArea, type DownloadProgress } from '../lib/tiles';
import { pwaState, onPwaChange, promptInstall } from '../lib/pwa';
import { ymd } from '../lib/dates';
import type { Backup } from '../lib/types';
import { useRun } from '../lib/runTracker';
import { useSession } from '../lib/session';
import { isNative, openAppSettings } from '../lib/native';

export function SettingsScreen() {
  const { settings, saveSettings, reload, activities } = useStore();
  const run = useRun();
  const { cancel: cancelSession } = useSession();
  const [, params] = useRoute();
  const mapsRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [msg, setMsg] = useState<{ tone: 'info' | 'warn'; text: string } | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearText, setClearText] = useState('');
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [, force] = useState(0);

  useEffect(() => onPwaChange(() => force((n) => n + 1)), []);
  useEffect(() => {
    storageEstimate().then(setStorage);
    navigator.storage?.persisted?.().then(setPersisted);
  }, []);
  useEffect(() => {
    if (params[0] === 'mapas') setTimeout(() => mapsRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  }, [params]);

  const doExport = async () => {
    const data = await exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quirino-fit-backup-${ymd(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    await saveSettings({ ...settings, lastBackupAt: Date.now() });
    setMsg({ tone: 'info', text: `Backup gerado com ${data.activities.length} atividades. Guarde o arquivo em local seguro (Drive, e-mail ou computador).` });
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      validateBackup(data);
      setPending(data);
    } catch (e) {
      setMsg({ tone: 'warn', text: e instanceof Error && e.message ? `Não foi possível ler o arquivo: ${e.message}` : 'Arquivo inválido.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const doImport = async () => {
    if (!pending) return;
    try {
      const r = await importBackup(pending, mode);
      if (mode === 'replace') await cancelSession();
      await reload();
      setMsg({ tone: 'info', text: `Backup importado: ${r.activities} atividades ${mode === 'merge' ? 'mescladas' : 'restauradas'}.` });
    } catch (e) {
      setMsg({ tone: 'warn', text: `Falha ao importar: ${(e as Error).message}` });
    }
    setPending(null);
  };

  return (
    <div>
      <PageHeader title="Configurações" subtitle="Preferências, backups e dados" back={() => back()} />
      {msg && (
        <div className="mb-3"><Notice tone={msg.tone}>{msg.text} <button className="ml-1 underline" onClick={() => setMsg(null)}>ok</button></Notice></div>
      )}

      <SectionTitle>Aplicativo</SectionTitle>
      <Card className="divide-y divide-line px-4">
        <div className="flex items-center gap-3 py-3.5">
          {pwaState.offlineReady ? <CheckCircle2 size={18} className="text-green" /> : <WifiOff size={18} className="text-muted" />}
          <div className="flex-1 text-sm">
            <div>{pwaState.offlineReady ? 'Pronto para uso offline' : 'Preparando uso offline…'}</div>
            <div className="text-xs text-muted">{pwaState.offlineReady ? 'Os arquivos do app estão salvos neste aparelho.' : 'Abra o app uma vez com internet para concluir.'}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 py-3.5">
          <Smartphone size={18} className="text-green" />
          <div className="flex-1 text-sm">
            <div>{pwaState.installed ? 'Instalado como aplicativo' : 'Instalar na tela inicial'}</div>
            <div className="text-xs text-muted">{pwaState.installed ? 'Abrindo em modo app.' : pwaState.installPrompt ? 'Abre em tela cheia, como um app.' : 'No Chrome: menu ⋮ › "Instalar app" ou "Adicionar à tela inicial".'}</div>
          </div>
          {!pwaState.installed && pwaState.installPrompt && <Button size="sm" onClick={promptInstall}>Instalar</Button>}
        </div>
      </Card>

      <SectionTitle>App Android</SectionTitle>
      {isNative ? (
        <Card className="p-4">
          <div className="flex items-start gap-3">
            <BatteryCharging size={18} className="mt-0.5 shrink-0 text-green" />
            <div className="text-sm leading-relaxed text-muted">
              <div className="font-medium text-white">GPS com a tela desligada ativo</div>
              Durante a corrida, uma notificação fixa mantém o GPS funcionando com a tela apagada. Em alguns celulares (Samsung, Xiaomi, Motorola), defina a bateria do app como <b className="text-white">Sem restrições</b> para o sistema não interromper o rastreamento.
            </div>
          </div>
          <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={openAppSettings}>Abrir configurações do app</Button>
        </Card>
      ) : (
        <Card className="p-4">
          <div className="text-sm leading-relaxed text-muted">
            <div className="font-medium text-white">Correr com a tela desligada</div>
            No navegador, o Android pode pausar o GPS com a tela apagada. O app Android do QUIRINO FIT mantém o GPS ativo com a tela desligada. Antes de trocar, exporte um backup aqui e importe no app.
          </div>
          <a href="./quirino-fit.apk" download className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-green text-sm font-semibold text-bg">
            <Download size={16} /> Baixar app Android (.apk)
          </a>
        </Card>
      )}

      <SectionTitle>Corrida e GPS</SectionTitle>
      <Card className="divide-y divide-line px-4">
        {!isNative && <Toggle checked={settings.keepScreenOn} onChange={(v) => saveSettings({ ...settings, keepScreenOn: v })} label="Manter tela ligada na corrida" hint="Recomendado: o navegador pode suspender o GPS com a tela apagada." />}
        <Toggle checked={settings.voiceFeedback} onChange={(v) => saveSettings({ ...settings, voiceFeedback: v })} label="Aviso por voz a cada km" hint="Usa a voz do sistema, quando disponível." />
        <div className="py-3">
          <div className="text-[15px]">Precisão mínima do GPS</div>
          <div className="mb-2 text-xs text-muted">Leituras com erro maior são descartadas.</div>
          <Segmented value={settings.gpsMaxAccuracyM} onChange={(v) => saveSettings({ ...settings, gpsMaxAccuracyM: v })} options={[{ value: 15, label: '15 m (rigoroso)' }, { value: 25, label: '25 m' }, { value: 40, label: '40 m' }]} />
        </div>
      </Card>

      <div ref={mapsRef}><OfflineMaps current={run.lastFix} /></div>

      <SectionTitle>Backup</SectionTitle>
      <Card className="p-4">
        <p className="mb-2 text-sm font-medium">{settings.lastBackupAt ? `Último backup: ${new Date(settings.lastBackupAt).toLocaleDateString('pt-BR')}` : 'Nenhum backup feito ainda'}</p>
        <p className="text-sm leading-relaxed text-muted">Seus dados ficam apenas neste aparelho. Exporte um backup regularmente para não perdê-los se o navegador for limpo ou o celular trocado.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button onClick={doExport} icon={<Download size={16} />}>Exportar JSON</Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()} icon={<Upload size={16} />}>Importar</Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Arquivo de backup" />
      </Card>

      <SectionTitle>Armazenamento</SectionTitle>
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <HardDrive size={18} className="text-green" />
          <div className="flex-1 text-sm">
            <div>{activities.length} atividades salvas</div>
            <div className="text-xs text-muted">{storage ? `${mb(storage.usage)} usados de ${mb(storage.quota)} disponíveis` : 'Uso de armazenamento indisponível'}</div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
          <span className="text-muted">{persisted ? 'Armazenamento persistente ativo' : 'O navegador pode limpar dados se faltar espaço.'}</span>
          {!persisted && <Button size="sm" variant="secondary" onClick={async () => setPersisted(!!(await requestPersistentStorage()))}>Proteger</Button>}
        </div>
      </Card>

      <SectionTitle>Zona de risco</SectionTitle>
      <Button variant="danger" className="w-full" icon={<Trash2 size={16} />} onClick={() => setClearOpen(true)} disabled={run.status !== 'idle'}>Apagar todos os dados</Button>
      {run.status !== 'idle' && <p className="mt-2 text-xs text-muted">Finalize a corrida em andamento antes de apagar os dados.</p>}

      <p className="mt-8 text-center text-xs text-muted">QUIRINO FIT · versão 1.0.0 · dados 100% locais</p>

      <Sheet open={!!pending} onClose={() => setPending(null)} title="Importar backup">
        {pending && (
          <>
            <p className="text-sm text-muted">Arquivo de {new Date(pending.exportedAt).toLocaleString('pt-BR')} com {pending.activities.length} atividades e {pending.plans.length} dias planejados.</p>
            <div className="my-4">
              <Segmented value={mode} onChange={setMode} options={[{ value: 'merge', label: 'Mesclar' }, { value: 'replace', label: 'Substituir tudo' }]} />
            </div>
            <Notice tone={mode === 'replace' ? 'warn' : 'info'}>
              {mode === 'merge' ? 'Mantém os dados atuais e adiciona/atualiza os do arquivo.' : 'Apaga todos os dados atuais e restaura apenas o conteúdo do arquivo.'}
            </Notice>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setPending(null)}>Cancelar</Button>
              <Button variant={mode === 'replace' ? 'danger' : 'primary'} onClick={doImport} disabled={mode === 'replace' && run.status !== 'idle'}>Importar</Button>
            </div>
          </>
        )}
      </Sheet>

      <Sheet open={clearOpen} onClose={() => { setClearOpen(false); setClearText(''); }} title="Apagar todos os dados">
        <p className="text-sm leading-relaxed text-muted">Isso remove atividades, planejamento, rotina, perfil e configurações deste aparelho. Os mapas offline não são afetados. Recomendamos exportar um backup antes.</p>
        <Field label='Digite "APAGAR" para confirmar'>
          <input className={inputCls} value={clearText} onChange={(e) => setClearText(e.target.value)} autoCapitalize="characters" />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={doExport} icon={<Download size={15} />}>Backup antes</Button>
          <Button
            variant="danger"
            disabled={clearText.trim().toUpperCase() !== 'APAGAR'}
            onClick={async () => {
              await clearAllData();
              await cancelSession();
              await reload();
              setClearOpen(false);
              setClearText('');
              setMsg({ tone: 'info', text: 'Todos os dados foram apagados.' });
            }}
          >
            Apagar
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

function OfflineMaps({ current }: { current: { lat: number; lng: number } | null }) {
  const [count, setCount] = useState<number | null>(null);
  const [radius, setRadius] = useState(2);
  const [maxZoom, setMaxZoom] = useState(16);
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(current);
  const [locating, setLocating] = useState(false);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => { cachedTileCount().then(setCount); }, []);
  const zooms = Array.from({ length: maxZoom - 12 + 1 }, (_, i) => 12 + i);
  const tiles = center ? tilesForArea(center.lat, center.lng, radius, zooms) : [];
  const tooMany = tiles.length > MAX_TILES;

  const locate = () => {
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (p) => { setCenter({ lat: p.coords.latitude, lng: p.coords.longitude }); setLocating(false); },
      (e) => { setError(e.code === e.PERMISSION_DENIED ? 'Permissão de localização negada.' : 'Não foi possível obter a localização.'); setLocating(false); },
      { enableHighAccuracy: false, timeout: 20000, maximumAge: 300000 }
    );
  };

  const download = async () => {
    if (!navigator.onLine) return setError('Conecte-se à internet (de preferência Wi-Fi) para baixar o mapa.');
    setError('');
    abortRef.current = new AbortController();
    setProgress({ done: 0, total: tiles.length, failed: 0, skipped: 0 });
    try {
      const r = await downloadTiles(tiles, setProgress, abortRef.current.signal);
      if (r.failed) setError(`${r.failed} partes do mapa falharam. Tente novamente para completar.`);
    } catch (e) {
      setError((e as Error).message);
    }
    abortRef.current = null;
    setCount(await cachedTileCount());
  };

  const busy = !!abortRef.current;
  return (
    <>
      <SectionTitle>Mapas offline</SectionTitle>
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <MapIcon size={18} className="text-green" />
          <div className="flex-1 text-sm">
            <div>{count === null ? '…' : count === 0 ? 'Nenhuma área salva' : `${count} partes de mapa salvas`}</div>
            <div className="text-xs text-muted">Mapa © colaboradores do OpenStreetMap (ODbL)</div>
          </div>
          {!!count && <Button size="sm" variant="ghost" onClick={() => setConfirmClear(true)}>Apagar</Button>}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          O GPS funciona sem internet, mas o desenho das ruas precisa ser baixado antes. Baixe a área onde você costuma correr, com Wi-Fi. Sem mapa salvo, a rota continua sendo registrada e exibida sobre fundo neutro.
        </p>
        <div className="mt-4">
          <div className="mb-1.5 text-[13px] text-muted">Raio ao redor do ponto</div>
          <Segmented value={radius} onChange={setRadius} options={[{ value: 1, label: '1 km' }, { value: 2, label: '2 km' }, { value: 3, label: '3 km' }, { value: 5, label: '5 km' }]} />
          <div className="mb-1.5 mt-3 text-[13px] text-muted">Nível de detalhe</div>
          <Segmented value={maxZoom} onChange={setMaxZoom} options={[{ value: 14, label: 'Básico' }, { value: 15, label: 'Médio' }, { value: 16, label: 'Ruas' }]} />
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm">
          <Button size="sm" variant="secondary" icon={<LocateFixed size={14} />} onClick={locate} disabled={locating || busy}>{locating ? 'Localizando…' : center ? 'Atualizar local' : 'Usar minha localização'}</Button>
          {center && <span className="tnum text-xs text-muted">{center.lat.toFixed(4)}, {center.lng.toFixed(4)}</span>}
        </div>
        {center && (
          <p className="mt-3 text-xs text-muted">
            {tiles.length} partes · aprox. {mb(tiles.length * 15 * 1024)}{tooMany && ` — acima do limite de ${MAX_TILES}. Reduza o raio ou o detalhe.`}
          </p>
        )}
        {progress && (
          <div className="mt-3">
            <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-green" style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div>
            <div className="mt-1 flex justify-between text-xs text-muted"><span>{progress.done}/{progress.total}</span>{progress.done === progress.total && <span className="text-green">Concluído</span>}</div>
          </div>
        )}
        {error && <div className="mt-3"><Notice tone="warn">{error}</Notice></div>}
        <div className="mt-4 flex gap-2">
          <Button className="flex-1" icon={<Download size={15} />} disabled={!center || tooMany || busy || tiles.length === 0} onClick={download}>{busy ? 'Baixando…' : 'Baixar área'}</Button>
          {busy && <Button variant="secondary" icon={<X size={15} />} onClick={() => abortRef.current?.abort()}>Parar</Button>}
        </div>
      </Card>
      <Confirm open={confirmClear} onClose={() => setConfirmClear(false)} title="Apagar mapas offline?" text="As áreas baixadas serão removidas. Suas rotas continuam salvas." confirmLabel="Apagar mapas" danger onConfirm={async () => { await clearTiles(); setCount(0); setProgress(null); }} />
    </>
  );
}
