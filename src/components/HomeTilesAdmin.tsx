import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAsync } from '../lib/hooks'
import { CATEGORY_SEED } from '../lib/categories'
import { deleteTile, listAllMobilityTiles, saveTile, uploadTileImage, type HomeTile } from '../lib/homeTiles'
import { Empty, ErrorBox, Field, Loading, Notice } from './Ui'

const TRANSPORT = CATEGORY_SEED.find((c) => c.slug === 'transport')?.children ?? []

interface Draft { id?: string; label_fr: string; label_en: string; href: string; custom: string; image_url: string; image_credit: string; position: number; active: boolean }
const empty = (position: number): Draft => ({ label_fr: '', label_en: '', href: '/categorie/taxis', custom: '', image_url: '', image_credit: '', position, active: true })

/** Administration des vignettes illustrées de la rubrique « Mobilité et transports » de l'accueil. */
export function HomeTilesAdmin() {
  const { i18n } = useTranslation()
  const en = i18n.language === 'en'
  const r = useAsync(listAllMobilityTiles, [])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'info' | 'bad'; text: string } | null>(null)
  const [confirmDel, setConfirmDel] = useState<string | null>(null)

  const destinations: [string, string][] = [
    ...TRANSPORT.map((c) => [`/categorie/${c.slug}`, en ? c.en : c.fr] as [string, string]),
    ['/lignes', en ? 'Bus lines' : 'Lignes de bus'],
    ['/transports', en ? 'Transport & directions' : 'Transports et itinéraires'],
    ['__custom', en ? 'Other link…' : 'Autre lien…'],
  ]

  const edit = (t: HomeTile) => {
    const known = destinations.some(([h]) => h === t.href)
    setDraft({ id: t.id, label_fr: t.label_fr, label_en: t.label_en ?? '', href: known ? t.href : '__custom', custom: known ? '' : t.href, image_url: t.image_url, image_credit: t.image_credit ?? '', position: t.position, active: t.active })
    setFile(null); setPreview(null); setMsg(null)
  }
  const pick = (f: File | null) => {
    setFile(f)
    if (preview) URL.revokeObjectURL(preview)
    setPreview(f ? URL.createObjectURL(f) : null)
  }
  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true); setMsg(null)
    try { await fn(); setMsg({ kind: 'info', text: ok }); r.reload() }
    catch (e) { setMsg({ kind: 'bad', text: (en ? 'Action failed: ' : 'Action impossible : ') + (e instanceof Error ? e.message : String(e)) }) }
    finally { setBusy(false) }
  }

  const submit = () => {
    if (!draft) return
    const href = draft.href === '__custom' ? draft.custom.trim() : draft.href
    if (!draft.label_fr.trim()) return setMsg({ kind: 'bad', text: en ? 'Enter a French label.' : 'Indiquez le nom affiché.' })
    if (!/^\/[A-Za-z0-9/_?=&%.#-]*$/.test(href)) return setMsg({ kind: 'bad', text: en ? 'The link must be a page of the app, starting with /.' : "Le lien doit être une page de l'application, commençant par /." })
    if (!file && !draft.image_url) return setMsg({ kind: 'bad', text: en ? 'Choose an image.' : 'Choisissez une image.' })
    if (file && !draft.image_credit.trim()) return setMsg({ kind: 'bad', text: en ? 'Enter the photo credit (author and licence, or “Smart Dakar” for your own photo).' : 'Indiquez le crédit de la photo (auteur et licence, ou « Smart Dakar » si c’est votre photo).' })
    const previous = draft.id ? r.data?.find((x) => x.id === draft.id)?.image_url : undefined
    void run(async () => {
      const image_url = file ? await uploadTileImage(file) : draft.image_url
      await saveTile({ id: draft.id, label_fr: draft.label_fr, label_en: draft.label_en || null, href, image_url, image_credit: draft.image_credit || null, position: draft.position, active: draft.active }, previous)
      setDraft(null); pick(null)
    }, en ? 'Saved. The home page shows it now.' : "Enregistré. L'accueil l'affiche dès maintenant.")
  }

  const move = (list: HomeTile[], i: number, d: -1 | 1) => {
    const next = [...list]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    void run(async () => {
      for (const [k, t] of next.entries()) if (t.position !== k + 1) await saveTile({ ...t, position: k + 1 })
    }, en ? 'Order updated.' : 'Ordre mis à jour.')
  }

  const list = r.data ?? []
  return (
    <div className="stack">
      <p className="muted">{en ? 'Illustrated tiles of the “Mobility & transport” section on the home page.' : 'Vignettes illustrées de la rubrique « Mobilité et transports » de la page d’accueil.'}</p>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {r.loading ? <Loading /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : !list.length ? <Empty>{en ? 'No tile yet.' : 'Aucune vignette.'}</Empty> : (
        <ul className="list">
          {list.map((t, i) => (
            <li key={t.id} className="item row" style={{ gap: '.7rem', alignItems: 'center', opacity: t.active ? 1 : .55 }}>
              <img src={t.image_url} alt="" width={72} height={48} style={{ objectFit: 'cover', borderRadius: 8, flex: 'none' }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <strong>{t.label_fr}</strong>{!t.active && <span className="muted small"> · {en ? 'hidden' : 'masquée'}</span>}
                <br /><span className="muted small">{t.href}{t.image_credit ? ` · ${t.image_credit}` : ''}</span>
              </span>
              <span className="row" style={{ gap: '.3rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <button className="btn small" disabled={busy || i === 0} onClick={() => move(list, i, -1)} aria-label={en ? 'Move up' : 'Monter'}>↑</button>
                <button className="btn small" disabled={busy || i === list.length - 1} onClick={() => move(list, i, 1)} aria-label={en ? 'Move down' : 'Descendre'}>↓</button>
                <button className="btn small" disabled={busy} onClick={() => void run(() => saveTile({ ...t, active: !t.active }), t.active ? (en ? 'Hidden.' : 'Masquée.') : (en ? 'Shown.' : 'Affichée.'))}>{t.active ? (en ? 'Hide' : 'Masquer') : (en ? 'Show' : 'Afficher')}</button>
                <button className="btn small" disabled={busy} onClick={() => edit(t)}>{en ? 'Edit' : 'Modifier'}</button>
                {confirmDel === t.id
                  ? <button className="btn small danger" disabled={busy} onClick={() => { setConfirmDel(null); void run(() => deleteTile(t), en ? 'Deleted.' : 'Supprimée.') }}>{en ? 'Confirm delete' : 'Confirmer la suppression'}</button>
                  : <button className="btn small" disabled={busy} onClick={() => setConfirmDel(t.id)}>{en ? 'Delete' : 'Supprimer'}</button>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {!draft ? (
        <button className="btn primary" onClick={() => { setDraft(empty((list.at(-1)?.position ?? 0) + 1)); pick(null); setMsg(null) }}>{en ? 'Add a tile' : 'Ajouter une vignette'}</button>
      ) : (
        <form className="card stack" onSubmit={(e) => { e.preventDefault(); submit() }}>
          <h3>{draft.id ? (en ? 'Edit tile' : 'Modifier la vignette') : (en ? 'New tile' : 'Nouvelle vignette')}</h3>
          <Field id="ht-fr" label={en ? 'Name (French)' : 'Nom affiché'}><input id="ht-fr" maxLength={40} value={draft.label_fr} onChange={(e) => setDraft({ ...draft, label_fr: e.target.value })} required /></Field>
          <Field id="ht-en" label={en ? 'Name (English, optional)' : 'Nom en anglais (facultatif)'}><input id="ht-en" maxLength={40} value={draft.label_en} onChange={(e) => setDraft({ ...draft, label_en: e.target.value })} /></Field>
          <Field id="ht-href" label={en ? 'Opens' : 'Ouvre'}>
            <select id="ht-href" value={draft.href} onChange={(e) => setDraft({ ...draft, href: e.target.value })}>
              {destinations.map(([h, l]) => <option key={h} value={h}>{l}</option>)}
            </select>
          </Field>
          {draft.href === '__custom' && <Field id="ht-custom" label={en ? 'Page of the app' : "Page de l'application"} hint={en ? 'Example: /categorie/taxis' : 'Exemple : /categorie/taxis'}><input id="ht-custom" value={draft.custom} onChange={(e) => setDraft({ ...draft, custom: e.target.value })} placeholder="/categorie/…" /></Field>}
          <Field id="ht-img" label={en ? 'Image' : 'Image'} hint={en ? 'JPEG, PNG or WebP; resized automatically. Use only your own photos or freely licensed ones.' : 'JPEG, PNG ou WebP, redimensionnée automatiquement. Uniquement vos photos ou des images sous licence libre.'}>
            <input id="ht-img" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
          </Field>
          {(preview || draft.image_url) && <img src={preview ?? draft.image_url} alt="" style={{ width: 200, height: 120, objectFit: 'cover', borderRadius: 10 }} />}
          <Field id="ht-credit" label={en ? 'Photo credit' : 'Crédit de la photo'} hint={en ? 'Author and licence, or “Smart Dakar” for your own photo.' : 'Auteur et licence, ou « Smart Dakar » si c’est votre photo.'}><input id="ht-credit" maxLength={160} value={draft.image_credit} onChange={(e) => setDraft({ ...draft, image_credit: e.target.value })} /></Field>
          <label className="row" style={{ gap: '.5rem' }}><input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />{en ? 'Show on the home page' : "Afficher sur l'accueil"}</label>
          <div className="row" style={{ gap: '.5rem' }}>
            <button className="btn primary" type="submit" disabled={busy}>{busy ? '…' : (en ? 'Save' : 'Enregistrer')}</button>
            <button className="btn" type="button" disabled={busy} onClick={() => { setDraft(null); pick(null) }}>{en ? 'Cancel' : 'Annuler'}</button>
          </div>
        </form>
      )}
    </div>
  )
}
