/** Integração com o app Android (Capacitor). No navegador, tudo aqui fica inativo. */
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation';

export const isNative = Capacitor.isNativePlatform();

export const BackgroundGeolocation = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');

/** Abre a tela de configurações do app no Android (permissões e bateria). */
export function openAppSettings() {
  if (isNative) BackgroundGeolocation.openSettings().catch(() => undefined);
}
