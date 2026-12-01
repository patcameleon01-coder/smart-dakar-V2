import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { requireSupabase } from '../lib/supabase'
import { Notice } from './Ui'

interface Match { input: string; id: string | null; name: string | null; neighborhood: string | null; score: number | null }

function nextSaturday(d = new Date()): string {
  const x = new Date(d); x.setUTCDate(x.getUTCDate() + ((6 - x.getUTCDay() + 7) % 7)); return x.toISOString().slice(0, 10)
}
function plusDays(iso: string, n: number): string {
  const x = new Date(iso + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10)
}

/** Saisie hebdomadaire des pharmacies de garde : coller la liste officielle, rapprocher des fiches, contrôler, enregistrer. */
export function DutyAdmin() {
  const { i18n } = useTranslation()
  const en = i18n.language === 'en'
  const [text, setText] = useState('')
  const [starts, setStarts] = useState(nextSaturday())
  const [ends, setEnds] = useState(plusDays(nextSaturday(), 6))
  const [source, setSource] = useState('')
  const [matches, setMatches] = useState<Match[]>([])
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [msg, setMsg] = useState<{ kind?: 'bad'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  async function match() {
    const names = text.split('\n').map((s) => s.replace(/[\t;|]+/g, ' ').trim()).filter((s) => s.length > 2)
    if (!names.length) return
    setBusy(true); setMsg(null)
    const { data, error } = await requireSupabase().rpc('admin_match_pharmacies', { p_names: names })
    setBusy(false)
    if (error) return setMsg({ kind: 'bad', text: error.message })
    const rows = (data ?? []) as Match[]
    setMatches(rows)
    setPicked(new Set(rows.filter((r) => r.id && (r.score ?? 0) >= 0.45).map((r) => r.id!)))
  }

  async function save() {
    if (!picked.size || !source.trim()) return
    if (!window.confirm(en ? `Save ${picked.size} on-duty pharmacies from ${starts} to ${ends}?` : `Enregistrer ${picked.size} pharmacies de garde du ${starts} au ${ends} ?`)) return
    setBusy(true); setMsg(null)
    const { data, error } = await requireSupabase().rpc('admin_set_pharmacy_duty', { p_ids: [...picked], p_starts: starts, p_ends: ends, p_source: source.trim() })
    setBusy(false)
    if (error) return setMsg({ kind: 'bad', text: error.message })
    setMsg({ text: en ? `${data} pharmacies saved.` : `${data} pharmacies enregistrées.` })
  }

  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return (
    <section className="stack">
      <h2>{en ? 'On-duty pharmacies' : 'Pharmacies de garde'}</h2>
      <p className="muted">{en
        ? 'Paste the official list of the week (one pharmacy per line). Never enter a pharmacy that is not on the official list.'
        : 'Collez la liste officielle de la semaine (une pharmacie par ligne). N’ajoutez jamais une pharmacie absente de la liste officielle.'}</p>
      <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={en ? 'Pharmacie Nourou Dareyni\nPharmacie Diallo\n…' : 'Pharmacie Nourou Dareyni\nPharmacie Diallo\n…'} aria-label={en ? 'Official list' : 'Liste officielle'} />
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <label className="stack" style={{ gap: 2 }}>{en ? 'From' : 'Du'}<input type="date" value={starts} onChange={(e) => { setStarts(e.target.value); setEnds(plusDays(e.target.value, 6)) }} /></label>
        <label className="stack" style={{ gap: 2 }}>{en ? 'To' : 'Au'}<input type="date" value={ends} min={starts} onChange={(e) => setEnds(e.target.value)} /></label>
        <label className="stack" style={{ gap: 2, flex: '1 1 220px' }}>{en ? 'Source (mandatory)' : 'Source (obligatoire)'}<input value={source} onChange={(e) => setSource(e.target.value)} placeholder={en ? 'e.g. Ordre des pharmaciens, list of 06/12' : 'ex. Ordre des pharmaciens, liste du 06/12'} /></label>
      </div>
      <button className="btn" disabled={busy || !text.trim()} onClick={() => void match()}>{en ? 'Match with listings' : 'Rapprocher des fiches'}</button>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {matches.length > 0 && (
        <>
          <ul className="list">
            {matches.map((m, i) => (
              <li key={i} className="item">
                <label className="row" style={{ alignItems: 'center' }}>
                  <input type="checkbox" disabled={!m.id} checked={!!m.id && picked.has(m.id)} onChange={() => m.id && toggle(m.id)} style={{ width: 22, minHeight: 22 }} />
                  <span><strong>{m.input}</strong> → {m.name ?? (en ? 'no match' : 'aucune fiche')} {m.neighborhood ? `· ${m.neighborhood}` : ''}</span>
                  {m.score != null && <span className={`badge ${m.score >= 0.6 ? 'ok' : m.score >= 0.45 ? 'warn' : 'bad'}`}>{Math.round(m.score * 100)} %</span>}
                </label>
              </li>
            ))}
          </ul>
          <p className="muted">{en ? 'Orange or red: check the match before saving. Pharmacies with no listing must be added first.' : 'Orange ou rouge : contrôlez le rapprochement avant d’enregistrer. Une pharmacie sans fiche doit d’abord être ajoutée.'}</p>
          <button className="btn primary" disabled={busy || !picked.size || source.trim().length < 3} onClick={() => void save()}>{en ? `Save ${picked.size} pharmacies` : `Enregistrer ${picked.size} pharmacies`}</button>
        </>
      )}
    </section>
  )
}
