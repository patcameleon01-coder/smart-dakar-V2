import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import i18n from '../i18n'
import { RatePlace, Stars } from './RatePlace'

describe('avis des visiteurs', () => {
  it('affiche des étoiles arrondies avec une étiquette accessible', () => {
    const { getByRole } = render(<Stars value={3.6} label="Note moyenne : 3,6 sur 5" />)
    const el = getByRole('img')
    expect(el.getAttribute('aria-label')).toBe('Note moyenne : 3,6 sur 5')
    expect(el.textContent).toBe('★★★★★')
    expect(el.querySelector('.muted')?.textContent).toBe('★')
  })
  it('propose cinq étoiles et un bouton d’envoi désactivé tant qu’aucune note n’est choisie', async () => {
    await i18n.changeLanguage('fr')
    const { getAllByRole, getByText } = render(<RatePlace establishmentId="00000000-0000-0000-0000-000000000000" />)
    expect(getAllByRole('radio')).toHaveLength(5)
    expect((getByText('Envoyer mon avis') as HTMLButtonElement).disabled).toBe(true)
  })
})
