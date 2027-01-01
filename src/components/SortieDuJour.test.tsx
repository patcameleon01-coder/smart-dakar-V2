import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import '../i18n'
import { SortieDuJour, isSortieDuJour } from './SortieDuJour'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

const renderAt = (iso: string) => {
  vi.setSystemTime(new Date(iso))
  return render(<MemoryRouter><SortieDuJour /></MemoryRouter>)
}

it('affiche les sorties du 1er au 3 janvier 2027', () => {
  const { container } = renderAt('2027-01-01T10:00:00')
  expect(container.querySelectorAll('li').length).toBe(11)
  expect(container.querySelector('a[href="/lieu/plage-de-ngor"]')).toBeTruthy()
})

it('affiche encore le dimanche 3 janvier, fin de journée comprise', () => {
  const { container } = renderAt('2027-01-03T23:30:00')
  expect(container.querySelector('section')).toBeTruthy()
})

it("n'affiche rien avant et après", () => {
  expect(renderAt('2026-12-31T23:59:00').container.querySelector('section')).toBeNull()
  expect(renderAt('2027-01-04T00:00:00').container.querySelector('section')).toBeNull()
})

it('reconnaît la date', () => {
  expect(isSortieDuJour(new Date('2027-01-01T00:30:00'))).toBe(true)
  expect(isSortieDuJour(new Date('2027-01-03T12:00:00'))).toBe(true)
  expect(isSortieDuJour(new Date('2026-12-31T23:30:00'))).toBe(false)
  expect(isSortieDuJour(new Date('2027-01-04T00:00:00'))).toBe(false)
})
