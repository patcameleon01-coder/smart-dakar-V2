import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { COUNTRY_CODES, GOALS, PROFILES, ZONES, countryName, getPrefs, savePrefs, type Goal, type ProfileKind, type Zone } from '../lib/prefs'
import { Flag } from '../components/Flag'
import { CountryFlag } from '../components/CountryFlag'
import { ProfileArt } from '../components/ProfileArt'
import { useLoaded } from '../lib/hooks'
import { listQuartiers } from '../lib/api'


/** Onboarding en 4 étapes, entièrement facultatif : chaque étape peut être passée. */
export function OnboardingPage({ editing = false, onDone }: { editing?: boolean; onDone?: () => void }) {
  const { t, i18n } = useTranslation()
  const nav = useNavigate()
  const init = getPrefs()
  const [step, setStep] = useState(0)
  const [intro, setIntro] = useState(editing ? 2 : 0)
  const [profile, setProfile] = useState<ProfileKind | null>(init.profile)
  const [country, setCountry] = useState<string | null>(init.country)
  const [goals, setGoals] = useState<Goal[]>(init.goals)
  const [zones, setZones] = useState<Zone[]>(init.zones)
  const [q, setQ] = useState('')
  const [quarter, setQuarter] = useState(init.quarter ?? '')
  const quartiers = useLoaded(listQuartiers, [])

  const countries = useMemo(() => {
    // Recherche sans accents (« senegal » trouve « Sénégal ») ; le Sénégal est proposé en premier.
    const fold = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const n = fold(q.trim())
    return COUNTRY_CODES.map((c) => ({ c, name: countryName(c, i18n.language) }))
      .filter((x) => !n || fold(x.name).includes(n))
      .sort((a, b) => (a.c === 'SN' ? -1 : b.c === 'SN' ? 1 : a.name.localeCompare(b.name, i18n.language)))
  }, [q, i18n.language])

  const toggle = <T,>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  function finish(skip = false) {
    savePrefs(skip ? { onboarded: true } : { onboarded: true, profile, country: profile === 'native' ? 'SN' : country, goals, zones, quarter: quarter.trim() || null })
    if (onDone) onDone()
    else nav('/', { replace: true })
  }
  const last = step === 3
  // Un « Sénégalais » a déjà donné son pays : on saute l'étape « pays d'origine ».
  const isNative = profile === 'native'
  const nextStep = () => { if (step === 0 && isNative) { setCountry('SN'); setStep(2) } else setStep(step + 1) }
  const prevStep = () => setStep(step === 2 && isNative ? 0 : step - 1)

  // Deux écrans d'introduction (première ouverture uniquement), puis les préférences facultatives.
  if (intro < 2) {
    const k = intro === 0 ? 'intro1' : 'intro2'
    return (
      <div className="intro">
        <div className="intro-top"><button className="linkbtn" onClick={() => finish(true)}>{t('ui.skip')}</button></div>
        <div className="intro-body">
          <h1><span>{t(`ui.${k}t1`)}</span><br />{t(`ui.${k}t2`)}</h1>
          <p className="muted">{t(`ui.${k}`)}</p>
          <div className="intro-illu">{intro === 0
            ? <img className="intro-photo" src="/onboarding-dakar.webp" width={399} height={501} decoding="async" fetchPriority="high" alt={t('ui.intro1Alt')} />
            : <img className="intro-photo wide" src="/onboarding-brt.webp" width={1200} height={667} decoding="async" alt={t('ui.intro2Alt')} />}</div>
        </div>
        <div className="intro-foot stack">
          <div className="dots" role="img" aria-label={t('onb.step', { n: intro + 1, total: 2 })}>{[0, 1].map((i) => <i key={i} className={i === intro ? 'on' : ''} />)}</div>
          <button className="btn primary block" onClick={() => setIntro(intro + 1)}>{intro === 0 ? t('ui.next') : t('ui.start')}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="welcome onb stack" style={{ minHeight: 'auto', maxWidth: 560, margin: '0 auto', padding: '1rem' }}>
      <div style={{ textAlign: 'center' }}><Flag width={56} className="brand-mark" /></div>
      <div className="dots" role="img" aria-live="polite" aria-label={t('onb.step', { n: step + 1, total: 4 })}>{[0, 1, 2, 3].map((i) => <i key={i} className={i === step ? 'on' : ''} />)}</div>
      <h1>{t(`onb.title${step}`)}</h1>
      <p className="muted">{t(`onb.sub${step}`)}</p>

      {step === 0 && (
        <div className="profile-grid" role="radiogroup" aria-label={t('onb.title0')}>
          {PROFILES.map((p) => (
            <button key={p} role="radio" aria-checked={profile === p} className={`profile-card${profile === p ? ' active' : ''}`} onClick={() => setProfile(p)}>
              <ProfileArt kind={p} />
              <span className="profile-label">{t(`onb.profile.${p}`)}</span>
            </button>
          ))}
        </div>
      )}

      {step === 1 && (
        <div className="stack">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('onb.searchCountry')} aria-label={t('onb.searchCountry')} />
          <ul className="list" style={{ maxHeight: '45vh', overflow: 'auto' }}>
            {countries.map(({ c, name }) => (
              <li key={c}>
                <button className="item" style={country === c ? { outline: '3px solid var(--green)' } : undefined} aria-pressed={country === c} onClick={() => setCountry(country === c ? null : c)}>
                  <span className="title"><CountryFlag code={c} size={24} /> {name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {step === 2 && (
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {GOALS.map((g) => (
            <button key={g} className={`btn${goals.includes(g) ? ' primary' : ''}`} aria-pressed={goals.includes(g)} onClick={() => setGoals(toggle(goals, g))}>{t(`onb.goal.${g}`)}</button>
          ))}
        </div>
      )}

      {step === 3 && (
        <div className="stack">
          <label htmlFor="onb-quarter"><strong>{t('me.yourQuarter')}</strong></label>
          <input id="onb-quarter" type="search" list="onb-quartiers" autoComplete="off" value={quarter} onChange={(e) => setQuarter(e.target.value)} placeholder={t('me.quarterHint')} />
          <datalist id="onb-quartiers">{(quartiers.data ?? []).map((x) => <option key={x.name + (x.commune ?? '')} value={x.name}>{x.commune ?? ''}</option>)}</datalist>
        </div>
      )}
      {step === 3 && (
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {ZONES.map((z) => (
            <button key={z} className={`btn${zones.includes(z) ? ' primary' : ''}`} aria-pressed={zones.includes(z)} onClick={() => setZones(toggle(zones, z))}>{t(`onb.zone.${z}`)}</button>
          ))}
        </div>
      )}

      <p className="muted" style={{ fontSize: '.85rem' }}>{t('onb.privacy')}</p>
      <div className="row spread">
        {step > 0 ? <button className="btn" onClick={prevStep}>{t('onb.back')}</button> : <button className="btn" onClick={() => finish(true)}>{editing ? t('common.cancel') : t('onb.skipAll')}</button>}
        <button className="btn primary" onClick={() => (last ? finish() : nextStep())}>{last ? t('onb.finish') : t('onb.next')}</button>
      </div>
    </div>
  )
}
