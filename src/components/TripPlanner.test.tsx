import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import i18n from '../i18n'
import { PlanCard } from './TripPlanner'
import type { TripPlan } from '../lib/transit'

// Données de TEST (fictives) : un trajet avec correspondance tel que le renvoie plan_trip_v2.
const plan: TripPlan = {
  kind: 'transfer', minutes: 62, walk_m: 1210, fare: null, approx: true,
  legs: [
    { type: 'walk', m: 420, to: 'Arrêt A', lat: 14.7, lng: -17.4 },
    { type: 'ride', network: 'aftu', code: '59', from: 'Arrêt A', to: 'Arrêt B', toward: 'Terminus Nord', m: 5300 },
    { type: 'walk', m: 140, to: 'Arrêt C', transfer: true },
    { type: 'ride', network: 'ter', code: 'TER', from: 'Arrêt C', to: 'Dakar', toward: 'Dakar', m: 14200 },
    { type: 'walk', m: 650, to: null, lat: 14.67, lng: -17.43 },
  ],
}

describe('carte d’itinéraire', () => {
  it('décrit chaque étape : marche, ligne et direction, correspondance, arrivée', async () => {
    await i18n.changeLanguage('fr')
    const { container } = render(<ol><PlanCard plan={plan} best /></ol>)
    const text = container.textContent ?? ''
    expect(text).toContain('≈ 62 min')
    expect(text).toContain('AFTU 59 → TER')
    expect(text).toContain('Marchez 420 m jusqu')
    expect(text).toContain('Prenez AFTU ligne 59')
    expect(text).toContain('direction Terminus Nord')
    expect(text).toContain('Prenez le TER')
    expect(text).toContain('≈ 5.3 km')
    expect(text).toContain('Changez : marchez 140 m')
    expect(text).toContain('Marchez 650 m jusqu\'à destination')
    expect(text).toContain('position approximative')
    expect(container.querySelector('a[href*="walking"], a[href*="dirflg=w"], a[href*="travelmode=walking"]')).not.toBeNull()
  })
})
