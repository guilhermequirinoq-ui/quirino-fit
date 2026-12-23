import { isNative } from './native';

/** Registro do service worker, aviso de atualização e instalação como app. */
type Listener = () => void;
const listeners = new Set<Listener>();
export const pwaState = {
  offlineReady: false,
  updateAvailable: false,
  installPrompt: null as (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null,
  installed: isNative || (typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches),
  offlineNative: isNative,
};
let waiting: ServiceWorker | null = null;
const emit = () => listeners.forEach((l) => l());
export const onPwaChange = (l: Listener) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function registerServiceWorker() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pwaState.installPrompt = e as typeof pwaState.installPrompt;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    pwaState.installed = true;
    pwaState.installPrompt = null;
    emit();
  });
  if (!('serviceWorker' in navigator) || import.meta.env.DEV || isNative) return;
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      const track = (w: ServiceWorker | null) => {
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              waiting = w;
              pwaState.updateAvailable = true;
            } else pwaState.offlineReady = true;
            emit();
          }
          if (w.state === 'activated') {
            pwaState.offlineReady = true;
            emit();
          }
        });
      };
      if (reg.waiting && navigator.serviceWorker.controller) {
        waiting = reg.waiting;
        pwaState.updateAvailable = true;
      }
      if (reg.active) pwaState.offlineReady = true;
      emit();
      track(reg.installing);
      reg.addEventListener('updatefound', () => track(reg.installing));
    } catch (e) {
      console.error('Service worker não registrado', e);
    }
  });
}

export function applyUpdate() {
  if (!waiting) return location.reload();
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  waiting.postMessage({ type: 'SKIP_WAITING' });
}

export async function promptInstall() {
  const p = pwaState.installPrompt;
  if (!p) return false;
  await p.prompt();
  const r = await p.userChoice;
  pwaState.installPrompt = null;
  emit();
  return r.outcome === 'accepted';
}
