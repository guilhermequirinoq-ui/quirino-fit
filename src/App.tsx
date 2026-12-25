import { useEffect, useState, type ReactNode } from 'react';
import { Home, Footprints, Dumbbell, Trophy, TrendingUp, CalendarDays, History, UserRound, Settings, RefreshCw } from 'lucide-react';
import { StoreProvider, useRoute, useStore, go } from './store';
import { RunProvider, useRun } from './lib/runTracker';
import { SessionProvider, useSession } from './lib/session';
import { cx } from './components/ui';
import { onPwaChange, pwaState, applyUpdate } from './lib/pwa';
import { Dashboard } from './screens/Dashboard';
import { RunScreen } from './screens/Run';
import { Training } from './screens/Training';
import { WorkoutSession } from './screens/WorkoutSession';
import { Football } from './screens/Football';
import { FootballSession } from './screens/FootballSession';
import { Evolution } from './screens/Evolution';
import { HistoryScreen, ActivityDetail } from './screens/History';
import { LogActivity } from './screens/LogActivity';
import { Planner } from './screens/Planner';
import { ProfileScreen } from './screens/Profile';
import { SettingsScreen } from './screens/Settings';
import { clock } from './lib/format';

export function App() {
  return (
    <StoreProvider>
      <RunProvider>
        <SessionProvider>
          <Shell />
        </SessionProvider>
      </RunProvider>
    </StoreProvider>
  );
}

const TABS = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'corrida', label: 'Corrida', icon: Footprints },
  { id: 'treinos', label: 'Treinos', icon: Dumbbell },
  { id: 'futebol', label: 'Futebol', icon: Trophy },
  { id: 'evolucao', label: 'Evolução', icon: TrendingUp },
];

function usePwa() {
  const [, set] = useState(0);
  useEffect(() => onPwaChange(() => set((n) => n + 1)), []);
  return pwaState;
}

function Shell() {
  const { loaded } = useStore();
  const [route, params] = useRoute();
  const pwa = usePwa();
  if (!loaded) {
    return <div className="grid h-full place-items-center text-sm text-muted">Carregando dados locais…</div>;
  }
  let screen: ReactNode;
  switch (route) {
    case 'corrida': screen = <RunScreen />; break;
    case 'treinos': screen = <Training />; break;
    case 'treino-sessao': screen = <WorkoutSession />; break;
    case 'futebol': screen = <Football />; break;
    case 'futebol-sessao': screen = <FootballSession />; break;
    case 'evolucao': screen = <Evolution />; break;
    case 'historico': screen = params[0] === 'novo' ? <LogActivity /> : params[0] ? <ActivityDetail id={params[0]} /> : <HistoryScreen />; break;
    case 'registrar': screen = params[0] === 'editar' ? <LogActivity key={`e-${params[1]}`} editId={params[1]} /> : <LogActivity key={`n-${params[0] ?? ''}`} typeParam={params[0]} />; break;
    case 'plano': screen = <Planner />; break;
    case 'perfil': screen = <ProfileScreen />; break;
    case 'config': screen = <SettingsScreen />; break;
    default: screen = <Dashboard />;
  }
  const isTab = TABS.some((t) => t.id === route) || route === 'inicio';
  const fullscreen = route === 'treino-sessao' || route === 'futebol-sessao';
  return (
    <div className="mx-auto flex min-h-full max-w-lg flex-col">
      {pwa.updateAvailable && (
        <button onClick={applyUpdate} className="safe-top flex items-center justify-center gap-2 bg-green2 px-4 py-2 text-[13px] font-medium">
          <RefreshCw size={14} /> Nova versão disponível — toque para atualizar
        </button>
      )}
      {isTab && <TopBar />}
      <main className={cx('flex-1 px-4', isTab ? 'pb-28' : 'pb-10 pt-2', !isTab && 'safe-top')}>
        <LiveBanner route={route} />
        {screen}
      </main>
      {!fullscreen && <BottomNav route={route} />}
    </div>
  );
}

function TopBar() {
  const icons = [
    { id: 'plano', icon: CalendarDays, label: 'Planejamento' },
    { id: 'historico', icon: History, label: 'Histórico' },
    { id: 'perfil', icon: UserRound, label: 'Perfil' },
    { id: 'config', icon: Settings, label: 'Configurações' },
  ];
  return (
    <header className="safe-top sticky top-0 z-[500] border-b border-line/60 bg-bg/90 backdrop-blur">
      <div className="flex h-14 items-center justify-between px-4">
        <button onClick={() => go('inicio')} className="flex items-center gap-2" aria-label="Início">
          <img src="./icons/icon.svg" alt="" className="h-7 w-7" />
          <span className="text-[15px] font-extrabold tracking-[.14em]">QUIRINO <span className="text-green">FIT</span></span>
        </button>
        <nav className="flex gap-0.5">
          {icons.map(({ id, icon: Icon, label }) => (
            <button key={id} onClick={() => go(id)} aria-label={label} title={label} className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-card hover:text-white">
              <Icon size={20} strokeWidth={1.8} />
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

function BottomNav({ route }: { route: string }) {
  const { status } = useRun();
  const current = route === 'treino-sessao' ? 'treinos' : route === 'futebol-sessao' ? 'futebol' : route;
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-[600] border-t border-line bg-bg2/95 backdrop-blur" aria-label="Navegação principal">
      <div className="mx-auto flex max-w-lg">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = current === id;
          return (
            <button key={id} onClick={() => go(id)} className={cx('relative flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium', active ? 'text-green' : 'text-muted')} aria-current={active ? 'page' : undefined}>
              {active && <span className="absolute top-0 h-[2px] w-8 rounded-full bg-green" />}
              <span className="relative">
                <Icon size={22} strokeWidth={active ? 2.2 : 1.8} />
                {id === 'corrida' && status !== 'idle' && <span className={cx('absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-bg2', status === 'running' ? 'pulse bg-green' : 'bg-warn')} />}
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/** Indica atividade em andamento quando o usuário navega para outra tela. */
function LiveBanner({ route }: { route: string }) {
  const run = useRun();
  const { session } = useSession();
  if (run.status !== 'idle' && route !== 'corrida') {
    return (
      <button onClick={() => go('corrida')} className="mt-3 flex w-full items-center justify-between rounded-xl border border-green2 bg-green/10 px-4 py-2.5 text-sm">
        <span className="flex items-center gap-2 font-semibold text-green">
          <span className={cx('h-2 w-2 rounded-full', run.status === 'running' ? 'pulse bg-green' : 'bg-warn')} />
          {run.status === 'running' ? 'Corrida em andamento' : 'Corrida pausada'}
        </span>
        <span className="tnum text-white">{clock(run.elapsedSec)}</span>
      </button>
    );
  }
  if (session && route !== 'treino-sessao' && route !== 'futebol-sessao') {
    return (
      <button onClick={() => go(session.kind === 'football' ? 'futebol-sessao' : 'treino-sessao')} className="mt-3 flex w-full items-center justify-between rounded-xl border border-green2 bg-green/10 px-4 py-2.5 text-sm">
        <span className="font-semibold text-green">{session.kind === 'football' ? 'Treino de futebol' : 'Treino'} em andamento</span>
        <span className="text-white">Continuar</span>
      </button>
    );
  }
  return null;
}
