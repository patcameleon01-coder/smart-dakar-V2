import { render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import '../i18n'
vi.mock('../lib/auth', () => ({ useAuth: () => ({ user: null }) }))
import { FestiveBanner } from './FestiveBanner'

beforeEach(() => { vi.useFakeTimers({ now: new Date('2026-12-27T10:00:00Z') }) })
afterEach(() => { vi.useRealTimers(); localStorage.clear() })

it('le souhait ne peut pas être fermé, même s’il l’avait été avant', () => {
  localStorage.setItem('sd:festive-closed', 'yearEnd-day-2026')
  const { container } = render(<FestiveBanner />)
  expect(container.querySelector('.festive')).toBeTruthy()
  expect(container.querySelector('button')).toBeNull()
})
