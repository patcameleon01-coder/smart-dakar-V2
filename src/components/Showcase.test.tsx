import { describe, expect, it } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import i18n from '../i18n'
import { Showcase, showcaseName } from './Showcase'

describe('vitrine des lieux emblématiques', () => {
  it('raccourcit les noms techniques sans toucher aux noms utiles', () => {
    expect(showcaseName('Île de Gorée — Embarcadère (Gare Maritime)')).toBe('Île de Gorée')
    expect(showcaseName('Lac Retba (Lac Rose)')).toBe('Lac Retba (Lac Rose)')
    expect(showcaseName('Marché Kermel')).toBe('Marché Kermel')
  })
  it('affiche rang, nom, accroche dans la langue choisie et crédit photo', async () => {
    await i18n.changeLanguage('en')
    const { container, getByText } = render(<MemoryRouter><Showcase label={() => 'Monuments'} places={[{
      id: '1', slug: 'monument', name: 'Monument de la Renaissance Africaine', commune: 'Ouakam', category_slug: 'monuments',
      tagline_fr: 'Statue de bronze', tagline_en: 'Bronze statue', kicker_fr: 'Monument', kicker_en: 'Landmark', image: 'https://commons.wikimedia.org/wiki/Special:FilePath/X.jpg?width=960', image_pos: null, credit: 'Photo : A — CC BY 2.0',
    }]} /></MemoryRouter>)
    expect(getByText('01')).toBeTruthy()
    await waitFor(() => expect(container.querySelector('img')?.getAttribute('src')).toContain('Special:FilePath/X.jpg'))
    expect(getByText('Bronze statue')).toBeTruthy()
    expect(getByText('Landmark · Ouakam')).toBeTruthy()
    expect(getByText('Photo : A — CC BY 2.0')).toBeTruthy()
    expect(container.querySelector('a')?.getAttribute('href')).toBe('/lieu/monument')
    await i18n.changeLanguage('fr')
  })
})
