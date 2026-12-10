/**
 * Remplace @supabase/realtime-js dans le paquet de l'appli (voir vite.config.ts) : l'application n'utilise
 * aucune mise à jour en temps réel. Ce remplaçant ne se connecte jamais et allège le premier chargement.
 * Si un jour le temps réel devient nécessaire, retirer l'alias dans vite.config.ts.
 */
export class RealtimeClient {
  constructor(_url?: string, _opts?: unknown) {}
  setAuth(_token?: string | null): Promise<void> { return Promise.resolve() }
  channel(): never { throw new Error('Temps réel désactivé dans Smart Dakar') }
  getChannels(): unknown[] { return [] }
  removeChannel(): Promise<'ok'> { return Promise.resolve('ok') }
  removeAllChannels(): Promise<'ok'[]> { return Promise.resolve([]) }
  connect(): void {}
  disconnect(): void {}
}
