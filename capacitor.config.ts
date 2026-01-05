import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'nostalgie',
  webDir: 'dist',
  server: {
    url: 'https://www.nostalgieradioshow.com',
    cleartext: false,
    allowNavigation: ['nostalgieradioshow.com', '*.nostalgieradioshow.com']
  }
};

export default config;