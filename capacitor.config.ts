import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.quirinofit.app',
  appName: 'QUIRINO FIT',
  webDir: 'dist',
  backgroundColor: '#151917',
  android: {
    // Evita que as atualizações de localização parem após ~5 min em segundo plano
    // (recomendação do plugin de geolocalização em segundo plano).
    useLegacyBridge: true,
  },
  plugins: {
    SystemBars: { style: 'DARK', initialViewportFitValueHint: 'cover' },
  },
};

export default config;
