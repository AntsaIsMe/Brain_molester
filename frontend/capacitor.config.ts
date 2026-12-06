import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'mg.zay.brainmolester',
  appName: 'Zay',
  webDir: 'dist',
  backgroundColor: '#0b1f3a',
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
    },
  },
};

export default config;
