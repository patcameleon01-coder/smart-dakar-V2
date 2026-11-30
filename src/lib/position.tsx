import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { requestPosition } from './geo'

export type PositionStatus = 'idle' | 'asking' | 'granted' | 'denied' | 'unavailable' | 'timeout' | 'unsupported'

interface PosState {
  pos: { lat: number; lng: number } | null
  status: PositionStatus
  /** Appeler uniquement depuis un clic : c'est le consentement explicite de l'utilisateur. */
  request: () => Promise<void>
  clear: () => void
}

const Ctx = createContext<PosState | null>(null)

export function PositionProvider({ children }: { children: ReactNode }) {
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null)
  const [status, setStatus] = useState<PositionStatus>('idle')

  const request = useCallback(async () => {
    setStatus('asking')
    const r = await requestPosition()
    if (r.ok) { setPos({ lat: r.lat, lng: r.lng }); setStatus('granted') }
    else { setPos(null); setStatus(r.reason) }
  }, [])

  const clear = useCallback(() => { setPos(null); setStatus('idle') }, [])
  // La position n'est ni stockée ni envoyée au serveur autrement que comme paramètre de recherche ponctuel.
  const value = useMemo(() => ({ pos, status, request, clear }), [pos, status, request, clear])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePosition(): PosState {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePosition hors PositionProvider')
  return v
}
