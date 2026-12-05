import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.aureo.accessiblevoice',
  appName: 'Aureo',
  webDir: 'dist',
  backgroundColor: '#0b1f3a',
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
    },
  },
};

export default config;