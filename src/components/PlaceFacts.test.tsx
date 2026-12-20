import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import i18n from '../i18n'
import { FactsSections } from './PlaceFacts'
describe('FactsSections enrichi', () => {
  it('affiche place au Sénégal et influence', () => {
    render(<I18nextProvider i18n={i18n}><FactsSections lang="fr" facts={{ specialty_fr: 'S', standing_fr: 'Rang X', influence_fr: 'Infl Y', sources: [{ label: 'U', url: 'https://u.org' }], checked_on: '2026-12-20' }} /></I18nextProvider>)
    expect(screen.getByText('Rang X')).toBeTruthy()
    expect(screen.getByText('Infl Y')).toBeTruthy()
    expect(screen.getByText('Sa place au Sénégal')).toBeTruthy()
    expect(screen.getByText('Son influence')).toBeTruthy()
  })
})
