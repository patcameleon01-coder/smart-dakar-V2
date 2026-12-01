import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { requireSupabase } from '../lib/supabase'
import { Notice } from './Ui'

interface Row { weekday: number; opens: string; closes: string }
type Day = { open: boolean; opens: string; closes: string }

const ORDER = [1, 2, 3, 4, 5, 6, 0] // lundi → dimanche (0 = dimanche en base)
const KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

/** Saisie des horaires d'une fiche (personnel ou propriétaire ; la base vérifie les droits). */
export function HoursEditor({ establishmentId, initial, onSaved }: { establishmentId: string; initial: Row[]; onSaved: () => void }) {
  const { t, i18n } = useTranslation()
  const en = i18n.language === 'en'
  const [open, setOpen] = useState(false)
  const [days, setDays] = useState<Record<number, Day>>(() => {
    const d: Record<number, Day> = {}
    for (const w of ORDER) {
      const r = initial.find((x) => x.weekday === w)
      d[w] = r ? { open: true, opens: r.opens.slice(0, 5), closes: r.closes.slice(0, 5) } : { open: false, opens: '08:00', closes: '20:00' }
    }
    return d
  })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind?: 'bad'; text: string } | null>(null)

  const set = (w: number, patch: Partial<Day>) => setDays((d) => ({ ...d, [w]: { ...d[w], ...patch } }))
  const preset = (kind: 'week' | 'all24') => setDays(() => {
    const d: Record<number, Day> = {}
    for (const w of ORDER) d[w] = kind === 'all24' ? { open: true, opens: '00:00', closes: '23:59' } : { open: w !== 0, opens: '08:00', closes: '20:00' }
    return d
  })

  async function save() {
    const rows = ORDER.filter((w) => days[w].open).map((w) => ({ establishment_id: establishmentId, weekday: w, opens: days[w].opens, closes: days[w].closes }))
    if (rows.some((r) => r.closes <= r.opens)) return setMsg({ kind: 'bad', text: en ? 'Closing time must be after opening time.' : 'L’heure de fermeture doit être après l’ouverture.' })
    setBusy(true); setMsg(null)
    const sb = requireSupabase()
    const del = await sb.from('opening_hours').delete().eq('establishment_id', establishmentId)
    const ins = !del.error && rows.length ? await sb.from('opening_hours').insert(rows) : { error: del.error }
    setBusy(false)
    if (ins.error) return setMsg({ kind: 'bad', text: ins.error.message })
    setMsg({ text: en ? 'Hours saved.' : 'Horaires enregistrés.' })
    onSaved()
  }

  if (!open) return <button className="btn small" onClick={() => setOpen(true)}>{en ? 'Edit hours' : 'Modifier les horaires'}</button>
  return (
    <div className="stack hours-editor">
      <div className="row">
        <button className="btn small" onClick={() => preset('week')}>{en ? 'Mon–Sat 8:00–20:00' : 'Lun–Sam 8 h–20 h'}</button>
        <button className="btn small" onClick={() => preset('all24')}>24h/24</button>
      </div>
      {ORDER.map((w) => (
        <div key={w} className="row hours-row">
          <label className="row" style={{ alignItems: 'center', minWidth: 120 }}>
            <input type="checkbox" checked={days[w].open} onChange={(e) => set(w, { open: e.target.checked })} style={{ width: 22, minHeight: 22 }} />
            {t(`days.${KEYS[w]}`)}
          </label>
          {days[w].open
            ? <><input type="time" value={days[w].opens} onChange={(e) => set(w, { opens: e.target.value })} aria-label={en ? 'Opens' : 'Ouverture'} style={{ width: 'auto' }} />
                <input type="time" value={days[w].closes} onChange={(e) => set(w, { closes: e.target.value })} aria-label={en ? 'Closes' : 'Fermeture'} style={{ width: 'auto' }} /></>
            : <span className="muted">{en ? 'Closed' : 'Fermé'}</span>}
        </div>
      ))}
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="row">
        <button className="btn primary" disabled={busy} onClick={() => void save()}>{en ? 'Save hours' : 'Enregistrer'}</button>
        <button className="btn" onClick={() => setOpen(false)}>{en ? 'Cancel' : 'Annuler'}</button>
      </div>
    </div>
  )
}
