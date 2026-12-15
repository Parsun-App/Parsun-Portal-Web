import type { CapacitorConfig } from '@capacitor/cli';

const localDevelopment = process.env['CAPACITOR_LOCAL_DEV'] === 'true';

const config: CapacitorConfig = {
  appId: 'com.parsun.portal',
  appName: 'Parsun Portal',
  webDir: 'dist/parsun-portal-web/browser',
  server: {
    androidScheme: localDevelopment ? 'http' : 'https',
    ...(localDevelopment ? { cleartext: true } : {}),
  },
};

export default config;
