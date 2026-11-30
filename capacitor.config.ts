import type { CapacitorConfig } from '@capacitor/cli'

// Préparation Android/iOS avec le même code et le même backend.
// Étapes (voir docs/DEPLOYMENT.md) : npm i @capacitor/android @capacitor/ios && npx cap add android && npm run build && npx cap sync
const config: CapacitorConfig = {
  appId: 'sn.smartdakar.app',
  appName: 'Smart Dakar',
  webDir: 'dist',
  server: { androidScheme: 'https' },
}
export default config
