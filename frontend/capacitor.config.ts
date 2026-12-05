import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.aureo.accessiblevoice',
  appName: 'Aureo',
  webDir: 'dist',
  backgroundColor: '#0b1f3a',
  android: {
    // La WebView est servie en https://localhost : sans cela, Android bloque les
    // appels vers un backend en http:// (reseau local). A retirer des que le
    // backend est en HTTPS.
    allowMixedContent: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
    },
  },
};

export default config;
